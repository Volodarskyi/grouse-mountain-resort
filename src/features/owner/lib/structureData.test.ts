import { beforeEach, describe, expect, it, vi } from "vitest";
import { createStructureItem, requireStructureOwner } from "./structureData";
import { structureInputSchema } from "./structureValidation";
import { POST } from "@/app/api/org/[organizationSlug]/structure/route";
import { InvitationError } from "@/features/auth/lib/invitationHttp";

const m = vi.hoisted(() => ({
    auth: vi.fn(),
    owner: vi.fn(),
    organization: vi.fn(),
    department: vi.fn(),
    group: vi.fn(),
    location: vi.fn(),
    locationExists: vi.fn(),
    locationInit: vi.fn(),
}));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: m.auth }));
vi.mock("@/features/users/model/User", () => ({ User: { exists: m.owner } }));
vi.mock("@/features/organizations/model/Organization", () => ({
    default: { findOne: m.organization },
}));
vi.mock("@/features/departments/model/Department", () => ({
    Department: { create: m.department },
}));
vi.mock("@/features/groups/model/EmployeeGroup", () => ({
    EmployeeGroup: { create: m.group },
}));
vi.mock("@/features/locations/model/Location", () => ({
    default: {
        create: m.location,
        exists: m.locationExists,
        init: m.locationInit,
    },
}));

beforeEach(() => {
    vi.resetAllMocks();
    m.auth.mockResolvedValue({ id: "owner-id", accessLevel: "super_admin" });
    m.owner.mockResolvedValue({ _id: "owner-id" });
    m.organization.mockReturnValue({
        lean: vi.fn().mockResolvedValue({ _id: "org-id" }),
    });
});

describe("owner organization structure", () => {
    it("requires a verified owner marker rather than super_admin or a job title", async () => {
        m.owner.mockResolvedValue(null);
        await expect(requireStructureOwner()).rejects.toMatchObject({
            code: "forbidden",
            status: 403,
        });
        expect(m.owner).toHaveBeenCalledWith(
            expect.objectContaining({
                _id: "owner-id",
                bootstrapOwnerKey: "owner",
                status: "active",
            }),
        );
    });
    it("creates a department and group in the organization resolved from its slug", async () => {
        await createStructureItem("resort", {
            kind: "department",
            name: "Accounting",
        });
        await createStructureItem("resort", { kind: "group", name: "Payroll" });
        expect(m.department).toHaveBeenCalledWith({
            name: "Accounting",
            organizationId: "org-id",
        });
        expect(m.group).toHaveBeenCalledWith({
            name: "Payroll",
            organizationId: "org-id",
        });
    });
    it("creates locations using the existing workspace model and rejects a duplicate slug", async () => {
        const input = {
            kind: "location" as const,
            name: "Cafe",
            slug: "cafe",
            address: "6400 Nancy Greene Way",
            timezone: "America/Vancouver",
            imageUrl: "/assets/cafe.jpg",
            type: "cafe" as const,
        };
        await createStructureItem("resort", input);
        expect(m.location).toHaveBeenCalledWith(
            expect.objectContaining({
                organizationId: "org-id",
                slug: "cafe",
                status: "active",
            }),
        );
        m.locationExists.mockResolvedValue({ _id: "existing" });
        await expect(
            createStructureItem("resort", input),
        ).rejects.toMatchObject({ code: "duplicate", status: 409 });
        expect(m.location).toHaveBeenCalledTimes(1);
    });
    it("rejects missing or inactive organizations without creating anything", async () => {
        m.organization.mockReturnValue({
            lean: vi.fn().mockResolvedValue(null),
        });
        await expect(
            createStructureItem("resort", { kind: "department", name: "HR" }),
        ).rejects.toMatchObject({ code: "notFound" });
        expect(m.department).not.toHaveBeenCalled();
    });
    it("rejects injected tenant fields, invalid time zones and unsafe location image URLs", () => {
        expect(
            structureInputSchema.safeParse({
                kind: "group",
                name: "Team",
                organizationId: "other",
            }).success,
        ).toBe(false);
        const input = {
            kind: "location",
            name: "Cafe",
            slug: "cafe",
            address: "Address",
            timezone: "America/Vancouver",
            imageUrl: "/photo.jpg",
            type: "cafe",
        };
        for (const imageUrl of [
            "javascript:alert(1)",
            "//other.example/photo.jpg",
            "/\\other.example/photo.jpg",
        ]) {
            expect(
                structureInputSchema.safeParse({ ...input, imageUrl }).success,
            ).toBe(false);
        }
        expect(
            structureInputSchema.safeParse({
                ...input,
                timezone: "Unknown/Zone",
            }).success,
        ).toBe(false);
    });
    it("protects the route against anonymous users and cross-origin requests", async () => {
        const context = {
            params: Promise.resolve({ organizationSlug: "resort" }),
        };
        const request = (origin: string) =>
            new Request("https://app.example.com/api/org/resort/structure", {
                method: "POST",
                headers: { origin, "content-type": "application/json" },
                body: JSON.stringify({ kind: "department", name: "F&B" }),
            });
        m.auth.mockRejectedValueOnce(
            new InvitationError("unauthenticated", 401),
        );
        expect(
            (await POST(request("https://app.example.com"), context)).status,
        ).toBe(401);
        expect(
            (await POST(request("https://other.example.com"), context)).status,
        ).toBe(403);
        expect(m.department).not.toHaveBeenCalled();
        expect(
            (await POST(request("https://app.example.com"), context)).status,
        ).toBe(201);
    });
});
