import mongoose, { type ClientSession } from "mongoose";
import { Department } from "@/features/departments/model/Department";
import { EmployeeGroup } from "@/features/groups/model/EmployeeGroup";
import Location from "@/features/locations/model/Location";
import { User } from "@/features/users/model/User";
import { InvitationError } from "@/features/auth/lib/invitationHttp";

export type EmployeeScope = {
    organizationId: string;
    departmentId: string;
    managerId: string;
    groupIds: string[];
    locationIds: string[];
};

// Every structural employee write locks its department in the same transaction.
// Concurrent reparenting cannot both validate an old tree and introduce a cycle.
export async function withDepartmentWrite<T>(
    departmentIds: string[],
    write: (session?: ClientSession) => Promise<T>,
): Promise<T> {
    const ids = [...new Set(departmentIds.filter(Boolean))].sort();
    if (!ids.length) return write();
    return mongoose.connection.transaction(async (session) => {
        for (const id of ids) {
            const result = await Department.updateOne(
                { _id: id },
                { $inc: { hierarchyVersion: 1 } },
                { session },
            );
            if (!result.matchedCount) throw new InvitationError("scope", 400);
        }
        return write(session);
    });
}

export async function validateEmployeeScope(
    input: EmployeeScope,
    userId?: string,
    session?: ClientSession,
) {
    if (!input.departmentId) {
        if (input.managerId || input.groupIds.length)
            throw new InvitationError("scope", 400);
        return input;
    }
    const options = session ? { session } : {};
    const department = await Department.findOne(
        { _id: input.departmentId, organizationId: input.organizationId },
        null,
        options,
    ).lean();
    if (!department) throw new InvitationError("scope", 400);
    for (const [Model, ids] of [
        [EmployeeGroup, input.groupIds],
        [Location, input.locationIds],
    ] as const) {
        if (
            ids.length &&
            (await Model.countDocuments(
                {
                    _id: { $in: ids },
                    organizationId: department.organizationId,
                    ...(Model === Location ? { status: "active" } : {}),
                },
                options,
            )) !== ids.length
        )
            throw new InvitationError("scope", 400);
    }
    const seen = new Set<string>(userId ? [userId] : []);
    let managerId = input.managerId;
    while (managerId) {
        if (seen.has(managerId))
            throw new InvitationError("hierarchyCycle", 409);
        seen.add(managerId);
        const manager = await User.findOne(
            {
                _id: managerId,
                organizationId: department.organizationId,
                departmentId: department._id,
                accessLevel: "employee",
                deletedAt: { $exists: false },
                status: { $ne: "fired" },
            },
            null,
            options,
        ).lean();
        if (!manager) throw new InvitationError("scope", 400);
        managerId = manager.managerId ? String(manager.managerId) : "";
    }
    // The validated department is the trusted organization source.
    return { ...input, organizationId: String(department.organizationId) };
}
