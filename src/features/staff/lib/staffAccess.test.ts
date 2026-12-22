import { describe, expect, it } from "vitest";
import {
    canGrant,
    departmentWithin,
    managesDepartment,
    managesEmployee,
} from "./staffAccess";
import { staffCommandSchema } from "./staffValidation";
import type { StaffActor, StaffDepartment } from "../model/staffTypes";
const departments: StaffDepartment[] = [
    {
        id: "root",
        parentId: "",
        groupId: "g",
        name: "Kitchen",
        catalogId: "kitchen",
    },
    {
        id: "child",
        parentId: "root",
        groupId: "g",
        name: "Bakery",
        catalogId: "bakery",
    },
    {
        id: "other",
        parentId: "",
        groupId: "other",
        name: "HR",
        catalogId: "hr",
    },
];
const actor = (role: StaffActor["role"], scopeId = ""): StaffActor => ({
    id: "admin",
    organizationId: "org",
    superAdmin: false,
    role,
    scopeId,
});
describe("Staff administration scopes", () => {
    it("gives super administrators and organization administrators the full organization", () => {
        for (const a of [
            { ...actor(""), superAdmin: true },
            actor("organization_admin", "org"),
        ]) {
            expect(managesDepartment(a, departments, "other")).toBe(true);
            expect(
                managesEmployee(a, departments, {
                    departmentId: "",
                    groupIds: [],
                }),
            ).toBe(true);
            expect(canGrant(a, departments, "organization_admin", "org")).toBe(
                true,
            );
        }
    });
    it("includes subdepartments but excludes sibling departments", () => {
        const a = actor("department_admin", "root");
        expect(managesDepartment(a, departments, "root")).toBe(true);
        expect(managesDepartment(a, departments, "child")).toBe(true);
        expect(managesDepartment(a, departments, "other")).toBe(false);
        expect(
            managesEmployee(a, departments, {
                departmentId: "child",
                groupIds: [],
            }),
        ).toBe(true);
        expect(canGrant(a, departments, "organization_admin", "org")).toBe(
            false,
        );
        expect(canGrant(a, departments, "department_admin", "other")).toBe(
            false,
        );
        expect(canGrant(a, departments, "department_admin", "child")).toBe(
            true,
        );
    });
    it("limits group administrators to their group, including shared members", () => {
        const a = actor("group_admin", "g");
        expect(
            managesEmployee(a, departments, {
                departmentId: "other",
                groupIds: ["g", "other"],
            }),
        ).toBe(true);
        expect(
            managesEmployee(a, departments, {
                departmentId: "root",
                groupIds: ["other"],
            }),
        ).toBe(false);
        expect(managesDepartment(a, departments, "child")).toBe(true);
        expect(managesDepartment(a, departments, "other")).toBe(false);
        expect(canGrant(a, departments, "department_admin", "root")).toBe(
            false,
        );
        expect(canGrant(a, departments, "group_admin", "other")).toBe(false);
    });
    it("gives ordinary employees no management rights and terminates on corrupt cycles", () => {
        expect(
            managesEmployee(actor(""), departments, {
                departmentId: "root",
                groupIds: ["g"],
            }),
        ).toBe(false);
        expect(
            departmentWithin(
                [{ ...departments[0], parentId: "root" }],
                "root",
                "missing",
            ),
        ).toBe(false);
        expect(canGrant(actor(""), departments, "", "unexpected")).toBe(false);
    });
});
describe("Staff command validation", () => {
    it("requires catalog identities and rejects client supplied names and permissions", () => {
        expect(
            staffCommandSchema.safeParse({
                kind: "department",
                catalogId: "kitchen",
            }).success,
        ).toBe(true);
        expect(
            staffCommandSchema.safeParse({
                kind: "department",
                name: "Kitchen",
            }).success,
        ).toBe(false);
        expect(
            staffCommandSchema.safeParse({
                kind: "department",
                catalogId: "kitchen",
                name: "Spoofed",
            }).success,
        ).toBe(false);
        expect(
            staffCommandSchema.safeParse({ kind: "deleteEmployee", id: "bad" })
                .success,
        ).toBe(false);
        expect(
            staffCommandSchema.safeParse({
                kind: "deleteDepartment",
                id: "a".repeat(24),
                organizationId: "b".repeat(24),
            }).success,
        ).toBe(false);
    });
});
