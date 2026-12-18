import { describe, expect, it } from "vitest";
import {
    managedUserInputSchema,
    managedUserUpdateSchema,
    organizationInputSchema,
} from "./ownerValidation";
const profile = {
    email: "employee@example.com",
    firstName: "Alex",
    secondName: "Taylor",
    jobTitle: "Chef",
    accessLevel: "employee",
    organizationId: "a".repeat(24),
    locationIds: ["b".repeat(24)],
};
describe("owner management validation", () => {
    it("requires an organization for employees and keeps global super admins unscoped", () => {
        expect(managedUserInputSchema.safeParse(profile).success).toBe(true);
        expect(
            managedUserInputSchema.safeParse({ ...profile, organizationId: "" })
                .success,
        ).toBe(false);
        expect(
            managedUserInputSchema.safeParse({
                ...profile,
                accessLevel: "super_admin",
            }).success,
        ).toBe(false);
        expect(
            managedUserInputSchema.safeParse({
                ...profile,
                accessLevel: "super_admin",
                organizationId: "",
                locationIds: [],
            }).success,
        ).toBe(true);
    });
    it("keeps job titles separate from permissions and refuses credentials/bootstrap flags", () => {
        expect(managedUserInputSchema.parse(profile).jobTitle).toBe("Chef");
        for (const extra of [
            { password: "injected" },
            { bootstrapOwnerKey: "owner" },
            { authVersion: 0 },
            { status: "active" },
            { role: "Injected role" },
        ])
            expect(
                managedUserInputSchema.safeParse({ ...profile, ...extra })
                    .success,
            ).toBe(false);
        expect(
            managedUserInputSchema.safeParse({
                ...profile,
                locationIds: ["b".repeat(24), "b".repeat(24)],
            }).success,
        ).toBe(false);
        expect(
            managedUserUpdateSchema.safeParse({
                profile,
                status: "active",
                password: "injected",
            }).success,
        ).toBe(false);
    });
    it("accepts empty location/group membership and validates structural reference IDs", () => {
        expect(
            managedUserInputSchema.safeParse({
                ...profile,
                locationIds: [],
                groupIds: [],
                departmentId: "c".repeat(24),
                managerId: "",
            }).success,
        ).toBe(true);
        for (const extra of [
            { departmentId: "bad" },
            { managerId: "bad" },
            { groupIds: ["bad"] },
            { groupIds: ["c".repeat(24), "c".repeat(24)] },
        ])
            expect(
                managedUserInputSchema.safeParse({ ...profile, ...extra })
                    .success,
            ).toBe(false);
    });
    it("accepts portable slugs and rejects unsafe slugs and extra fields", () => {
        const org = {
            name: "Resort",
            slug: "grouse-mountain",
            status: "active",
        };
        expect(organizationInputSchema.safeParse(org).success).toBe(true);
        for (const slug of ["../tenant", "Upper Case", "bad/slug", "-leading"])
            expect(
                organizationInputSchema.safeParse({ ...org, slug }).success,
            ).toBe(false);
        expect(
            organizationInputSchema.safeParse({ ...org, _id: "injected" })
                .success,
        ).toBe(false);
    });
});
