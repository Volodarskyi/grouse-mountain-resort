import { getStaffData, saveStaff } from "@/features/staff/lib/staffData";
import { staffCommandSchema } from "@/features/staff/lib/staffValidation";
import { sendStaffInvitation } from "@/features/staff/lib/staffInvitation";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
type Context = { params: Promise<{ organizationSlug: string }> };
export async function GET(_request: Request, context: Context) {
    try {
        return invitationReply(
            await getStaffData((await context.params).organizationSlug),
        );
    } catch (error) {
        return ownerFailure(error);
    }
}
export async function POST(request: Request, context: Context) {
    try {
        const origin = requireInvitationOrigin(request);
        const { organizationSlug } = await context.params;
        const input = staffCommandSchema.parse(
            await readInvitationJson(request),
        );
        if (input.kind === "invite")
            await sendStaffInvitation(
                organizationSlug,
                input.id,
                origin,
                input.locale,
            );
        else await saveStaff(organizationSlug, input);
        return invitationReply({
            saved: true,
            data: await getStaffData(organizationSlug),
        });
    } catch (error) {
        return ownerFailure(error);
    }
}
