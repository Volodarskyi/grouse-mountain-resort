import { notFound } from "next/navigation";
import { loadRecipePageData } from "@/views/RecipesPage/loadRecipePageData";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";
import { RecipesPage } from "@/views/RecipesPage/RecipesPage";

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
            recipes={data.recipes}
            groups={data.groups}
            baseHref={data.baseHref}
            locationName={data.locationName}
            initialQuery={typeof search.q === "string" ? search.q : ""}
            initialGroup={typeof search.group === "string" ? search.group : ""}
        />
    );
}
