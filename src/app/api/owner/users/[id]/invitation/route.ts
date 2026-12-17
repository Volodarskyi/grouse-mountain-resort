import { z } from "zod";
import { sendManagedInvitation } from "@/features/owner/lib/ownerData";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
const schema = z.object({ locale: z.enum(["en", "fr"]) }).strict();
export async function POST(
    request: Request,
    context: { params: Promise<{ id: string }> },
) {
    try {
        await requireSuperAdmin();
        const origin = requireInvitationOrigin(request);
        const { locale } = schema.parse(await readInvitationJson(request));
        await sendManagedInvitation((await context.params).id, origin, locale);
        return invitationReply({ sent: true });
    } catch (error) {
        return ownerFailure(error);
    }
}
