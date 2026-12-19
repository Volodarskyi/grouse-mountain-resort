import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    deleteOrganizationType,
    saveOrganizationType,
} from "@/features/organization-types/lib/organizationTypeData";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return invitationReply(
            await saveOrganizationType(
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
        await deleteOrganizationType((await context.params).id);
        return invitationReply({ deleted: true });
    } catch (error) {
        return ownerFailure(error);
    }
}
