import { describe, expect, it, vi } from "vitest";
import { getCurrentUser } from "@/features/auth/lib/session";
vi.mock("@/features/auth/lib/session", () => ({ getCurrentUser: vi.fn() }));
import {
    getRecipePermissions,
    resolveRecipePermissions,
} from "./recipePermissions";

describe("recipe management permissions", () => {
    it("enables recipe management only for a verified super admin", async () => {
        vi.mocked(getCurrentUser).mockResolvedValue({
            id: "owner",
            email: "owner@example.com",
            firstName: "Alex",
            secondName: "Taylor",
            accessLevel: "super_admin",
            organizationId: "",
            locations: [],
        });
        expect(await getRecipePermissions()).toEqual({
            canEdit: true,
            canDelete: true,
        });
        vi.mocked(getCurrentUser).mockResolvedValue(null);
        expect(await getRecipePermissions()).toEqual({
            canEdit: false,
            canDelete: false,
        });
    });
    it("denies capabilities when the permission resolver receives no session", () => {
        expect(resolveRecipePermissions(null)).toEqual({
            canEdit: false,
            canDelete: false,
        });
    });
    it("checks edit and delete separately", () => {
        expect(resolveRecipePermissions(["recipes:edit"])).toEqual({
            canEdit: true,
            canDelete: false,
        });
        expect(resolveRecipePermissions(["recipes:delete"])).toEqual({
            canEdit: false,
            canDelete: true,
        });
        expect(
            resolveRecipePermissions(["recipes:edit", "recipes:delete"]),
        ).toEqual({ canEdit: true, canDelete: true });
    });
    it("does not infer rights from unrelated capability names", () => {
        expect(
            resolveRecipePermissions(["orders:edit", "recipes:read"]),
        ).toEqual({ canEdit: false, canDelete: false });
    });
});
