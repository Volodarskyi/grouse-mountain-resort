import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    validateEmployeeScope,
    withDepartmentWrite,
} from "./employeeHierarchy";

const m = vi.hoisted(() => ({
    department: vi.fn(),
    groups: vi.fn(),
    locations: vi.fn(),
    manager: vi.fn(),
    lock: vi.fn(),
    transaction: vi.fn(),
}));
vi.mock("mongoose", () => ({
    default: { connection: { transaction: m.transaction } },
}));
vi.mock("@/features/departments/model/Department", () => ({
    Department: { findOne: m.department, updateOne: m.lock },
}));
vi.mock("@/features/groups/model/EmployeeGroup", () => ({
    EmployeeGroup: { countDocuments: m.groups },
}));
vi.mock("@/features/locations/model/Location", () => ({
    default: { countDocuments: m.locations },
}));
vi.mock("@/features/users/model/User", () => ({
    User: { findOne: m.manager },
}));
const scope = {
    organizationId: "org",
    departmentId: "dept",
    managerId: "",
    groupIds: [] as string[],
    locationIds: [] as string[],
};
const lean = (value: unknown) => ({ lean: vi.fn().mockResolvedValue(value) });

beforeEach(() => {
    vi.resetAllMocks();
    m.department.mockReturnValue(lean({ _id: "dept", organizationId: "org" }));
    m.lock.mockResolvedValue({ matchedCount: 1 });
    m.transaction.mockImplementation((write) => write("session"));
});

describe("employee hierarchy", () => {
    it("allows an accountant without groups, locations or a manager", async () => {
        await expect(validateEmployeeScope(scope)).resolves.toEqual(scope);
        expect(m.locations).not.toHaveBeenCalled();
    });
    it("rejects a department from another organization", async () => {
        m.department.mockReturnValue(lean(null));
        await expect(validateEmployeeScope(scope)).rejects.toMatchObject({
            code: "scope",
        });
        expect(m.department).toHaveBeenCalledWith(
            { _id: "dept", organizationId: "org" },
            null,
            {},
        );
    });
    it("accepts multiple existing groups and locations without inheriting a manager's arrays", async () => {
        m.groups.mockResolvedValue(2);
        m.locations.mockResolvedValue(2);
        m.manager.mockReturnValue(
            lean({
                managerId: null,
                groupIds: ["other"],
                locationIds: ["other"],
            }),
        );
        const input = {
            ...scope,
            managerId: "boss",
            groupIds: ["g1", "g2"],
            locationIds: ["l1", "l2"],
        };
        await expect(validateEmployeeScope(input)).resolves.toEqual(input);
        expect(m.groups).toHaveBeenCalledWith(
            { _id: { $in: input.groupIds }, organizationId: "org" },
            {},
        );
    });
    it("rejects unknown or cross-organization group and location IDs", async () => {
        m.groups.mockResolvedValue(0);
        await expect(
            validateEmployeeScope({ ...scope, groupIds: ["foreign"] }),
        ).rejects.toMatchObject({ code: "scope" });
        m.locations.mockResolvedValue(0);
        await expect(
            validateEmployeeScope({ ...scope, locationIds: ["foreign"] }),
        ).rejects.toMatchObject({ code: "scope" });
    });
    it("requires a manager in the same department and organization, excluding owner and deleted employees", async () => {
        m.manager.mockReturnValue(lean(null));
        await expect(
            validateEmployeeScope({ ...scope, managerId: "foreign" }),
        ).rejects.toMatchObject({ code: "scope" });
        expect(m.manager).toHaveBeenCalledWith(
            expect.objectContaining({
                organizationId: "org",
                departmentId: "dept",
                accessLevel: "employee",
                deletedAt: { $exists: false },
            }),
            null,
            {},
        );
    });
    it("rejects reporting to oneself and an indirect subordinate", async () => {
        await expect(
            validateEmployeeScope({ ...scope, managerId: "self" }, "self"),
        ).rejects.toMatchObject({ code: "hierarchyCycle" });
        m.manager
            .mockReturnValueOnce(lean({ managerId: "middle" }))
            .mockReturnValueOnce(lean({ managerId: "self" }));
        await expect(
            validateEmployeeScope({ ...scope, managerId: "child" }, "self"),
        ).rejects.toMatchObject({ code: "hierarchyCycle" });
    });
    it("detects pre-existing cycles without looping", async () => {
        m.manager.mockReturnValue(lean({ managerId: "boss" }));
        await expect(
            validateEmployeeScope({ ...scope, managerId: "boss" }),
        ).rejects.toMatchObject({ code: "hierarchyCycle" });
    });
    it("serializes departmental writes in a transaction and locks both departments for transfers", async () => {
        const write = vi.fn().mockResolvedValue("created");
        expect(await withDepartmentWrite(["b", "a", "a", ""], write)).toBe(
            "created",
        );
        expect(m.lock.mock.calls.map(([filter]) => filter._id)).toEqual([
            "a",
            "b",
        ]);
        expect(m.lock).toHaveBeenCalledWith(
            { _id: "a" },
            { $inc: { hierarchyVersion: 1 } },
            { session: "session" },
        );
        expect(write).toHaveBeenCalledWith("session");
    });
    it("does not write an employee if its department disappeared", async () => {
        m.lock.mockResolvedValue({ matchedCount: 0 });
        const write = vi.fn();
        await expect(
            withDepartmentWrite(["dept"], write),
        ).rejects.toMatchObject({ code: "scope" });
        expect(write).not.toHaveBeenCalled();
    });
});
