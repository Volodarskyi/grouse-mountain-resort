import { describe, expect, it } from "vitest";
import { descendantIds, employeeTree } from "./employeeTree";
import type { UserRow } from "../model/ownerTypes";

const user = (id: string, managerId = "", departmentId = "dept"): UserRow => ({
    id,
    managerId,
    departmentId,
    organizationId: "org",
    jobTitle: "Cook",
    firstName: id,
    secondName: "Employee",
    email: `${id}@example.com`,
    groupIds: [],
    locationIds: [],
    accessLevel: "employee",
    status: "active",
    isOwner: false,
});

describe("employee tree", () => {
    it("supports several roots and indirect subordinates without depending on input order", () => {
        const rows = [
            user("cook", "chef"),
            user("director"),
            user("chef", "director"),
            user("accountant"),
            user("other", "", "other-dept"),
        ];
        const roots = employeeTree(rows, "dept");
        expect(roots.map((item) => item.id)).toEqual([
            "director",
            "accountant",
        ]);
        expect(roots[0].children?.[0].children?.[0].id).toBe("cook");
        expect([...descendantIds(rows, "director")]).toEqual([
            "director",
            "chef",
            "cook",
        ]);
    });
    it("keeps orphaned records visible and handles legacy cycles safely", () => {
        const roots = employeeTree(
            [user("a", "b"), user("b", "a"), user("orphan", "missing")],
            "dept",
        );
        expect(roots.map((item) => item.id)).toEqual(["a", "b", "orphan"]);
        expect(() => JSON.stringify(roots)).not.toThrow();
    });
    it("keeps owner outside the employee tree", () => {
        expect(
            employeeTree([{ ...user("owner"), isOwner: true }], "dept"),
        ).toEqual([]);
    });
});
