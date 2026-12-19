import { readLocationTypeJson } from "@/features/location-types/lib/locationTypeHttp";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    getLocationTypes,
    saveLocationType,
} from "@/features/location-types/lib/locationTypeData";

export async function GET() {
    try {
        return invitationReply(await getLocationTypes());
    } catch (error) {
        return ownerFailure(error);
    }
}

export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return invitationReply(
            await saveLocationType(await readLocationTypeJson(request)),
            201,
        );
    } catch (error) {
        return ownerFailure(error);
    }
}
