import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { z } from "zod";
import { createRecipe } from "@/features/recipes/lib/recipes";
import { RecipeGroupCreationForbiddenError } from "@/features/recipes/lib/recipeGroups";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";

async function handlePOST(
    request: Request,
    { params }: { params: Promise<RecipeRouteParams> },
) {
    const { organizationSlug, locationSlug } = await params;
    let input: unknown;
    try {
        input = await request.json();
    } catch {
        return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }
    try {
        const recipe = await createRecipe(
            organizationSlug,
            locationSlug,
            input,
        );
        return recipe
            ? Response.json({ recipe }, { status: 201 })
            : Response.json({ error: "Location not found" }, { status: 404 });
    } catch (error) {
        if (error instanceof RecipeGroupCreationForbiddenError)
            return Response.json(
                {
                    error: "Only the application owner or administrator can create recipe groups",
                },
                { status: 403 },
            );
        if (error instanceof z.ZodError)
            return Response.json(
                { error: "Invalid recipe", issues: error.issues },
                { status: 400 },
            );
        console.error("Recipe creation failed", error);
        return Response.json(
            { error: "Unable to save recipe" },
            { status: 500 },
        );
    }
}

export async function POST(...args: Parameters<typeof handlePOST>) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(args[0]);
        return await handlePOST(...args);
    } catch (error) {
        return invitationFailure(error);
    }
}
