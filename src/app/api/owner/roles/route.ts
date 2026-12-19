import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    getRoles,
    saveRole,
} from "@/features/roles/lib/roleData";

export async function GET() {
    try {
        return invitationReply(await getRoles());
    } catch (error) {
        return ownerFailure(error);
    }
}

export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return invitationReply(
            await saveRole(await readInvitationJson(request)),
            201,
        );
    } catch (error) {
        return ownerFailure(error);
    }
}
