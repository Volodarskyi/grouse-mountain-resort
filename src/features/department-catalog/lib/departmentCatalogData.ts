import { requireSuperAdmin } from "@/features/auth/lib/session";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { connectToMongoDB } from "@/lib/mongodb";
import { DepartmentCatalog } from "../model/DepartmentCatalog";
import type { DepartmentCatalogRow } from "../model/departmentCatalogTypes";
import {
    departmentCatalogIdSchema,
    departmentCatalogInputSchema,
} from "./departmentCatalogValidation";

function toRow(row: Record<string, unknown>): DepartmentCatalogRow {
    return {
        id: String(row._id),
        parentId: String(row.parentId ?? ""),
        name: String(row.name),
        description: String(row.description ?? ""),
    };
}

export async function getDepartmentCatalog(): Promise<DepartmentCatalogRow[]> {
    await requireSuperAdmin();
    await connectToMongoDB();
    return (
        await DepartmentCatalog.find().sort({ name: 1, _id: 1 }).lean()
    ).map(toRow);
}

export async function saveDepartmentCatalog(
    input: unknown,
    id?: string,
): Promise<DepartmentCatalogRow> {
    await requireSuperAdmin();
    const data = departmentCatalogInputSchema.parse(input);
    if (id !== undefined && departmentCatalogIdSchema.parse(id) !== data.id)
        throw new InvitationError("invalid", 400);
    await connectToMongoDB();
    const visited = new Set([data.id]);
    let parentId = data.parentId;
    while (parentId) {
        if (visited.has(parentId))
            throw new InvitationError("departmentCatalogCycle", 400);
        visited.add(parentId);
        const parent = await DepartmentCatalog.findById(parentId).lean();
        if (!parent) throw new InvitationError("departmentCatalogParent", 400);
        parentId = String(parent.parentId ?? "");
    }
    const { id: recordId, ...fields } = data;
    if (id !== undefined) {
        const row = await DepartmentCatalog.findByIdAndUpdate(
            id,
            { $set: fields },
            { new: true, runValidators: true },
        ).lean();
        if (!row) throw new InvitationError("notFound", 404);
        return toRow(row);
    }
    const row = await DepartmentCatalog.create({ _id: recordId, ...fields });
    return toRow(row.toObject());
}

export async function deleteDepartmentCatalog(id: string) {
    await requireSuperAdmin();
    departmentCatalogIdSchema.parse(id);
    await connectToMongoDB();
    if (await DepartmentCatalog.exists({ parentId: id }))
        throw new InvitationError("departmentCatalogInUse", 409);
    const result = await DepartmentCatalog.deleteOne({ _id: id });
    if (!result.deletedCount) throw new InvitationError("notFound", 404);
}
