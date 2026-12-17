import { getCurrentUser } from "@/features/auth/lib/session";

export type RecipePermissions = { canEdit: boolean; canDelete: boolean };

export function resolveRecipePermissions(
    trustedCapabilities: readonly string[] | null,
): RecipePermissions {
    return {
        canEdit: trustedCapabilities?.includes("recipes:edit") ?? false,
        canDelete: trustedCapabilities?.includes("recipes:delete") ?? false,
    };
}

export async function getRecipePermissions(): Promise<RecipePermissions> {
    const user = await getCurrentUser();
    return resolveRecipePermissions(
        user?.accessLevel === "super_admin"
            ? ["recipes:edit", "recipes:delete"]
            : null,
    );
}
