import { z } from "zod";
import { idSchema } from "@/features/owner/lib/ownerValidation";
import { departmentCatalogIdSchema } from "@/features/department-catalog/lib/departmentCatalogValidation";
import { moduleDefinitions } from "./moduleCatalog";

const text = {
    name: z
        .string()
        .trim()
        .min(1)
        .max(150)
        .regex(/^[^\x00-\x1f]+$/),
    description: z.string().trim().max(2000),
};
export const moduleSettingsInputSchema = z
    .object({
        locale: z.enum(["en", "fr"]),
        ...text,
        submodules: z
            .array(z.object({ slug: z.string().max(50), ...text }).strict())
            .max(10),
        allLocationTypes: z.boolean(),
        locationTypeIds: z.array(idSchema).max(200),
        allDepartments: z.boolean(),
        departmentIds: z.array(departmentCatalogIdSchema).max(200),
    })
    .strict()
    .superRefine((data, context) => {
        if (
            new Set(data.locationTypeIds).size !==
                data.locationTypeIds.length ||
            new Set(data.departmentIds).size !== data.departmentIds.length ||
            new Set(data.submodules.map((row) => row.slug)).size !==
                data.submodules.length
        ) {
            context.addIssue({
                code: "custom",
                message: "Duplicate selections",
            });
        }
    });

export function parseModuleSettings(slug: string, input: unknown) {
    const definition = moduleDefinitions.find((row) => row.slug === slug);
    const data = moduleSettingsInputSchema.parse(input);
    const expected: readonly string[] = definition?.children ?? [];
    if (
        !definition ||
        expected.length !== data.submodules.length ||
        data.submodules.some((child) => !expected.includes(child.slug))
    ) {
        throw new z.ZodError([
            {
                code: "custom",
                path: ["submodules"],
                message: "Unknown module or submodule",
            },
        ]);
    }
    return data;
}
