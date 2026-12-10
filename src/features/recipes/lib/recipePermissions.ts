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
    // Temporary pre-authentication access, explicitly enabled for the current phase.
    // Replace these capabilities with verified token permissions when authentication is implemented.
    return resolveRecipePermissions(["recipes:edit", "recipes:delete"]);
}
