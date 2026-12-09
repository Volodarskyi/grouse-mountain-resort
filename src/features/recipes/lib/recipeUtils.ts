import { z } from "zod";
import { ingredients } from "../../training/model/trainingData";
import { defaultRecipeUnit, recipeUnits } from "../model/recipeUnits";

export function getYoutubeEmbedUrl(value: string): string | null {
    try {
        const url = new URL(value);
        if (url.protocol !== "https:" || url.username || url.password)
            return null;
        let id: string | null = null;
        if (url.hostname === "youtu.be") id = url.pathname.slice(1);
        if (
            ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(
                url.hostname,
            )
        ) {
            id =
                url.pathname === "/watch"
                    ? url.searchParams.get("v")
                    : (url.pathname.match(
                          /^\/(?:embed|shorts)\/([^/]+)$/,
                      )?.[1] ?? null);
        }
        return id && /^[\w-]{11}$/.test(id)
            ? `https://www.youtube-nocookie.com/embed/${id}`
            : null;
    } catch {
        return null;
    }
}

export function isRecipeImageUrl(value: string) {
    if (!value) return true;
    if (/^\/(?!\/)/.test(value) && !/[\\\s]/.test(value)) return true;
    try {
        const url = new URL(value);
        return url.protocol === "https:" && !url.username && !url.password;
    } catch {
        return false;
    }
}

const imageUrl = z.string().trim().max(2048).refine(isRecipeImageUrl);
const ingredientCodes = new Set(ingredients.map((item) => item.code));
export const recipeInputSchema = z.object({
    name: z.string().trim().min(1).max(160),
    groupName: z.string().trim().min(1).max(80),
    imageUrl: imageUrl.default(""),
    videoUrl: z
        .string()
        .trim()
        .max(2048)
        .refine((value) => !value || !!getYoutubeEmbedUrl(value))
        .default(""),
    ingredients: z
        .array(
            z.object({
                ingredientCode: z
                    .string()
                    .refine((value) => ingredientCodes.has(value)),
                quantity: z.number().positive().max(1000000),
                unit: z
                    .enum([...recipeUnits, "pcs"])
                    .transform((unit) =>
                        unit === "pcs" ? defaultRecipeUnit : unit,
                    )
                    .default(defaultRecipeUnit),
            }),
        )
        .min(1)
        .max(100)
        .refine(
            (items) =>
                new Set(items.map((item) => item.ingredientCode)).size ===
                items.length,
        ),
    steps: z
        .array(
            z.object({
                description: z.string().trim().min(1).max(5000),
                imageUrl: imageUrl.default(""),
            }),
        )
        .min(1)
        .max(100),
});
export type RecipeInput = z.input<typeof recipeInputSchema>;

export function filterRecipes<T extends { name: string; groupName: string }>(
    items: T[],
    query: string,
    group: string,
) {
    const normalize = (value: string) =>
        value
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase()
            .trim();
    const words = normalize(query).split(/\s+/).filter(Boolean);
    return items.filter(
        (item) =>
            (!group || item.groupName === group) &&
            words.every((word) => normalize(item.name).includes(word)),
    );
}
