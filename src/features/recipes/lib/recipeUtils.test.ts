import { describe, expect, it } from "vitest";
import { ingredients } from "../../training/model/trainingData";
import {
    filterRecipes,
    getYoutubeEmbedUrl,
    isRecipeImageUrl,
    recipeInputSchema,
} from "./recipeUtils";

describe("recipe search", () => {
    const items = [
        { name: "Crème brûlée", groupName: "Desserts" },
        { name: "Chicken salad", groupName: "Starters" },
    ];
    it("matches case, accents and words regardless of order", () => {
        expect(filterRecipes(items, " BRULEE creme ", "")).toEqual([items[0]]);
        expect(filterRecipes(items, "salad chicken", "")).toEqual([items[1]]);
    });
    it("combines group and name filters", () => {
        expect(filterRecipes(items, "chicken", "Desserts")).toEqual([]);
        expect(filterRecipes(items, "", "Starters")).toEqual([items[1]]);
        expect(filterRecipes(items, "", "")).toEqual(items);
    });
});

describe("recipe media", () => {
    it.each([
        "https://youtu.be/dQw4w9WgXcQ",
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=20",
        "https://youtube.com/shorts/dQw4w9WgXcQ",
        "https://www.youtube.com/embed/dQw4w9WgXcQ",
    ])("embeds trusted YouTube links: %s", (url) => {
        expect(getYoutubeEmbedUrl(url)).toBe(
            "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
        );
    });
    it.each([
        "",
        "javascript:alert(1)",
        "https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ",
        "https://evil.test/embed/dQw4w9WgXcQ",
        "http://youtube.com/watch?v=dQw4w9WgXcQ",
        "https://youtube.com/watch?v=bad",
    ])("rejects unsafe and invalid video links: %s", (url) =>
        expect(getYoutubeEmbedUrl(url)).toBeNull(),
    );
    it("only accepts local paths and HTTPS photos", () => {
        expect(isRecipeImageUrl("/assets/photo/dish.png")).toBe(true);
        expect(isRecipeImageUrl("https://example.com/dish.jpg")).toBe(true);
        expect(isRecipeImageUrl("//evil.test/photo")).toBe(false);
        expect(isRecipeImageUrl("javascript:alert(1)")).toBe(false);
        expect(isRecipeImageUrl("/\\evil.test/photo")).toBe(false);
    });
});

describe("recipe validation", () => {
    const valid = {
        name: " Salad ",
        groupName: "Starters",
        ingredients: [
            { ingredientCode: ingredients[0].code, quantity: 1, unit: "pcs" },
        ],
        steps: [{ description: "Assemble" }],
    };
    it("normalizes input and permits absent photos and video", () => {
        expect(recipeInputSchema.parse(valid)).toMatchObject({
            name: "Salad",
            imageUrl: "",
            videoUrl: "",
            steps: [{ description: "Assemble", imageUrl: "" }],
        });
    });
    it("defaults missing units to each and normalizes legacy pcs", () => {
        const withoutUnit = {
            ...valid,
            ingredients: [{ ingredientCode: ingredients[0].code, quantity: 1 }],
        };
        expect(recipeInputSchema.parse(withoutUnit).ingredients[0].unit).toBe(
            "each",
        );
        expect(recipeInputSchema.parse(valid).ingredients[0].unit).toBe("each");
    });
    it("accepts supported units and rejects arbitrary text", () => {
        for (const unit of [
            "each",
            "g",
            "kg",
            "oz",
            "lb",
            "ml",
            "l",
            "tsp",
            "tbsp",
            "cup",
            "fl oz",
            "pt",
            "qt",
            "gal",
        ]) {
            expect(
                recipeInputSchema.parse({
                    ...valid,
                    ingredients: [{ ...valid.ingredients[0], unit }],
                }).ingredients[0].unit,
            ).toBe(unit);
        }
        expect(
            recipeInputSchema.safeParse({
                ...valid,
                ingredients: [{ ...valid.ingredients[0], unit: "unknown" }],
            }).success,
        ).toBe(false);
    });
    it("rejects incomplete recipes, unknown ingredients and nonpositive amounts", () => {
        for (const input of [
            { ...valid, name: " " },
            { ...valid, groupName: "" },
            { ...valid, steps: [] },
            { ...valid, ingredients: [] },
            {
                ...valid,
                ingredients: [
                    { ingredientCode: "UNKNOWN", quantity: 1, unit: "g" },
                ],
            },
            {
                ...valid,
                ingredients: [{ ...valid.ingredients[0], quantity: 0 }],
            },
            {
                ...valid,
                ingredients: [...valid.ingredients, ...valid.ingredients],
            },
            { ...valid, videoUrl: "https://example.com/video" },
        ]) {
            expect(recipeInputSchema.safeParse(input).success).toBe(false);
        }
    });
});
