import { z } from "zod";

const name = z
    .string()
    .trim()
    .min(1)
    .max(150)
    .regex(/^[^\x00-\x1f]+$/);
const slug = z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const structureInputSchema = z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("department"), name }).strict(),
    z.object({ kind: z.literal("group"), name }).strict(),
    z
        .object({
            kind: z.literal("location"),
            name,
            slug,
            address: z.string().trim().min(1).max(500),
            timezone: z.string().refine((value) => {
                try {
                    new Intl.DateTimeFormat("en", { timeZone: value });
                    return true;
                } catch {
                    return false;
                }
            }),
            imageUrl: z
                .string()
                .max(2048)
                .refine((value) => {
                    if (/^\/(?!\/)[^\\\s]*$/.test(value)) return true;
                    try {
                        return new URL(value).protocol === "https:";
                    } catch {
                        return false;
                    }
                }),
            type: z.enum(["restaurant", "fast_food", "cafe", "bar"]),
        })
        .strict(),
]);

export const organizationSlugSchema = slug;
