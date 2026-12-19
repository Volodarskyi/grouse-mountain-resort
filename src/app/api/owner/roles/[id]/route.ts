import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    deleteRole,
    saveRole,
} from "@/features/roles/lib/roleData";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return invitationReply(
            await saveRole(
                await readInvitationJson(request),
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
        await deleteRole((await context.params).id);
        return invitationReply({ deleted: true });
    } catch (error) {
        return ownerFailure(error);
    }
}
