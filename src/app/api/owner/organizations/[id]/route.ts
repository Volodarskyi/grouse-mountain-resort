import {
    saveOrganization,
    deleteOrganization,
} from "@/features/owner/lib/ownerData";
import { organizationInputSchema } from "@/features/owner/lib/ownerValidation";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        const { id } = await context.params;
        await saveOrganization(
            organizationInputSchema.parse(await readInvitationJson(request)),
            id,
        );
        return invitationReply({ saved: true });
    } catch (error) {
        return ownerFailure(error);
    }
}
export async function DELETE(request: Request, context: Context) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        await deleteOrganization((await context.params).id);
        return invitationReply({ deleted: true });
    } catch (error) {
        return ownerFailure(error);
    }
}
