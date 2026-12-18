import { getOwnerData } from "@/features/owner/lib/ownerData";
import { organizationManagementData } from "@/features/owner/lib/organizationManagement";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    InvitationError,
    invitationReply,
} from "@/features/auth/lib/invitationHttp";

export async function GET(
    _request: Request,
    context: { params: Promise<{ organizationSlug: string }> },
) {
    try {
        const { organizationSlug } = await context.params;
        const data = organizationManagementData(
            await getOwnerData(),
            organizationSlug,
        );
        if (!data) throw new InvitationError("notFound", 404);
        return invitationReply(data);
    } catch (error) {
        return ownerFailure(error);
    }
}
