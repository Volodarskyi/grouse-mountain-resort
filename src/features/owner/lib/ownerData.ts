import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import type { z } from "zod";
import Organization from "@/features/organizations/model/Organization";
import Location from "@/features/locations/model/Location";
import { User } from "@/features/users/model/User";
import { Session } from "@/features/auth/model/Session";
import { requireSuperAdmin } from "@/features/auth/lib/session";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { hashInvitationToken } from "@/features/auth/lib/ownerInvitation";
import { INVITATION_LIFETIME_MS } from "@/features/auth/lib/invitationValidation";
import { sendEmail } from "@/lib/email/sendEmail";
import { getDictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { OwnerData, UserRow } from "../model/ownerTypes";
import { Department } from "@/features/departments/model/Department";
import { EmployeeGroup } from "@/features/groups/model/EmployeeGroup";
import { userJobTitle, userLocationIds } from "@/features/users/lib/userFields";
import { requireStructureOwner } from "./structureData";
import { saveOrganizationLogo } from "./organizationLogos";
import { organizationCreationSchema } from "./organizationCreation";
import {
    validateEmployeeScope,
    withDepartmentWrite,
} from "./employeeHierarchy";
import {
    idSchema,
    organizationInputSchema,
    managedUserInputSchema,
    managedUserUpdateSchema,
} from "./ownerValidation";

// DTOs use an explicit allowlist; credentials, invitation/session hashes never leave the server.
function userRow(user: Record<string, unknown>): UserRow {
    return {
        id: String(user._id),
        email: String(user.email),
        firstName: String(user.firstName),
        secondName: String(user.secondName),
        jobTitle: userJobTitle(user),
        accessLevel:
            user.accessLevel === "super_admin" ? "super_admin" : "employee",
        organizationId: user.organizationId ? String(user.organizationId) : "",
        locationIds: userLocationIds(user),
        groupIds: ((user.groupIds ?? []) as unknown[]).map(String),
        departmentId: user.departmentId ? String(user.departmentId) : "",
        managerId: user.managerId ? String(user.managerId) : "",
        status: String(user.status),
        isOwner: user.bootstrapOwnerKey === "owner",
    };
}

export async function getOwnerData(): Promise<OwnerData> {
    const actor = await requireSuperAdmin();
    const [organizations, locations, users] = await Promise.all([
        Organization.find().sort({ name: 1 }).lean(),
        Location.find({ status: "active" }).sort({ name: 1 }).lean(),
        User.find({ deletedAt: { $exists: false } })
            .select("+bootstrapOwnerKey")
            .sort({ createdAt: -1 })
            .lean(),
    ]);
    const canManageStructure = users.some(
        (user) =>
            String(user._id) === actor.id && user.bootstrapOwnerKey === "owner",
    );
    const [departments, groups] = canManageStructure
        ? await Promise.all([
              Department.find().sort({ name: 1 }).lean(),
              EmployeeGroup.find().sort({ name: 1 }).lean(),
          ])
        : [[], []];
    const option = (row: Record<string, unknown>) => ({
        id: String(row._id),
        organizationId: String(row.organizationId),
        name: String(row.name),
    });
    return {
        canManageStructure,
        departments: departments.map(option),
        groups: groups.map(option),
        organizations: organizations.map((row) => ({
            id: String(row._id),
            name: row.name,
            slug: row.slug,
            logoUrl: row.logoUrl ?? "",
            defaultLocationSlug: row.defaultLocationSlug ?? "",
            status: row.status,
        })),
        locations: locations.map((row) => ({
            id: String(row._id),
            organizationId: String(row.organizationId),
            name: row.name,
            slug: row.slug,
        })),
        users: users.map(userRow),
    };
}

export async function updateOrganizationDetails(
    id: string,
    input: { name: string; logo: File | null },
) {
    await requireSuperAdmin();
    idSchema.parse(id);
    const { name } = organizationCreationSchema.parse({ name: input.name });
    const existing = await Organization.findById(id).lean();
    if (!existing) throw new InvitationError("notFound", 404);
    const changes: { name: string; logoUrl?: string } = { name };
    if (input.logo)
        changes.logoUrl = await saveOrganizationLogo(input.logo, existing.slug);
    await Organization.updateOne({ _id: id }, { $set: changes });
}

export async function saveOrganization(
    input: z.infer<typeof organizationInputSchema>,
    id?: string,
) {
    await requireSuperAdmin();
    const data = organizationInputSchema.parse(input);
    if (!id) {
        await Organization.create(data);
        return;
    }
    idSchema.parse(id);
    const existing = await Organization.findById(id).lean();
    if (!existing) throw new InvitationError("notFound", 404);
    // Stable workspace URLs and image paths must not change for established organizations.
    if (existing.slug !== data.slug)
        throw new InvitationError("slugLocked", 409);
    await Organization.updateOne({ _id: id }, { $set: data });
}

export async function deactivateOrganization(id: string) {
    await requireSuperAdmin();
    idSchema.parse(id);
    const result = await Organization.updateOne(
        { _id: id },
        { $set: { status: "inactive" } },
    );
    if (!result.matchedCount) throw new InvitationError("notFound", 404);
}

export async function deleteOrganization(id: string) {
    await requireSuperAdmin();
    idSchema.parse(id);
    // Check every domain collection, including operational history, before deleting the parent.
    const db = mongoose.connection.db;
    if (!db) throw new InvitationError("unavailable", 503);
    const collections = await db
        .listCollections({}, { nameOnly: true })
        .toArray();
    for (const collection of collections) {
        if (collection.name === Organization.collection.name) continue;
        const linked = await db
            .collection(collection.name)
            .findOne(
                { organizationId: new mongoose.Types.ObjectId(id) },
                { projection: { _id: 1 } },
            );
        if (linked) throw new InvitationError("organizationInUse", 409);
    }
    const result = await Organization.deleteOne({ _id: id });
    if (!result.deletedCount) throw new InvitationError("notFound", 404);
}

async function validateUserScope(
    input: z.infer<typeof managedUserInputSchema>,
) {
    if (input.accessLevel === "super_admin") return;
    const organization = await Organization.exists({
        _id: input.organizationId,
        status: "active",
    });
    if (!organization) throw new InvitationError("scope", 400);
    const count = await Location.countDocuments({
        _id: { $in: input.locationIds },
        organizationId: input.organizationId,
        status: "active",
    });
    if (count !== input.locationIds.length)
        throw new InvitationError("scope", 400);
}

export async function createManagedUser(
    input: z.infer<typeof managedUserInputSchema>,
) {
    await requireSuperAdmin();
    const data = managedUserInputSchema.parse(input);
    if (data.accessLevel === "employee") {
        await requireStructureOwner();
        if (!data.departmentId) throw new InvitationError("scope", 400);
    }
    await validateUserScope(data);
    await User.init();
    return withDepartmentWrite([data.departmentId], async (session) => {
        const scope = await validateEmployeeScope(data, undefined, session);
        const [user] = await User.create(
            [
                {
                    ...data,
                    ...scope,
                    organizationId: scope.organizationId || undefined,
                    departmentId: scope.departmentId || undefined,
                    managerId: scope.managerId || undefined,
                    status: "pending",
                    invitationHash: hashInvitationToken(
                        randomBytes(32).toString("hex"),
                    ),
                },
            ],
            session ? { session } : {},
        );
        return String(user._id);
    });
}

export async function updateManagedUser(
    id: string,
    input: z.infer<typeof managedUserUpdateSchema>,
) {
    const actor = await requireSuperAdmin();
    idSchema.parse(id);
    const { profile, status } = managedUserUpdateSchema.parse(input);
    const user = await User.findOne({ _id: id, deletedAt: { $exists: false } })
        .select("+bootstrapOwnerKey")
        .lean();
    if (!user) throw new InvitationError("notFound", 404);
    if (
        user.bootstrapOwnerKey === "owner" &&
        (profile.accessLevel !== "super_admin" || status !== "active")
    )
        throw new InvitationError("ownerProtected", 409);
    if (
        actor.id === id &&
        (profile.accessLevel !== "super_admin" || status !== "active")
    )
        throw new InvitationError("selfProtected", 409);
    if (user.status === "pending" && status !== "pending")
        throw new InvitationError("pendingActivation", 409);
    if (user.status !== "pending" && status === "pending")
        throw new InvitationError("pendingActivation", 409);
    if (profile.departmentId || user.departmentId)
        await requireStructureOwner();
    await validateUserScope(profile);
    return withDepartmentWrite(
        [
            profile.departmentId,
            user.departmentId ? String(user.departmentId) : "",
        ],
        async (session) => {
            const scope = await validateEmployeeScope(profile, id, session);
            const children = await User.exists({
                managerId: id,
                deletedAt: { $exists: false },
            }).session(session ?? null);
            if (
                children &&
                (String(user.departmentId ?? "") !== profile.departmentId ||
                    String(user.organizationId ?? "") !==
                        profile.organizationId ||
                    profile.accessLevel !== "employee" ||
                    status === "fired")
            )
                throw new InvitationError("hasSubordinates", 409);
            const update: Record<string, unknown> = {
                $set: {
                    ...profile,
                    ...scope,
                    organizationId: scope.organizationId || null,
                    departmentId: scope.departmentId || null,
                    managerId: scope.managerId || null,
                    status,
                },
                $inc: { authVersion: actor.id === id ? 0 : 1 },
            };
            // Changing a pending recipient invalidates the invitation sent to the old mailbox.
            if (user.status === "pending" && user.email !== profile.email) {
                (update.$set as Record<string, unknown>).invitationHash =
                    hashInvitationToken(randomBytes(32).toString("hex"));
                update.$unset = {
                    invitationExpiresAt: "",
                    invitationSentAt: "",
                };
            }
            const result = await User.updateOne(
                {
                    _id: id,
                    status: user.status,
                    updatedAt: user.updatedAt,
                    deletedAt: { $exists: false },
                },
                update,
                { runValidators: true, ...(session ? { session } : {}) },
            );
            if (!result.matchedCount)
                throw new InvitationError("conflict", 409);
            if (actor.id !== id) await Session.deleteMany({ userId: id });
        },
    );
}

export async function deleteManagedUser(id: string) {
    const actor = await requireSuperAdmin();
    idSchema.parse(id);
    if (actor.id === id) throw new InvitationError("selfProtected", 409);
    const user = await User.findOne({ _id: id, deletedAt: { $exists: false } })
        .select("+bootstrapOwnerKey")
        .lean();
    if (!user) throw new InvitationError("notFound", 404);
    if (user.bootstrapOwnerKey === "owner")
        throw new InvitationError("ownerProtected", 409);
    if (user.departmentId) await requireStructureOwner();
    return withDepartmentWrite(
        [user.departmentId ? String(user.departmentId) : ""],
        async (session) => {
            if (
                await User.exists({
                    managerId: id,
                    deletedAt: { $exists: false },
                }).session(session ?? null)
            )
                throw new InvitationError("hasSubordinates", 409);
            // Preserve references in orders/recipes/shifts while immediately revoking access.
            const deleted = await User.updateOne(
                {
                    _id: id,
                    updatedAt: user.updatedAt,
                    deletedAt: { $exists: false },
                },
                {
                    $set: { status: "fired", deletedAt: new Date() },
                    $inc: { authVersion: 1 },
                    $unset: {
                        invitationHash: "",
                        invitationExpiresAt: "",
                        invitationSentAt: "",
                    },
                },
                session ? { session } : {},
            );
            if (!deleted.matchedCount)
                throw new InvitationError("conflict", 409);
            await Session.deleteMany({ userId: id });
        },
    );
}

export async function sendManagedInvitation(
    id: string,
    origin: string,
    locale: Locale,
) {
    await requireSuperAdmin();
    idSchema.parse(id);
    const token = randomBytes(32).toString("hex");
    const now = new Date();
    const user = await User.findOneAndUpdate(
        {
            _id: id,
            status: "pending",
            deletedAt: { $exists: false },
            $or: [
                {
                    invitationSentAt: {
                        $lte: new Date(now.getTime() - 60_000),
                    },
                },
                { invitationSentAt: { $exists: false } },
            ],
        },
        {
            $set: {
                invitationHash: hashInvitationToken(token),
                invitationSentAt: now,
                invitationExpiresAt: new Date(
                    now.getTime() + INVITATION_LIFETIME_MS,
                ),
            },
        },
        { returnDocument: "after" },
    );
    if (!user) throw new InvitationError("invitationUnavailable", 409);
    const labels = getDictionary(locale).ownerSetup;
    try {
        await sendEmail({
            to: user.email,
            subject: labels.emailSubject,
            text: `${labels.emailGreeting} ${user.firstName} ${user.secondName},\n\n${labels.emailBody}\n\n${origin}/accept-invitation?lang=${locale}#${token}\n\n${labels.emailExpiry}`,
        });
    } catch {
        throw new InvitationError("sendFailed", 502);
    }
}
