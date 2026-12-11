import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import {
    ingredients,
    getIngredientsByCodes,
    ingredientSlideOrderByMenu,
    recipes,
} from "./trainingData";

describe("ingredient catalog", () => {
    it("keeps ingredient codes and names unique", () => {
        expect(new Set(ingredients.map((item) => item.code)).size).toBe(
            ingredients.length,
        );
        expect(new Set(ingredients.map((item) => item.name)).size).toBe(
            ingredients.length,
        );
    });

    it("resolves every catalog photo to an existing public asset", () => {
        for (const ingredient of ingredients) {
            expect(ingredient.imgUrl.startsWith("/assets/ingredients/")).toBe(
                true,
            );
            expect(
                existsSync(
                    resolve(
                        "public",
                        decodeURIComponent(ingredient.imgUrl.slice(1)),
                    ),
                ),
                ingredient.name,
            ).toBe(true);
        }
    });

    it("includes mozzarella cheese with its own photo and preserves mozzarella", () => {
        expect(getIngredientsByCodes(["ING_MOZZARELLA_CHEESE"])[0]).toEqual({
            code: "ING_MOZZARELLA_CHEESE",
            name: "Mozzarella Cheese",
            imgUrl: "/assets/ingredients/MozzarellaCheese.png",
        });
        expect(getIngredientsByCodes(["ING_MOZZARELLA"])[0].imgUrl).toBe(
            "/assets/ingredients/Mozzarella.png",
        );
    });

    it("includes the 27 requested Lupins ingredients", () => {
        const names = ingredients.map((item) => item.name);
        for (const name of [
            "BBQ Pulled Pork",
            "Crispy Chicken Tenders",
            "Roasted Pork Sausage",
            "Butter Chicken Curry",
            "Crispy Teriyaki Chicken",
            "Crispy Teriyaki Tofu",
            "Coleslaw",
            "Edamame",
            "Artichoke",
            "Olives",
            "Zucchini",
            "Shredded Cheddar Cheese",
            "Monterey Jack Cheese",
            "Brioche Bun",
            "Corn Tortilla",
            "Naan Bread",
            "Bread Roll",
            "Mashed Potato",
            "Cooked Rice",
            "Mountain Sauce",
            "Adobo Sauce",
            "Raita",
            "Sour Cream",
            "Butter",
            "Zesty Herb Ranch",
            "Creamy Garlic Parmesan",
            "Sesame Seeds",
        ]) {
            expect(names).toContain(name);
        }
    });

    it("keeps plain tofu distinct from crispy teriyaki tofu and marks missing photos", () => {
        expect(getIngredientsByCodes(["ING_TOFU"])[0].imgUrl).toBe(
            "/assets/ingredients/Tofu.png",
        );
        const missingPhotos = ingredients
            .filter((item) =>
                item.imgUrl.endsWith("/IngredientPlaceholder.svg"),
            )
            .map((item) => item.code);
        expect(missingPhotos).toEqual([
            "ING_CRISPY_TERIYAKI_CHICKEN",
            "ING_CRISPY_TERIYAKI_TOFU",
            "ING_BRIOCHE_BUN",
        ]);
    });

    it("preserves valid training recipe and slide references", () => {
        for (const codes of Object.values(ingredientSlideOrderByMenu)) {
            expect(() => getIngredientsByCodes(codes)).not.toThrow();
        }
        for (const recipe of recipes) {
            expect(
                getIngredientsByCodes(
                    recipe.ingredients.map((item) => item.code),
                ),
            ).toEqual(recipe.ingredients);
        }
    });
});
