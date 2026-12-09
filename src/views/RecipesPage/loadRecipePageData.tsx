import { Alert } from "antd";
import { resolveTenantContext } from "@/features/tenancy/lib/tenancy";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";
import { recipeTexts as t } from "@/features/recipes/lib/recipeTexts";
import {
    getRecipes,
    getRecipeGroupNames,
} from "@/features/recipes/lib/recipes";
import "./RecipesPage.Styles.scss";

export async function loadRecipePageData({
    organizationSlug,
    locationSlug,
}: RecipeRouteParams) {
    const tenant = resolveTenantContext(organizationSlug, locationSlug);
    if (!tenant) return null;
    try {
        const [recipes, groups] = await Promise.all([
            getRecipes(organizationSlug, locationSlug),
            getRecipeGroupNames(organizationSlug, locationSlug),
        ]);
        if (!recipes)
            return {
                error: (
                    <main className="recipes-page">
                        <Alert type="warning" title={t.notSeeded} showIcon />
                    </main>
                ),
            };
        return {
            recipes,
            groups,
            locationName: tenant.location.name,
            baseHref: `/org/${organizationSlug}/location/${locationSlug}/recipes`,
        };
    } catch {
        return {
            error: (
                <main className="recipes-page">
                    <Alert type="error" title={t.unavailable} showIcon />
                </main>
            ),
        };
    }
}
