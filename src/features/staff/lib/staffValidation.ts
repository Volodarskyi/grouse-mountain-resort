import { z } from "zod";
import { idSchema } from "@/features/owner/lib/ownerValidation";
const optionalId = z.union([idSchema, z.literal("")]).default("");
const name = z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[^\x00-\x1f]+$/);
export const staffDepartmentSchema = z
    .object({
        kind: z.literal("department"),
        id: optionalId,
        catalogId: z.string().regex(/^[a-z][a-z0-9_]{0,99}$/),
        parentId: optionalId,
        groupId: optionalId,
    })
    .strict();
export const staffEmployeeSchema = z
    .object({
        kind: z.literal("employee"),
        id: optionalId,
        firstName: name,
        secondName: name,
        email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
        jobTitleId: idSchema,
        departmentId: idSchema,
        managerId: optionalId,
        groupIds: z
            .array(idSchema)
            .max(100)
            .refine((ids) => new Set(ids).size === ids.length),
        locationIds: z
            .array(idSchema)
            .max(100)
            .refine((ids) => new Set(ids).size === ids.length),
        staffAdminRole: z.enum([
            "",
            "organization_admin",
            "department_admin",
            "group_admin",
        ]),
        staffAdminScopeId: optionalId,
    })
    .strict();
export const staffCommandSchema = z.discriminatedUnion("kind", [
    staffDepartmentSchema,
    staffEmployeeSchema,
    z.object({ kind: z.literal("deleteDepartment"), id: idSchema }).strict(),
    z.object({ kind: z.literal("deleteEmployee"), id: idSchema }).strict(),
    z
        .object({
            kind: z.literal("invite"),
            id: idSchema,
            locale: z.enum(["en", "fr"]),
        })
        .strict(),
]);
