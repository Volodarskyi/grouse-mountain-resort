import { describe, expect, it } from "vitest";
import {
    getRecipeImageExtension,
    isRecipeImageUploadPath,
    maxRecipeImageBytes,
} from "./recipeImagePolicy";

describe("recipe image upload policy", () => {
    const name = "12345678-abcd-4321-abcd-123456789abc.png";
    it("allows images only in the requested tenant folder", () => {
        expect(
            isRecipeImageUploadPath(
                `recipes/grouse-mountain/lupins/${name}`,
                "grouse-mountain",
                "lupins",
            ),
        ).toBe(true);
        expect(
            isRecipeImageUploadPath(
                `recipes/grouse-mountain/lupins/${name}`,
                "grouse-mountain",
                "rusty-rail",
            ),
        ).toBe(false);
        expect(
            isRecipeImageUploadPath(
                `recipes/other/lupins/${name}`,
                "grouse-mountain",
                "lupins",
            ),
        ).toBe(false);
    });
    it.each([
        "../photo.png",
        "photo.svg",
        "12345678-abcd-4321-abcd-123456789abc.png/extra",
        "12345678-abcd-4321-abcd-123456789abcXpng",
        "..%2Fphoto.png",
        "nested/photo.png",
    ])("rejects invalid filenames: %s", (fileName) => {
        expect(
            isRecipeImageUploadPath(
                `recipes/grouse-mountain/lupins/${fileName}`,
                "grouse-mountain",
                "lupins",
            ),
        ).toBe(false);
    });
    it("rejects unsafe route slugs", () => {
        expect(
            isRecipeImageUploadPath(
                `recipes/../lupins/${name}`,
                "..",
                "lupins",
            ),
        ).toBe(false);
    });
    it("permits only raster image types and enforces the intended size cap", () => {
        expect(getRecipeImageExtension("image/jpeg")).toBe("jpg");
        expect(getRecipeImageExtension("image/png")).toBe("png");
        expect(getRecipeImageExtension("image/webp")).toBe("webp");
        expect(getRecipeImageExtension("image/svg+xml")).toBeNull();
        expect(getRecipeImageExtension("text/html")).toBeNull();
        expect(maxRecipeImageBytes).toBe(5 * 1024 * 1024);
    });
});
