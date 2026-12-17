import { invitationPreviewSchema } from "@/features/auth/lib/invitationValidation";
import { previewOwnerInvitation } from "@/features/auth/lib/ownerInvitation";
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
        const parsed = invitationPreviewSchema.safeParse(
            await readInvitationJson(request),
        );
        if (!parsed.success) throw new InvitationError("invalid", 400);
        return invitationReply(await previewOwnerInvitation(parsed.data.token));
    } catch (error) {
        return invitationFailure(error);
    }
}
