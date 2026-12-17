import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { seedGrouseMountain } from "@/features/dev/lib/seedGrouseMountain";

async function handlePOST() {
    try {
        const seed = await seedGrouseMountain();

        return Response.json({ seed }, { status: 201 });
    } catch (error) {
        console.error(error);

        return Response.json(
            {
                error: "Seed failed",
            },
            { status: 500 },
        );
    }
}

export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return await handlePOST();
    } catch (error) {
        return invitationFailure(error);
    }
}
