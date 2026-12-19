import { z } from "zod";

export const jobTitleInputSchema = z
    .object({
        jobTitle: z
            .string()
            .trim()
            .min(1)
            .max(150)
            .regex(/^[^\x00-\x1f]+$/),
        description: z.string().trim().max(2000).default(""),
    })
    .strict();
