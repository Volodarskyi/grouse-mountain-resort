import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import { saveModuleSettings } from "@/features/module-settings/lib/moduleSettingsData";
import { readModuleSettingsJson } from "@/features/module-settings/lib/moduleSettingsHttp";

export async function PATCH(
    request: Request,
    context: { params: Promise<{ slug: string }> },
) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return invitationReply(
            await saveModuleSettings(
                (await context.params).slug,
                await readModuleSettingsJson(request),
            ),
        );
    } catch (error) {
        return ownerFailure(error);
    }
}
