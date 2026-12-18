import { describe, expect, it } from "vitest";
import {
    ownerInvitationSchema,
    invitationAcceptSchema,
} from "./invitationValidation";
import { User } from "@/features/users/model/User";

const owner = {
    email: " OWNER@example.com ",
    firstName: " Alex ",
    secondName: " Taylor ",
    jobTitle: "owner",
    accessLevel: "super_admin",
};

describe("owner invitation validation", () => {
    it("normalizes the email and names", () => {
        expect(ownerInvitationSchema.parse(owner)).toEqual({
            ...owner,
            email: "owner@example.com",
            firstName: "Alex",
            secondName: "Taylor",
            locale: "en",
        });
    });
    it("rejects extra authority, tenant and password fields", () => {
        for (const extra of [
            { organizationId: "tenant" },
            { password: "password" },
            { status: "active" },
            { permissions: ["all"] },
            { role: "Injected role" },
        ]) {
            expect(
                ownerInvitationSchema.safeParse({ ...owner, ...extra }).success,
            ).toBe(false);
        }
        expect(
            ownerInvitationSchema.safeParse({ ...owner, jobTitle: "admin" })
                .success,
        ).toBe(false);
        expect(
            ownerInvitationSchema.safeParse({
                ...owner,
                accessLevel: "employee",
            }).success,
        ).toBe(false);
        expect(
            ownerInvitationSchema.safeParse({
                ...owner,
                firstName: "Alex\nInjected",
            }).success,
        ).toBe(false);
    });
    it("requires matching passwords and respects bcrypt's UTF-8 byte limit", () => {
        const input = {
            token: "a".repeat(64),
            password: "a strong password",
            confirmation: "a strong password",
        };
        expect(invitationAcceptSchema.safeParse(input).success).toBe(true);
        for (const password of ["short", "a".repeat(73), "é".repeat(37)]) {
            expect(
                invitationAcceptSchema.safeParse({
                    ...input,
                    password,
                    confirmation: password,
                }).success,
            ).toBe(false);
        }
        expect(
            invitationAcceptSchema.safeParse({
                ...input,
                confirmation: "different",
            }).success,
        ).toBe(false);
        expect(
            invitationAcceptSchema.safeParse({ ...input, jobTitle: "owner" })
                .success,
        ).toBe(false);
        expect(
            invitationAcceptSchema.safeParse({ ...input, token: "bad" })
                .success,
        ).toBe(false);
    });
    it("allows a missing password only for a pending bootstrap owner", async () => {
        const base = {
            firstName: "Alex",
            secondName: "Taylor",
            email: "owner@example.com",
        };
        await expect(
            new User({
                ...base,
                status: "pending",
                bootstrapOwnerKey: "owner",
            }).validate(),
        ).resolves.toBeUndefined();
        await expect(
            new User({ ...base, status: "pending" }).validate(),
        ).rejects.toHaveProperty("errors.password");
        await expect(
            new User({
                ...base,
                status: "active",
                bootstrapOwnerKey: "owner",
            }).validate(),
        ).rejects.toHaveProperty("errors.password");
    });
    it("defines a unique partial owner index without affecting ordinary users", () => {
        expect(User.schema.indexes()).toContainEqual([
            { bootstrapOwnerKey: 1 },
            {
                unique: true,
                partialFilterExpression: {
                    bootstrapOwnerKey: { $type: "string" },
                },
            },
        ]);
    });
});
