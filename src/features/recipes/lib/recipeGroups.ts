export class RecipeGroupCreationForbiddenError extends Error {
    constructor() {
        super(
            "New recipe groups require an authenticated application owner or administrator",
        );
    }
}

// Creating a recipe may reuse a group; group management belongs to a separate privileged flow.
export function resolveExistingRecipeGroup(
    requestedName: string,
    existingNames: string[],
) {
    const name = requestedName.trim().toLocaleLowerCase();
    const existing = existingNames.find(
        (group) => group.trim().toLocaleLowerCase() === name && name.length > 0,
    );
    if (!existing) throw new RecipeGroupCreationForbiddenError();
    return existing;
}
