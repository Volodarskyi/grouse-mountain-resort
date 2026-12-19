import { requireSuperAdmin } from "@/features/auth/lib/session";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { idSchema } from "@/features/owner/lib/ownerValidation";
import { connectToMongoDB } from "@/lib/mongodb";
import { LocationType } from "../model/LocationType";
import type { LocationTypeRow } from "../model/locationTypeTypes";
import { locationTypeInputSchema } from "./locationTypeValidation";

function toRow(row: Record<string, unknown>): LocationTypeRow {
    return {
        id: String(row._id),
        name: String(row.name),
        description: String(row.description ?? ""),
        iconUrl: row.iconSvg
            ? `/api/owner/location-types/${row._id}/icon?v=${new Date(row.updatedAt as string).getTime()}`
            : "",
    };
}

export async function getLocationTypes(): Promise<LocationTypeRow[]> {
    await requireSuperAdmin();
    await connectToMongoDB();
    const rows = await LocationType.find().sort({ name: 1, _id: 1 }).lean();
    return rows.map(toRow);
}

export async function saveLocationType(
    input: unknown,
    id?: string,
): Promise<LocationTypeRow> {
    await requireSuperAdmin();
    const data = locationTypeInputSchema.parse(input);
    if (id !== undefined) idSchema.parse(id);
    await connectToMongoDB();
    if (id !== undefined) {
        const row = await LocationType.findByIdAndUpdate(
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
    const row = await LocationType.create(data);
    return toRow(row.toObject());
}

export async function deleteLocationType(id: string) {
    await requireSuperAdmin();
    idSchema.parse(id);
    await connectToMongoDB();
    const result = await LocationType.deleteOne({ _id: id });
    if (!result.deletedCount) throw new InvitationError("notFound", 404);
}

export async function getLocationTypeIcon(id: string): Promise<string> {
    await requireSuperAdmin();
    idSchema.parse(id);
    await connectToMongoDB();
    const row = await LocationType.findById(id).select("iconSvg").lean();
    if (!row?.iconSvg) throw new InvitationError("notFound", 404);
    return String(row.iconSvg);
}
