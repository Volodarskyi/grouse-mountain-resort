import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { z } from "zod";

import { deleteMenuItem, updateMenuItem } from "@/features/menu/lib/menuItems";

type MenuItemRouteContext = {
    params: Promise<{
        menuItemId: string;
    }>;
};

async function handlePATCH(request: Request, { params }: MenuItemRouteContext) {
    try {
        const { menuItemId } = await params;
        const body = await request.json();
        const menuItem = await updateMenuItem(menuItemId, body);

        if (!menuItem) {
            return Response.json(
                {
                    error: "Menu item not found",
                },
                { status: 404 },
            );
        }

        return Response.json({ menuItem });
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

async function handleDELETE(
    _request: Request,
    { params }: MenuItemRouteContext,
) {
    try {
        const { menuItemId } = await params;
        const menuItem = await deleteMenuItem(menuItemId);

        if (!menuItem) {
            return Response.json(
                {
                    error: "Menu item not found",
                },
                { status: 404 },
            );
        }

        return Response.json({ menuItem });
    } catch (error) {
        console.error(error);

        return Response.json(
            {
                error: "Internal server error",
            },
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
