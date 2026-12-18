import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { z } from "zod";

import { connectToMongoDB } from "../../../lib/mongodb";
import { User, userStatuses } from "../model/User";
import { userLocationIds } from "./userFields";
import { requireStructureOwner } from "@/features/owner/lib/structureData";
import {
    validateEmployeeScope,
    withDepartmentWrite,
} from "@/features/owner/lib/employeeHierarchy";

const objectIdSchema = z
    .string()
    .refine((value) => mongoose.Types.ObjectId.isValid(value), {
        message: "Invalid ObjectId",
    });

export const createUserInputSchema = z
    .object({
        firstName: z.string().trim().min(1),
        secondName: z.string().trim().min(1),
        phone: z.string().trim().default(""),
        email: z.email().transform((value) => value.toLowerCase()),
        password: z.string().min(8),
        jobTitle: z.string().trim().min(1).optional(),
        organizationId: objectIdSchema.optional(),
        locationIds: z
            .array(objectIdSchema)
            .refine((ids) => new Set(ids).size === ids.length)
            .default([]),
        groupIds: z
            .array(objectIdSchema)
            .refine((ids) => new Set(ids).size === ids.length)
            .default([]),
        managerId: objectIdSchema.optional(),
        departmentId: objectIdSchema.optional(),
        skills: z
            .array(
                z.object({
                    name: z.string().trim().min(1),
                    rank: z.number().int().min(0).max(10),
                }),
            )
            .default([]),
        status: z.enum(userStatuses).default("new"),
    })
    .strict();

export type CreateUserInput = z.input<typeof createUserInputSchema>;

export async function createUser(input: CreateUserInput) {
    const parsedInput = createUserInputSchema.parse(input);
    const password = await bcrypt.hash(parsedInput.password, 12);

    await connectToMongoDB();
    if (
        parsedInput.departmentId ||
        parsedInput.managerId ||
        parsedInput.groupIds.length
    )
        await requireStructureOwner();
    const user = await withDepartmentWrite(
        [parsedInput.departmentId ?? ""],
        async (session) => {
            await validateEmployeeScope(
                {
                    organizationId: parsedInput.organizationId ?? "",
                    departmentId: parsedInput.departmentId ?? "",
                    managerId: parsedInput.managerId ?? "",
                    groupIds: parsedInput.groupIds,
                    locationIds: parsedInput.locationIds,
                },
                undefined,
                session,
            );
            const [created] = await User.create(
                [
                    {
                        ...parsedInput,
                        password,
                    },
                ],
                session ? { session } : {},
            );
            return created;
        },
    );

    return {
        id: user._id.toString(),
        firstName: user.firstName,
        secondName: user.secondName,
        phone: user.phone,
        email: user.email,
        jobTitle: user.jobTitle,
        organizationId: user.organizationId?.toString(),
        locationIds: userLocationIds(user.toObject()),
        groupIds: (user.groupIds ?? []).map(String),
        managerId: user.managerId?.toString(),
        departmentId: user.departmentId?.toString(),
        skills: user.skills,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
}
