import { saveOrganization } from "@/features/owner/lib/ownerData";
import { organizationInputSchema } from "@/features/owner/lib/ownerValidation";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    createOrganizationSlug,
    organizationCreationSchema,
} from "@/features/owner/lib/organizationCreation";
import {
    maxOrganizationLogoBytes,
    saveOrganizationLogo,
} from "@/features/owner/lib/organizationLogos";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
    InvitationError,
} from "@/features/auth/lib/invitationHttp";
export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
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
            const slug = createOrganizationSlug(name);
            const logo = form.get("logo");
            if (logo !== null && !(logo instanceof File))
                throw new InvitationError("invalidLogo", 400);
            const logoUrl =
                logo instanceof File
                    ? await saveOrganizationLogo(logo, slug)
                    : "";
            await saveOrganization({ name, slug, status: "active", logoUrl });
            return invitationReply({ saved: true }, 201);
        }
        await saveOrganization(
            organizationInputSchema.parse(await readInvitationJson(request)),
        );
        return invitationReply({ saved: true }, 201);
    } catch (error) {
        return ownerFailure(error);
    }
}
