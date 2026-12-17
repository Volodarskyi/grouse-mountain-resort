import { z } from "zod";
import {
    createManagedUser,
    sendManagedInvitation,
} from "@/features/owner/lib/ownerData";
import { managedUserInputSchema } from "@/features/owner/lib/ownerValidation";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    InvitationError,
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
const schema = z
    .object({ profile: managedUserInputSchema, locale: z.enum(["en", "fr"]) })
    .strict();
export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        const origin = requireInvitationOrigin(request);
        const input = schema.parse(await readInvitationJson(request));
        const id = await createManagedUser(input.profile);
        try {
            await sendManagedInvitation(id, origin, input.locale);
        } catch (error) {
            if (error instanceof InvitationError && error.code === "sendFailed")
                return invitationReply(
                    { created: true, invitationSent: false },
                    201,
                );
            throw error;
        }
        return invitationReply({ created: true, invitationSent: true }, 201);
    } catch (error) {
        return ownerFailure(error);
    }
}
