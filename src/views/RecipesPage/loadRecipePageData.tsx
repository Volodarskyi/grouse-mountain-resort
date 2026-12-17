import { Alert } from "antd";
import { resolveTenantContext } from "@/features/tenancy/lib/tenancyServer";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";
import { recipeTexts as t } from "@/features/recipes/lib/recipeTexts";
import {
    getRecipes,
    getRecipeMenuGroups,
} from "@/features/recipes/lib/recipes";
import "./RecipesPage.Styles.scss";

export async function loadRecipePageData({
    organizationSlug,
    locationSlug,
}: RecipeRouteParams) {
    const tenant = await resolveTenantContext(organizationSlug, locationSlug);
    if (!tenant) return null;
    try {
        const [recipes, groups] = await Promise.all([
            getRecipes(organizationSlug, locationSlug),
            getRecipeMenuGroups(organizationSlug, locationSlug),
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
            groups: groups.map((group) => group.name),
            groupIcons: Object.fromEntries(
                groups.map((group) => [group.name, group.icon]),
            ),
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
