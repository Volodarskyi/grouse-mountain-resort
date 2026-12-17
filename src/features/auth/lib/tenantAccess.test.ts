import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    canAccessLocation,
    requireLocationAccess,
    requireLocationAccessByIds,
} from "./tenantAccess";
import type { AuthUser } from "./session";
const m = vi.hoisted(() => ({
    user: vi.fn(),
    org: vi.fn(),
    location: vi.fn(),
}));
vi.mock("./session", () => ({ getCurrentUser: m.user }));
vi.mock("@/features/organizations/model/Organization", () => ({
    default: { findOne: m.org },
}));
vi.mock("@/features/locations/model/Location", () => ({
    default: { findOne: m.location },
}));
const org = "a".repeat(24),
    location = "b".repeat(24);
const employee: AuthUser = {
    id: "id",
    email: "employee@example.com",
    firstName: "Alex",
    secondName: "Taylor",
    accessLevel: "employee",
    organizationId: org,
    locations: [location],
};
beforeEach(() => {
    vi.resetAllMocks();
    m.user.mockResolvedValue(employee);
    m.org.mockReturnValue({ lean: vi.fn().mockResolvedValue({ _id: org }) });
    m.location.mockReturnValue({
        lean: vi.fn().mockResolvedValue({ _id: location }),
    });
});
describe("tenant access", () => {
    it("requires both organization and location grants for employees", () => {
        expect(canAccessLocation(employee, org, location)).toBe(true);
        expect(canAccessLocation(employee, "other", location)).toBe(false);
        expect(canAccessLocation(employee, org, "other")).toBe(false);
        expect(
            canAccessLocation(
                { ...employee, accessLevel: "super_admin" },
                "other",
                "other",
            ),
        ).toBe(true);
    });
    it("rejects anonymous requests before reading tenant data", async () => {
        m.user.mockResolvedValue(null);
        await expect(
            requireLocationAccess("resort", "restaurant"),
        ).rejects.toMatchObject({ status: 401 });
        expect(m.org).not.toHaveBeenCalled();
    });
    it("resolves only active tenant pairs and rejects employees without a grant", async () => {
        await requireLocationAccess("resort", "restaurant");
        expect(m.org).toHaveBeenCalledWith({
            slug: "resort",
            status: "active",
        });
        expect(m.location).toHaveBeenCalledWith({
            slug: "restaurant",
            organizationId: org,
            status: "active",
        });
        m.user.mockResolvedValue({ ...employee, locations: [] });
        await expect(
            requireLocationAccess("resort", "restaurant"),
        ).rejects.toMatchObject({ status: 403 });
    });
    it("validates ID-based scope and binds each location to its organization", async () => {
        await expect(
            requireLocationAccessByIds("bad", location),
        ).rejects.toMatchObject({ status: 400 });
        await requireLocationAccessByIds(org, location);
        expect(m.location).toHaveBeenCalledWith({
            _id: location,
            organizationId: org,
            status: "active",
        });
        m.location.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
        await expect(
            requireLocationAccessByIds(org, location),
        ).rejects.toMatchObject({ status: 404 });
    });
});
