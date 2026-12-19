import { requireSuperAdmin } from "@/features/auth/lib/session";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { idSchema } from "@/features/owner/lib/ownerValidation";
import { connectToMongoDB } from "@/lib/mongodb";
import { JobTitle } from "../model/JobTitle";
import type { JobTitleRow } from "../model/jobTitleTypes";
import { jobTitleInputSchema } from "./jobTitleValidation";

function toRow(row: Record<string, unknown>): JobTitleRow {
    return {
        id: String(row._id),
        jobTitle: String(row.jobTitle),
        description: String(row.description ?? ""),
    };
}

export async function getJobTitles(): Promise<JobTitleRow[]> {
    await requireSuperAdmin();
    await connectToMongoDB();
    const rows = await JobTitle.find().sort({ jobTitle: 1, _id: 1 }).lean();
    return rows.map(toRow);
}

export async function saveJobTitle(
    input: unknown,
    id?: string,
): Promise<JobTitleRow> {
    await requireSuperAdmin();
    const data = jobTitleInputSchema.parse(input);
    if (id !== undefined) idSchema.parse(id);
    await connectToMongoDB();
    if (id !== undefined) {
        const row = await JobTitle.findByIdAndUpdate(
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
    const row = await JobTitle.create(data);
    return toRow(row.toObject());
}

export async function deleteJobTitle(id: string) {
    await requireSuperAdmin();
    idSchema.parse(id);
    await connectToMongoDB();
    const result = await JobTitle.deleteOne({ _id: id });
    if (!result.deletedCount) throw new InvitationError("notFound", 404);
}
