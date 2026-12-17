import { invitationAcceptSchema } from "@/features/auth/lib/invitationValidation";
import { acceptOwnerInvitation } from "@/features/auth/lib/ownerInvitation";
import { createSession } from "@/features/auth/lib/session";
import {
    InvitationError,
    invitationFailure,
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";

export const runtime = "nodejs";

export async function POST(request: Request) {
    try {
        requireInvitationOrigin(request);
        const parsed = invitationAcceptSchema.safeParse(
            await readInvitationJson(request),
        );
        if (!parsed.success) throw new InvitationError("invalid", 400);
        const userId = await acceptOwnerInvitation(
            parsed.data.token,
            parsed.data.password,
        );
        await createSession(userId);
        return invitationReply({ activated: true, redirectTo: "/dashboard" });
    } catch (error) {
        return invitationFailure(error);
    }
}
