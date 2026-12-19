import { requireSuperAdmin } from "@/features/auth/lib/session";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import Organization from "@/features/organizations/model/Organization";
import { idSchema } from "@/features/owner/lib/ownerValidation";
import { connectToMongoDB } from "@/lib/mongodb";
import { OrganizationType } from "../model/OrganizationType";
import type { OrganizationTypeRow } from "../model/organizationTypeTypes";
import { organizationTypeInputSchema } from "./organizationTypeValidation";

function toRow(row: Record<string, unknown>): OrganizationTypeRow {
    return {
        id: String(row._id),
        name: String(row.name),
        description: String(row.description ?? ""),
    };
}

export async function getOrganizationTypes(): Promise<OrganizationTypeRow[]> {
    await requireSuperAdmin();
    await connectToMongoDB();
    const rows = await OrganizationType.find().sort({ name: 1, _id: 1 }).lean();
    return rows.map(toRow);
}

export async function saveOrganizationType(
    input: unknown,
    id?: string,
): Promise<OrganizationTypeRow> {
    await requireSuperAdmin();
    const data = organizationTypeInputSchema.parse(input);
    if (id !== undefined) idSchema.parse(id);
    await connectToMongoDB();
    if (id !== undefined) {
        const row = await OrganizationType.findByIdAndUpdate(
            id,
            { $set: data },
            {
                new: true,
                runValidators: true,
            },
        ).lean();
        if (!row) throw new InvitationError("notFound", 404);
        return toRow(row);
    }
    const row = await OrganizationType.create(data);
    return toRow(row.toObject());
}

export async function deleteOrganizationType(id: string) {
    await requireSuperAdmin();
    idSchema.parse(id);
    await connectToMongoDB();
    if (await Organization.exists({ organizationTypeId: id }))
        throw new InvitationError("organizationTypeInUse", 409);
    const result = await OrganizationType.deleteOne({ _id: id });
    if (!result.deletedCount) throw new InvitationError("notFound", 404);
}
