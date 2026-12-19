import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    getJobTitles,
    saveJobTitle,
} from "@/features/job-titles/lib/jobTitleData";

export async function GET() {
    try {
        return invitationReply(await getJobTitles());
    } catch (error) {
        return ownerFailure(error);
    }
}

export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return invitationReply(
            await saveJobTitle(await readInvitationJson(request)),
            201,
        );
    } catch (error) {
        return ownerFailure(error);
    }
}
