import { z } from "zod";

export const departmentCatalogIdSchema = z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z][a-z0-9_]*$/);
export const departmentCatalogInputSchema = z
    .object({
        id: departmentCatalogIdSchema,
        parentId: z
            .union([z.literal(""), departmentCatalogIdSchema])
            .default(""),
        name: z
            .string()
            .trim()
            .min(1)
            .max(150)
            .regex(/^[^\x00-\x1f]+$/),
        description: z.string().trim().max(2000).default(""),
    })
    .strict()
    .refine((data) => data.id !== data.parentId, { path: ["parentId"] });
