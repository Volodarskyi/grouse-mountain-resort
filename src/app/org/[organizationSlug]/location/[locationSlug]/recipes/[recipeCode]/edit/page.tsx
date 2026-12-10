import { notFound } from "next/navigation";
import { Alert } from "antd";
import { loadRecipePageData } from "@/views/RecipesPage/loadRecipePageData";
import { RecipeCreatePage } from "@/views/RecipesPage/RecipeCreatePage";
import { getRecipePermissions } from "@/features/recipes/lib/recipePermissions";
import { recipeTexts as t } from "@/features/recipes/lib/recipeTexts";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";

export default async function EditRecipeRoute({
    params,
}: {
    params: Promise<RecipeRouteParams & { recipeCode: string }>;
}) {
    if (!(await getRecipePermissions()).canEdit)
        return (
            <main className="recipes-page">
                <Alert type="warning" title={t.noEditPermission} showIcon />
            </main>
        );
    const route = await params;
    const data = await loadRecipePageData(route);
    if (!data) notFound();
    if ("error" in data) return data.error;
    const recipe = data.recipes.find((item) => item.code === route.recipeCode);
    if (!recipe) notFound();
    return (
        <RecipeCreatePage
            initialRecipe={recipe}
            baseHref={data.baseHref}
            apiHref={`/api${data.baseHref}`}
            groups={data.groups}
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
        />
    );
}
