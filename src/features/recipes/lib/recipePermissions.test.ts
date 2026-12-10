import { describe, expect, it } from "vitest";
import {
    getRecipePermissions,
    resolveRecipePermissions,
} from "./recipePermissions";

describe("recipe management permissions", () => {
    it("temporarily enables recipe management before token authentication", async () => {
        expect(await getRecipePermissions()).toEqual({
            canEdit: true,
            canDelete: true,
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
