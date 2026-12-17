import { getOwnerData } from "@/features/owner/lib/ownerData";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import { invitationReply } from "@/features/auth/lib/invitationHttp";
export async function GET() {
    try {
        return invitationReply(await getOwnerData());
    } catch (error) {
        return ownerFailure(error);
    }
}
