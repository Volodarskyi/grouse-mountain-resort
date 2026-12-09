import { describe, expect, it } from "vitest";
import {
    RecipeGroupCreationForbiddenError,
    resolveExistingRecipeGroup,
} from "./recipeGroups";

describe("recipe group reuse", () => {
    it("preserves the existing group spelling when matching case and whitespace", () => {
        expect(
            resolveExistingRecipeGroup(" starters ", ["Starters", "Desserts"]),
        ).toBe("Starters");
    });
    it("blocks new group names", () => {
        expect(() =>
            resolveExistingRecipeGroup("New group", ["Starters"]),
        ).toThrow(RecipeGroupCreationForbiddenError);
    });
    it("does not permit bootstrapping groups through recipe creation", () => {
        expect(() => resolveExistingRecipeGroup("Starters", [])).toThrow(
            RecipeGroupCreationForbiddenError,
        );
        expect(() => resolveExistingRecipeGroup(" ", [""])).toThrow(
            RecipeGroupCreationForbiddenError,
        );
    });
});
