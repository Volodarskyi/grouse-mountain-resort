import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationReply,
    readInvitationJson,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";
import {
    getDepartmentCatalog,
    saveDepartmentCatalog,
} from "@/features/department-catalog/lib/departmentCatalogData";

export async function GET() {
    try {
        return invitationReply(await getDepartmentCatalog());
    } catch (error) {
        return ownerFailure(error);
    }
}

export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return invitationReply(
            await saveDepartmentCatalog(await readInvitationJson(request)),
            201,
        );
    } catch (error) {
        return ownerFailure(error);
    }
}
