import { requireLocationAccess } from "@/features/auth/lib/tenantAccess";
import {
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { z } from "zod";

import {
    OrderError,
    updateOrderItemStatusForLocation,
} from "@/features/orders/lib/orders";

type OrderItemRouteContext = {
    params: Promise<{
        itemId: string;
        locationSlug: string;
        orderId: string;
        organizationSlug: string;
    }>;
};

function getErrorResponse(error: unknown) {
    if (error instanceof z.ZodError) {
        return Response.json(
            {
                error: "Validation error",
                issues: error.issues,
            },
            { status: 400 },
        );
    }

    if (error instanceof OrderError) {
        return Response.json(
            {
                code: error.code,
                error: error.message,
            },
            { status: error.status },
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

async function handlePATCH(request: Request, context: OrderItemRouteContext) {
    try {
        const { itemId, locationSlug, orderId, organizationSlug } =
            await context.params;
        const body = await request.json();
        const order = await updateOrderItemStatusForLocation(
            organizationSlug,
            locationSlug,
            orderId,
            itemId,
            body,
        );

        return Response.json({ order });
    } catch (error) {
        return getErrorResponse(error);
    }
}

export async function PATCH(...args: Parameters<typeof handlePATCH>) {
    try {
        const { organizationSlug, locationSlug } = await args[1].params;
        await requireLocationAccess(organizationSlug, locationSlug);
        requireInvitationOrigin(args[0]);
        return await handlePATCH(...args);
    } catch (error) {
        return invitationFailure(error);
    }
}
