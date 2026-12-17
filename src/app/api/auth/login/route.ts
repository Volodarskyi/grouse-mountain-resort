import { login, loginSchema } from "@/features/auth/lib/login";
import { createSession } from "@/features/auth/lib/session";
import {
    InvitationError,
    invitationReply,
    invitationFailure,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";

export const runtime = "nodejs";
export async function POST(request: Request) {
    try {
        requireInvitationOrigin(request);
        const parsed = loginSchema.safeParse(await readInvitationJson(request));
        if (!parsed.success) throw new InvitationError("invalid", 400);
        const id = await login(parsed.data);
        await createSession(id);
        return invitationReply({ redirectTo: "/dashboard" });
    } catch (error) {
        return invitationFailure(error);
    }
}
