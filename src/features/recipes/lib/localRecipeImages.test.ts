import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { saveLocalRecipeImage } from "./localRecipeImages";
import { maxRecipeImageBytes } from "./recipeImagePolicy";

vi.mock("node:fs/promises", () => ({ mkdir: vi.fn(), writeFile: vi.fn() }));
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
beforeEach(() => vi.clearAllMocks());

describe("local recipe photos", () => {
    it("writes to the tenant folder with a generated filename instead of the supplied name", async () => {
        const result = await saveLocalRecipeImage(
            new File([png], "../../unsafe.html", { type: "image/png" }),
            "grouse-mountain",
            "lupins",
        );
        expect(result.imageUrl).toMatch(
            /^\/assets\/photo\/recipes\/grouse-mountain\/lupins\/[a-f0-9-]+\.png$/,
        );
        expect(writeFile).toHaveBeenCalledWith(
            path.join(process.cwd(), "public", ...result.imageUrl.split("/")),
            Buffer.from(png),
            { flag: "wx" },
        );
    });
    it.each([
        new File(["<html>not an image</html>"], "fake.png", {
            type: "image/png",
        }),
        new File(["<svg/>"], "unsafe.svg", { type: "image/svg+xml" }),
        new File([], "empty.png", { type: "image/png" }),
        new File([new Uint8Array(maxRecipeImageBytes + 1)], "large.png", {
            type: "image/png",
        }),
    ])("rejects invalid files before writing", async (file) => {
        await expect(
            saveLocalRecipeImage(file, "grouse-mountain", "lupins"),
        ).rejects.toThrow();
        expect(mkdir).not.toHaveBeenCalled();
        expect(writeFile).not.toHaveBeenCalled();
    });
    it("rejects directory traversal in tenant slugs", async () => {
        await expect(
            saveLocalRecipeImage(
                new File([png], "dish.png", { type: "image/png" }),
                "..",
                "lupins",
            ),
        ).rejects.toThrow();
        expect(writeFile).not.toHaveBeenCalled();
    });
});
