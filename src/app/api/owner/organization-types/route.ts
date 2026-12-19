import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    getOrganizationTypes,
    saveOrganizationType,
} from "@/features/organization-types/lib/organizationTypeData";

export async function GET() {
    try {
        return invitationReply(await getOrganizationTypes());
    } catch (error) {
        return ownerFailure(error);
    }
}

export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return invitationReply(
            await saveOrganizationType(await readInvitationJson(request)),
            201,
        );
    } catch (error) {
        return ownerFailure(error);
    }
}
