import { z } from "zod";
import {
    InvitationError,
    invitationFailure,
    invitationReply,
} from "@/features/auth/lib/invitationHttp";

export function ownerFailure(error: unknown) {
    if (error instanceof z.ZodError)
        return invitationReply({ error: "invalid" }, 400);
    if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
    )
        return invitationFailure(new InvitationError("duplicate", 409));
    return invitationFailure(error);
}
