import { saveOrganization } from "@/features/owner/lib/ownerData";
import { organizationInputSchema } from "@/features/owner/lib/ownerValidation";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        await saveOrganization(
            organizationInputSchema.parse(await readInvitationJson(request)),
        );
        return invitationReply({ saved: true }, 201);
    } catch (error) {
        return ownerFailure(error);
    }
}
