import { requireSuperAdmin } from "@/features/auth/lib/session";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { idSchema } from "@/features/owner/lib/ownerValidation";
import { connectToMongoDB } from "@/lib/mongodb";
import { Role } from "../model/Role";
import type { RoleRow } from "../model/roleTypes";
import { roleInputSchema } from "./roleValidation";

function toRow(row: Record<string, unknown>): RoleRow {
    return {
        id: String(row._id),
        title: String(row.title),
        description: String(row.description ?? ""),
    };
}

export async function getRoles(): Promise<RoleRow[]> {
    await requireSuperAdmin();
    await connectToMongoDB();
    const rows = await Role.find().sort({ title: 1, _id: 1 }).lean();
    return rows.map(toRow);
}

export async function saveRole(
    input: unknown,
    id?: string,
): Promise<RoleRow> {
    await requireSuperAdmin();
    const data = roleInputSchema.parse(input);
    if (id !== undefined) idSchema.parse(id);
    await connectToMongoDB();
    if (id !== undefined) {
        const row = await Role.findByIdAndUpdate(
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
    const row = await Role.create(data);
    return toRow(row.toObject());
}

export async function deleteRole(id: string) {
    await requireSuperAdmin();
    idSchema.parse(id);
    await connectToMongoDB();
    const result = await Role.deleteOne({ _id: id });
    if (!result.deletedCount) throw new InvitationError("notFound", 404);
}
