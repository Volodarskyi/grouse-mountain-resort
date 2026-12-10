export const maxRecipeImageBytes = 5 * 1024 * 1024;
export const recipeImageContentTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

export function getRecipeImageExtension(contentType: string) {
    return (
        (
            {
                "image/jpeg": "jpg",
                "image/png": "png",
                "image/webp": "webp",
            } as Record<string, string>
        )[contentType] ?? null
    );
}

export function isRecipeImageUploadPath(
    pathname: string,
    organizationSlug: string,
    locationSlug: string,
) {
    const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
    if (
        ![organizationSlug, locationSlug].every(
            (slug) => slug.length <= 100 && slugPattern.test(slug),
        )
    )
        return false;
    const prefix = `recipes/${organizationSlug}/${locationSlug}/`;
    return (
        pathname.startsWith(prefix) &&
        /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(?:jpg|png|webp)$/.test(
            pathname.slice(prefix.length),
        )
    );
}
