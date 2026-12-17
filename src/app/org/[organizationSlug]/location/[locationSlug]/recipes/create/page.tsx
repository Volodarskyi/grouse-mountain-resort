import { notFound } from "next/navigation";
import { loadRecipePageData } from "@/views/RecipesPage/loadRecipePageData";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";
import { RecipeCreatePage } from "@/views/RecipesPage/RecipeCreatePage";
import { getRecipePermissions } from "@/features/recipes/lib/recipePermissions";

export default async function CreateRecipeRoute({
    params,
}: {
    params: Promise<RecipeRouteParams>;
}) {
    const route = await params;
    if (!(await getRecipePermissions()).canEdit) notFound();
    const data = await loadRecipePageData(route);
    if (!data) notFound();
    if ("error" in data) return data.error;
    return (
        <RecipeCreatePage
            baseHref={data.baseHref}
            apiHref={`/api${data.baseHref}`}
            imagePathPrefix={`recipes/${route.organizationSlug}/${route.locationSlug}/`}
            photoUploadsAvailable={Boolean(
                process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
                process.env.NODE_ENV === "development",
            )}
            photoUploadMode={
                !process.env.BLOB_READ_WRITE_TOKEN?.trim() &&
                process.env.NODE_ENV === "development"
                    ? "local"
                    : "blob"
            }
            groups={data.groups}
        />
    );
}
