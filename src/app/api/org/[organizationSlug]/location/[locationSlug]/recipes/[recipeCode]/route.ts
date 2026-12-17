import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { z } from "zod";
import {
    deleteRecipe,
    RecipeInUseError,
    updateRecipe,
} from "@/features/recipes/lib/recipes";
import { getRecipePermissions } from "@/features/recipes/lib/recipePermissions";
import { RecipeGroupCreationForbiddenError } from "@/features/recipes/lib/recipeGroups";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";

type Context = { params: Promise<RecipeRouteParams & { recipeCode: string }> };

async function handlePATCH(request: Request, { params }: Context) {
    if (!(await getRecipePermissions()).canEdit)
        return Response.json({ error: "Forbidden" }, { status: 403 });
    let input: unknown;
    try {
        input = await request.json();
    } catch {
        return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }
    const { organizationSlug, locationSlug, recipeCode } = await params;
    try {
        const recipe = await updateRecipe(
            organizationSlug,
            locationSlug,
            recipeCode,
            input,
        );
        return recipe
            ? Response.json({ recipe })
            : Response.json({ error: "Recipe not found" }, { status: 404 });
    } catch (error) {
        if (error instanceof z.ZodError)
            return Response.json({ error: "Invalid recipe" }, { status: 400 });
        if (error instanceof RecipeGroupCreationForbiddenError)
            return Response.json({ error: "Unknown group" }, { status: 403 });
        return Response.json(
            { error: "Unable to update recipe" },
            { status: 500 },
        );
    }
}

async function handleDELETE(_request: Request, { params }: Context) {
    if (!(await getRecipePermissions()).canDelete)
        return Response.json({ error: "Forbidden" }, { status: 403 });
    const { organizationSlug, locationSlug, recipeCode } = await params;
    try {
        return (await deleteRecipe(organizationSlug, locationSlug, recipeCode))
            ? new Response(null, { status: 204 })
            : Response.json({ error: "Recipe not found" }, { status: 404 });
    } catch (error) {
        if (error instanceof RecipeInUseError)
            return Response.json(
                { error: "Recipe is linked to a menu item" },
                { status: 409 },
            );
        return Response.json(
            { error: "Unable to delete recipe" },
            { status: 500 },
        );
    }
}

export async function PATCH(...args: Parameters<typeof handlePATCH>) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(args[0]);
        return await handlePATCH(...args);
    } catch (error) {
        return invitationFailure(error);
    }
}

export async function DELETE(...args: Parameters<typeof handleDELETE>) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(args[0]);
        return await handleDELETE(...args);
    } catch (error) {
        return invitationFailure(error);
    }
}
