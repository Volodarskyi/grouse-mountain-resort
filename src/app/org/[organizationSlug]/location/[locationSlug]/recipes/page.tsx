import { notFound } from "next/navigation";
import { loadRecipePageData } from "@/views/RecipesPage/loadRecipePageData";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";
import { RecipesPage } from "@/views/RecipesPage/RecipesPage";
import { getRecipePermissions } from "@/features/recipes/lib/recipePermissions";

export default async function RecipesModulePage({
    params,
    searchParams,
}: {
    params: Promise<RecipeRouteParams>;
    searchParams: Promise<{ q?: string; group?: string }>;
}) {
    const route = await params;
    const data = await loadRecipePageData(route);
    if (!data) notFound();
    if ("error" in data) return data.error;
    const search = await searchParams;
    return (
        <RecipesPage
            canManage={(await getRecipePermissions()).canEdit}
            recipes={data.recipes}
            groups={data.groups}
            groupIcons={data.groupIcons}
            baseHref={data.baseHref}
            initialQuery={typeof search.q === "string" ? search.q : ""}
            initialGroup={typeof search.group === "string" ? search.group : ""}
        />
    );
}
