import { z } from "zod";
export const idSchema = z.string().regex(/^[a-f\d]{24}$/i);
export const organizationDeactivationSchema = z
    .object({ status: z.literal("inactive") })
    .strict();
const name = z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[^\x00-\x1f]+$/);
export const organizationInputSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1)
            .max(150)
            .regex(/^[^\x00-\x1f]+$/),
        slug: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
        status: z.enum(["active", "inactive"]),
        logoUrl: z.string().max(2048).optional(),
    })
    .strict();
export const managedUserInputSchema = z
    .object({
        email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
        firstName: name,
        secondName: name,
        jobTitle: name,
        accessLevel: z.enum(["super_admin", "employee"]),
        organizationId: z.union([idSchema, z.literal("")]),
        departmentId: z.union([idSchema, z.literal("")]).default(""),
        managerId: z.union([idSchema, z.literal("")]).default(""),
        groupIds: z
            .array(idSchema)
            .max(100)
            .refine((ids) => new Set(ids).size === ids.length)
            .default([]),
        locationIds: z
            .array(idSchema)
            .max(100)
            .refine((ids) => new Set(ids).size === ids.length),
    })
    .strict()
    .superRefine((input, ctx) => {
        if (input.accessLevel === "employee" && !input.organizationId)
            ctx.addIssue({
                code: "custom",
                path: ["organizationId"],
                message: "Organization required",
            });
        if (
            input.accessLevel === "super_admin" &&
            (input.organizationId ||
                input.departmentId ||
                input.managerId ||
                input.groupIds.length ||
                input.locationIds.length)
        )
            ctx.addIssue({
                code: "custom",
                path: ["organizationId"],
                message: "Global access cannot have a tenant scope",
            });
    });
export const managedUserUpdateSchema = z
    .object({
        profile: managedUserInputSchema,
        status: z.enum(["new", "pending", "active", "updated", "fired"]),
    })
    .strict();
