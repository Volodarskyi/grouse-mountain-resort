import type { z } from "zod";
import Organization from "@/features/organizations/model/Organization";
import Location from "@/features/locations/model/Location";
import { Department } from "@/features/departments/model/Department";
import { EmployeeGroup } from "@/features/groups/model/EmployeeGroup";
import { User } from "@/features/users/model/User";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import {
    organizationSlugSchema,
    structureInputSchema,
} from "./structureValidation";

export async function requireStructureOwner() {
    const actor = await requireSuperAdmin();
    if (
        !(await User.exists({
            _id: actor.id,
            bootstrapOwnerKey: "owner",
            status: "active",
            deletedAt: { $exists: false },
        }))
    )
        throw new InvitationError("forbidden", 403);
    return actor;
}

export async function createStructureItem(
    organizationSlug: string,
    input: z.infer<typeof structureInputSchema>,
) {
    await requireStructureOwner();
    organizationSlugSchema.parse(organizationSlug);
    const data = structureInputSchema.parse(input);
    const organization = await Organization.findOne({
        slug: organizationSlug,
        status: "active",
    }).lean();
    if (!organization) throw new InvitationError("notFound", 404);
    const organizationId = organization._id;
    if (data.kind === "department") {
        await Department.create({ organizationId, name: data.name });
    } else if (data.kind === "group") {
        await EmployeeGroup.create({ organizationId, name: data.name });
    } else {
        // Preserve the existing location model and workspace URL contract.
        const { kind: _kind, ...location } = data;
        await Location.init();
        if (await Location.exists({ organizationId, slug: location.slug }))
            throw new InvitationError("duplicate", 409);
        await Location.create({
            ...location,
            organizationId,
            status: "active",
        });
    }
}
