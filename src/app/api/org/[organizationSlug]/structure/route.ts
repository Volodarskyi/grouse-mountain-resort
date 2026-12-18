import {
    createStructureItem,
    requireStructureOwner,
} from "@/features/owner/lib/structureData";
import { structureInputSchema } from "@/features/owner/lib/structureValidation";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";

export async function POST(
    request: Request,
    context: { params: Promise<{ organizationSlug: string }> },
) {
    try {
        await requireStructureOwner();
        requireInvitationOrigin(request);
        const { organizationSlug } = await context.params;
        await createStructureItem(
            organizationSlug,
            structureInputSchema.parse(await readInvitationJson(request)),
        );
        return invitationReply({ saved: true }, 201);
    } catch (error) {
        return ownerFailure(error);
    }
}
