import { readLocationTypeJson } from "@/features/location-types/lib/locationTypeHttp";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    deleteLocationType,
    saveLocationType,
} from "@/features/location-types/lib/locationTypeData";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return invitationReply(
            await saveLocationType(
                await readLocationTypeJson(request),
                (await context.params).id,
            ),
        );
    } catch (error) {
        return ownerFailure(error);
    }
}

export async function DELETE(request: Request, context: Context) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        await deleteLocationType((await context.params).id);
        return invitationReply({ deleted: true });
    } catch (error) {
        return ownerFailure(error);
    }
}
