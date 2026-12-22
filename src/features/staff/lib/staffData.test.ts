import { beforeEach, describe, expect, it, vi } from "vitest";
import { getStaffData, saveStaff } from "./staffData";
const m = vi.hoisted(() => ({
    auth: vi.fn(),
    organization: vi.fn(),
    orgUpdate: vi.fn(),
    user: vi.fn(),
    users: vi.fn(),
    userCreate: vi.fn(),
    userUpdate: vi.fn(),
    userExists: vi.fn(),
    departments: vi.fn(),
    departmentExists: vi.fn(),
    departmentCreate: vi.fn(),
    departmentUpdate: vi.fn(),
    departmentDelete: vi.fn(),
    catalog: vi.fn(),
    catalogs: vi.fn(),
    title: vi.fn(),
    titles: vi.fn(),
    groups: vi.fn(),
    groupExists: vi.fn(),
    locations: vi.fn(),
    scope: vi.fn(),
    sessionDelete: vi.fn(),
}));
vi.mock("mongoose", () => ({
    default: {
        connection: {
            transaction: (fn: (session: object) => unknown) => fn({ tx: true }),
        },
    },
}));
vi.mock("@/features/auth/lib/session", () => ({ getCurrentUser: m.auth }));
vi.mock("@/features/organizations/model/Organization", () => ({
    default: { findOne: m.organization, updateOne: m.orgUpdate },
}));
vi.mock("@/features/users/model/User", () => ({
    User: {
        findOne: m.user,
        find: m.users,
        create: m.userCreate,
        updateOne: m.userUpdate,
        exists: m.userExists,
    },
}));
vi.mock("@/features/departments/model/Department", () => ({
    Department: {
        find: m.departments,
        exists: m.departmentExists,
        create: m.departmentCreate,
        updateOne: m.departmentUpdate,
        deleteOne: m.departmentDelete,
    },
}));
vi.mock("@/features/department-catalog/model/DepartmentCatalog", () => ({
    DepartmentCatalog: { findById: m.catalog, find: m.catalogs },
}));
vi.mock("@/features/job-titles/model/JobTitle", () => ({
    JobTitle: { findById: m.title, find: m.titles },
}));
vi.mock("@/features/groups/model/EmployeeGroup", () => ({
    EmployeeGroup: { find: m.groups, exists: m.groupExists },
}));
vi.mock("@/features/locations/model/Location", () => ({
    default: { find: m.locations },
}));
vi.mock("@/features/auth/model/Session", () => ({
    Session: { deleteMany: m.sessionDelete },
}));
vi.mock("@/features/owner/lib/employeeHierarchy", () => ({
    validateEmployeeScope: m.scope,
}));
const org = "a".repeat(24),
    dept = "b".repeat(24),
    child = "c".repeat(24),
    userId = "d".repeat(24),
    titleId = "e".repeat(24),
    group = "f".repeat(24);
