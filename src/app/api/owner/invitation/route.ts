import { isEmailTestKeyValid } from "@/features/dev/lib/emailTest";
import { ownerInvitationSchema } from "@/features/auth/lib/invitationValidation";
import { inviteOwner } from "@/features/auth/lib/ownerInvitation";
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
        const origin = requireInvitationOrigin(request);
        // Required in development as well. EMAIL_TEST_ENABLED/recipient allowlist do not apply.
        if (!isEmailTestKeyValid(request.headers.get("x-email-test-key")))
            throw new InvitationError("unauthorized", 403);
        const parsed = ownerInvitationSchema.safeParse(
            await readInvitationJson(request),
        );
        if (!parsed.success) throw new InvitationError("invalid", 400);
        await inviteOwner(parsed.data, origin);
        return invitationReply({ sent: true });
    } catch (error) {
        return invitationFailure(error);
    }
}
