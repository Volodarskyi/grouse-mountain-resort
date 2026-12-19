import { z } from "zod";
import {
    invitationFailure,
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { assignKnowledge, completeKnowledge } from "@/features/knowledge/lib/knowledge";
import type { KnowledgeParams } from "@/features/knowledge/model/knowledgeTypes";

type Context = { params: Promise<KnowledgeParams> };

async function write(request: Request, context: Context, complete: boolean) {
    try {
        requireInvitationOrigin(request);
        const params = await context.params;
        const input = await readInvitationJson(request);
        const assignment = complete
            ? await completeKnowledge(params, input)
            : await assignKnowledge(params, input);
        return invitationReply({ assignment }, complete ? 200 : 201);
    } catch (error) {
        if (error instanceof z.ZodError) return invitationReply({ error: "invalid" }, 400);
        return invitationFailure(error);
    }
}

export async function POST(request: Request, context: Context) {
    return write(request, context, false);
}

export async function PATCH(request: Request, context: Context) {
    return write(request, context, true);
}