const row = {
    _id: dept,
    organizationId: org,
    catalogId: "kitchen",
    name: "Old name",
};
const administrator = {
    _id: userId,
    accessLevel: "employee",
    organizationId: org,
    staffAdminRole: "organization_admin",
    staffAdminScopeId: org,
};
function query(value: unknown) {
    const q = {
        sort: () => q,
        session: () => q,
        select: () => q,
        lean: async () => value,
        then: (resolve: (value: unknown) => unknown) =>
            Promise.resolve(value).then(resolve),
    };
    return q;
}
beforeEach(() => {
    vi.resetAllMocks();
    m.auth.mockResolvedValue({ id: userId });
    m.organization.mockReturnValue(query({ _id: org, name: "Resort" }));
    m.user.mockReturnValue(query(administrator));
    m.departments.mockReturnValue(
        query([
            row,
            { _id: child, parentId: dept, organizationId: org, name: "Bakery" },
        ]),
    );
    m.catalog.mockReturnValue(query({ _id: "kitchen", name: "Kitchen" }));
    m.catalogs.mockReturnValue(query([{ _id: "kitchen", name: "Kitchen" }]));
    m.titles.mockReturnValue(query([{ _id: titleId, jobTitle: "Chef" }]));
    m.title.mockReturnValue(query({ _id: titleId, jobTitle: "Chef" }));
    m.groups.mockReturnValue(query([]));
    m.locations.mockReturnValue(query([]));
    m.users.mockReturnValue(query([]));
    m.departmentExists.mockReturnValue(query(null));
    m.userExists.mockReturnValue(query(null));
    m.groupExists.mockReturnValue(query({ _id: group }));
    m.scope.mockImplementation(async (input) => input);
});
describe("Staff persistence and tenant authorization", () => {
    it("rejects signed-out users and other organizations before returning data", async () => {
        m.auth.mockResolvedValueOnce(null);
        await expect(getStaffData("resort")).rejects.toMatchObject({
            status: 401,
        });
        m.user.mockReturnValue(
            query({ ...administrator, organizationId: "other" }),
        );
        await expect(getStaffData("resort")).rejects.toMatchObject({
            status: 403,
        });
        expect(m.users).not.toHaveBeenCalled();
    });
    it("resolves canonical names by catalog ID and filters employee data to department scope", async () => {
        m.user.mockReturnValue(
            query({
                ...administrator,
                staffAdminRole: "department_admin",
                staffAdminScopeId: dept,
            }),
        );
        m.users.mockReturnValue(
            query([
                {
                    _id: "one",
                    departmentId: child,
                    jobTitleId: titleId,
                    jobTitle: "Outdated",
                    firstName: "Sam",
                },
                { _id: "two", departmentId: "elsewhere", firstName: "Private" },
            ]),
        );
        const data = await getStaffData("resort");
        expect(data.departments[0].name).toBe("Kitchen");
        expect(data.employees).toHaveLength(1);
        expect(data.employees[0].jobTitle).toBe("Chef");
        expect(data.employees[0]).not.toHaveProperty("password");
        expect(m.users).toHaveBeenCalledWith(
            expect.objectContaining({ organizationId: org }),
        );
    });
    it("creates a catalog department in the slug's organization and rejects unknown entries", async () => {
        await saveStaff("resort", { kind: "department", catalogId: "kitchen" });
        expect(m.departmentCreate).toHaveBeenCalledWith(
            [
                expect.objectContaining({
                    organizationId: org,
                    catalogId: "kitchen",
                    name: "Kitchen",
                    parentId: null,
                }),
            ],
            expect.anything(),
        );
        m.catalog.mockReturnValue(query(null));
        await expect(
            saveStaff("resort", { kind: "department", catalogId: "missing" }),
        ).rejects.toMatchObject({ code: "scope" });
    });
    it("prevents cycles and deleting occupied folders", async () => {
        await expect(
            saveStaff("resort", {
                kind: "department",
                id: dept,
                catalogId: "kitchen",
                parentId: child,
            }),
        ).rejects.toMatchObject({ code: "hierarchyCycle" });
        m.departmentExists.mockReturnValue(query({ _id: child }));
        await expect(
            saveStaff("resort", { kind: "deleteDepartment", id: dept }),
        ).rejects.toMatchObject({ code: "departmentInUse" });
        expect(m.departmentDelete).not.toHaveBeenCalled();
    });
    it("rejects department creation outside the delegated department and privilege escalation", async () => {
        m.user.mockReturnValue(
            query({
                ...administrator,
                staffAdminRole: "department_admin",
                staffAdminScopeId: dept,
            }),
        );
        await expect(
            saveStaff("resort", { kind: "department", catalogId: "kitchen" }),
        ).rejects.toMatchObject({ status: 403 });
        await expect(
            saveStaff(
                "resort",
                employee({
                    staffAdminRole: "organization_admin",
                    staffAdminScopeId: org,
                }),
            ),
        ).rejects.toMatchObject({ status: 403 });
        expect(m.userCreate).not.toHaveBeenCalled();
    });
    it("creates a pending employee with the canonical position and validated memberships", async () => {
        await saveStaff("resort", employee());
        expect(m.userCreate).toHaveBeenCalledWith(
            [
                expect.objectContaining({
                    accessLevel: "employee",
                    status: "pending",
                    jobTitle: "Chef",
                    jobTitleId: titleId,
                    organizationId: org,
                    departmentId: dept,
                }),
            ],
            expect.anything(),
        );
        expect(m.scope).toHaveBeenCalledWith(
            expect.objectContaining({
                organizationId: org,
                departmentId: dept,
            }),
            undefined,
            { tx: true },
        );
    });
    it("does not let a group administrator add members to unrelated groups", async () => {
        m.user.mockReturnValue(
            query({
                ...administrator,
                staffAdminRole: "group_admin",
                staffAdminScopeId: group,
            }),
        );
        await expect(
            saveStaff(
                "resort",
                employee({ groupIds: [group, "1".repeat(24)] }),
            ),
        ).rejects.toMatchObject({ status: 403 });
        expect(m.userCreate).not.toHaveBeenCalled();
    });
});
it("persists Kitchen under its catalog parent even when the request omits parentId", async () => {
    m.departments.mockReturnValue(
        query([
            {
                _id: dept,
                catalogId: "food_and_beverage",
                name: "Food and Beverage",
            },
        ]),
    );
    m.catalogs.mockReturnValue(
        query([
            {
                _id: "food_and_beverage",
                parentId: "",
                name: "Food and Beverage",
            },
            { _id: "kitchen", parentId: "food_and_beverage", name: "Kitchen" },
        ]),
    );
    m.catalog.mockReturnValue(
        query({
            _id: "kitchen",
            parentId: "food_and_beverage",
            name: "Kitchen",
        }),
    );
    await saveStaff("resort", { kind: "department", catalogId: "kitchen" });
    expect(m.departmentCreate).toHaveBeenCalledWith(
        [expect.objectContaining({ catalogId: "kitchen", parentId: dept })],
        expect.anything(),
    );
});

it("protects a parent whose legacy child is linked through the catalog", async () => {
    m.departments.mockReturnValue(
        query([
            { _id: dept, name: "Food and Beverage" },
            { _id: child, name: "Kitchen" },
        ]),
    );
    m.catalogs.mockReturnValue(
        query([
            {
                _id: "food_and_beverage",
                parentId: "",
                name: "Food and Beverage",
            },
            { _id: "kitchen", parentId: "food_and_beverage", name: "Kitchen" },
        ]),
    );
    expect(
        (await getStaffData("resort")).departments.find(
            (row) => row.id === child,
        )?.parentId,
    ).toBe(dept);
    await expect(
        saveStaff("resort", { kind: "deleteDepartment", id: dept }),
    ).rejects.toMatchObject({ code: "departmentInUse" });
    expect(m.departmentDelete).not.toHaveBeenCalled();
});

function employee(extra = {}) {
    return {
        kind: "employee",
        firstName: "Sam",
        secondName: "Cook",
        email: "sam@example.com",
        jobTitleId: titleId,
        departmentId: dept,
        groupIds: [],
        locationIds: [],
        staffAdminRole: "",
        ...extra,
    };
}
