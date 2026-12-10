import { notFound } from "next/navigation";
import { loadRecipePageData } from "@/views/RecipesPage/loadRecipePageData";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";
import { RecipePage } from "@/views/RecipesPage/RecipePage";
import { getRecipePermissions } from "@/features/recipes/lib/recipePermissions";

export default async function RecipeRoute({
    params,
    searchParams,
}: {
    params: Promise<RecipeRouteParams & { recipeCode: string }>;
    searchParams: Promise<{ q?: string; group?: string }>;
}) {
    const route = await params;
    const data = await loadRecipePageData(route);
    if (!data) notFound();
    if ("error" in data) return data.error;
    const recipe = data.recipes.find((item) => item.code === route.recipeCode);
    if (!recipe) notFound();
    const search = await searchParams;
    const backParams = new URLSearchParams();
    if (typeof search.q === "string" && search.q) backParams.set("q", search.q);
    if (typeof search.group === "string" && search.group)
        backParams.set("group", search.group);
    return (
        <RecipePage
            recipe={recipe}
            permissions={await getRecipePermissions()}
            apiHref={`/api${data.baseHref}/${encodeURIComponent(recipe.code)}`}
            editHref={`${data.baseHref}/${encodeURIComponent(recipe.code)}/edit`}
            backHref={`${data.baseHref}${backParams.size ? `?${backParams}` : ""}`}
        />
    );
}
