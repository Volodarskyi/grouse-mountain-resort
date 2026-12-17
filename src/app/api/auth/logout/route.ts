import { destroySession } from "@/features/auth/lib/session";
import {
    invitationReply,
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";

export async function POST(request: Request) {
    try {
        requireInvitationOrigin(request);
        await destroySession();
        return invitationReply({ redirectTo: "/login" });
    } catch (error) {
        return invitationFailure(error);
    }
}
