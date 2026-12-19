import { z } from "zod";

export const assignmentSchema = z.object({
    employeeId: z.string().regex(/^[a-f0-9]{24}$/i),
    recipeCode: z.string().trim().min(1).max(150),
});

export const completionSchema = z.object({
    id: z.string().regex(/^[a-f0-9]{24}$/i),
});
