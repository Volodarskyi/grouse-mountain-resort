import { requireSuperAdmin } from "@/features/auth/lib/session";
import { requireLocationAccessByIds } from "@/features/auth/lib/tenantAccess";
import {
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { z } from "zod";

import { createMenuGroup, getMenuGroups } from "@/features/menu/lib/menuGroups";

async function handleGET(request: Request) {
    const url = new URL(request.url);
    const organizationId = url.searchParams.get("organizationId") ?? "";
    const locationId = url.searchParams.get("locationId") ?? "";

    const groups = await getMenuGroups(organizationId, locationId);

    return Response.json({ groups });
}

async function handlePOST(request: Request) {
    try {
        const body = await request.json();
        const group = await createMenuGroup(body);

        return Response.json({ group }, { status: 201 });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return Response.json(
                {
                    error: "Validation error",
                    issues: error.issues,
                },
                { status: 400 },
            );
        }

        console.error(error);

        return Response.json(
            {
                error: "Internal server error",
            },
            { status: 500 },
        );
    }
}

export async function GET(...args: Parameters<typeof handleGET>) {
    try {
        const url = new URL(args[0].url);
        await requireLocationAccessByIds(
            url.searchParams.get("organizationId") ?? "",
            url.searchParams.get("locationId") ?? "",
        );
        return await handleGET(...args);
    } catch (error) {
        return invitationFailure(error);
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
