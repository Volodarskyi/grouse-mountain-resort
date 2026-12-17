import { createUser } from "@/features/users/lib/createUser";
import { getUsers } from "@/features/users/lib/getUsers";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
export async function GET() {
    try {
        await requireSuperAdmin();
        return invitationReply({ users: await getUsers() });
    } catch (error) {
        return ownerFailure(error);
    }
}
export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        const user = await createUser(
            (await readInvitationJson(request)) as Parameters<
                typeof createUser
            >[0],
        );
        return invitationReply({ user }, 201);
    } catch (error) {
        return ownerFailure(error);
    }
}
