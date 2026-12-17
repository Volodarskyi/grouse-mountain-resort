import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getRecipeScope } from "@/features/recipes/lib/recipes";
import {
    LocalRecipeImageError,
    saveLocalRecipeImage,
} from "@/features/recipes/lib/localRecipeImages";
import {
    isRecipeImageUploadPath,
    maxRecipeImageBytes,
    recipeImageContentTypes,
} from "@/features/recipes/lib/recipeImagePolicy";
import type { RecipeRouteParams } from "@/features/recipes/model/recipeTypes";

export const runtime = "nodejs";

export async function POST(
    request: Request,
    { params }: { params: Promise<RecipeRouteParams> },
) {
    const { organizationSlug, locationSlug } = await params;
    if (
        process.env.NODE_ENV === "development" &&
        !process.env.BLOB_READ_WRITE_TOKEN?.trim()
    ) {
        if (
            Number(request.headers.get("content-length")) >
            maxRecipeImageBytes + 64 * 1024
        )
            return Response.json(
                { error: "Image is too large" },
                { status: 413 },
            );
        try {
            await requireSuperAdmin();
            requireInvitationOrigin(request);
        } catch (error) {
            return invitationFailure(error);
        }
        let formData: FormData;
        try {
            formData = await request.formData();
        } catch {
            return Response.json({ error: "Invalid upload" }, { status: 400 });
        }
        const file = formData.get("file");
        if (!(file instanceof File))
            return Response.json(
                { error: "Image is required" },
                { status: 400 },
            );
        try {
            if (!(await getRecipeScope(organizationSlug, locationSlug)))
                return Response.json(
                    { error: "Location not found" },
                    { status: 404 },
                );
            return Response.json(
                await saveLocalRecipeImage(
                    file,
                    organizationSlug,
                    locationSlug,
                ),
                { status: 201 },
            );
        } catch (error) {
            if (error instanceof LocalRecipeImageError)
                return Response.json({ error: error.message }, { status: 400 });
            return Response.json(
                { error: "Local image upload failed" },
                { status: 500 },
            );
        }
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
        return Response.json(
            { error: "Photo storage is not configured" },
            { status: 503 },
        );
    }
    let body: HandleUploadBody;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Invalid upload" }, { status: 400 });
    }
    if (
        !body ||
        typeof body !== "object" ||
        !["blob.generate-client-token", "blob.upload-completed"].includes(
            body.type,
        )
    ) {
        return Response.json({ error: "Invalid upload" }, { status: 400 });
    }
    try {
        const response = await handleUpload({
            request,
            body,
            onBeforeGenerateToken: async (pathname) => {
                await requireSuperAdmin();
                requireInvitationOrigin(request);
                if (
                    !isRecipeImageUploadPath(
                        pathname,
                        organizationSlug,
                        locationSlug,
                    )
                )
                    throw new Error("Invalid image path");
                if (!(await getRecipeScope(organizationSlug, locationSlug)))
                    throw new Error("Location not found");
                return {
                    allowedContentTypes: recipeImageContentTypes,
                    maximumSizeInBytes: maxRecipeImageBytes,
                    addRandomSuffix: true,
                    allowOverwrite: false,
                    validUntil: Date.now() + 5 * 60 * 1000,
                };
            },
            // The SDK verifies the callback signature. The recipe form saves the URL on recipe submission.
            onUploadCompleted: async () => {},
        });
        return Response.json(response);
    } catch {
        return Response.json({ error: "Image upload failed" }, { status: 400 });
    }
}
