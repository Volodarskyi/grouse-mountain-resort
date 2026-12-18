import {
    saveOrganization,
    deleteOrganization,
    updateOrganizationDetails,
    deactivateOrganization,
} from "@/features/owner/lib/ownerData";
import {
    organizationInputSchema,
    organizationDeactivationSchema,
} from "@/features/owner/lib/ownerValidation";
import { isEmailTestKeyValid } from "@/features/dev/lib/emailTest";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import { organizationCreationSchema } from "@/features/owner/lib/organizationCreation";
import { maxOrganizationLogoBytes } from "@/features/owner/lib/organizationLogos";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
    InvitationError,
} from "@/features/auth/lib/invitationHttp";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        const { id } = await context.params;
        if (
            request.headers.get("content-type")?.split(";")[0].trim() ===
            "multipart/form-data"
        ) {
            if (
                Number(request.headers.get("content-length")) >
                maxOrganizationLogoBytes + 64 * 1024
            )
                throw new InvitationError("invalidLogo", 413);
            let form: FormData;
            try {
                form = await request.formData();
            } catch {
                throw new InvitationError("invalid", 400);
            }
            const { name } = organizationCreationSchema.parse({
                name: form.get("name"),
            });
            const logo = form.get("logo");
            if (logo !== null && !(logo instanceof File))
                throw new InvitationError("invalidLogo", 400);
            await updateOrganizationDetails(id, { name, logo });
            return invitationReply({ saved: true });
        }
        const input = await readInvitationJson(request);
        if (organizationDeactivationSchema.safeParse(input).success) {
            await deactivateOrganization(id);
        } else {
            await saveOrganization(organizationInputSchema.parse(input), id);
        }
        return invitationReply({ saved: true });
    } catch (error) {
        return ownerFailure(error);
    }
}
export async function DELETE(request: Request, context: Context) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        if (!isEmailTestKeyValid(request.headers.get("x-email-test-key")))
            throw new InvitationError("invalidDeletionKey", 403);
        await deleteOrganization((await context.params).id);
        return invitationReply({ deleted: true });
    } catch (error) {
        return ownerFailure(error);
    }
}
