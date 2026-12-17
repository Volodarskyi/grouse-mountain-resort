import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { z } from "zod";

import { createMenuItem } from "@/features/menu/lib/menuItems";

async function handlePOST(request: Request) {
    try {
        const body = await request.json();
        const menuItem = await createMenuItem(body);

        return Response.json({ menuItem }, { status: 201 });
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

export async function POST(...args: Parameters<typeof handlePOST>) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(args[0]);
        return await handlePOST(...args);
    } catch (error) {
        return invitationFailure(error);
    }
}
