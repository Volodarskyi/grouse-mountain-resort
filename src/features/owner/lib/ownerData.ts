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
        role: String(user.role ?? ""),
        accessLevel:
            user.accessLevel === "super_admin" ? "super_admin" : "employee",
        organizationId: user.organizationId ? String(user.organizationId) : "",
        locations: ((user.locations ?? []) as unknown[]).map(String),
        status: String(user.status),
        isOwner: user.bootstrapOwnerKey === "owner",
    };
}

export async function getOwnerData(): Promise<OwnerData> {
    await requireSuperAdmin();
    const [organizations, locations, users] = await Promise.all([
        Organization.find().sort({ name: 1 }).lean(),
        Location.find({ status: "active" }).sort({ name: 1 }).lean(),
        User.find({ deletedAt: { $exists: false } })
            .select("+bootstrapOwnerKey")
            .sort({ createdAt: -1 })
            .lean(),
    ]);
    return {
        organizations: organizations.map((row) => ({
            id: String(row._id),
            name: row.name,
            slug: row.slug,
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
        _id: { $in: input.locations },
        organizationId: input.organizationId,
        status: "active",
    });
    if (count !== input.locations.length)
        throw new InvitationError("scope", 400);
}

export async function createManagedUser(
    input: z.infer<typeof managedUserInputSchema>,
) {
    await requireSuperAdmin();
    const data = managedUserInputSchema.parse(input);
    await validateUserScope(data);
    await User.init();
    const user = await User.create({
        ...data,
        organizationId: data.organizationId || undefined,
        status: "pending",
        // A placeholder hash marks this as an invited account; SMTP delivery rotates it.
        invitationHash: hashInvitationToken(randomBytes(32).toString("hex")),
    });
    return String(user._id);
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
    await validateUserScope(profile);
    const update: Record<string, unknown> = {
        $set: {
            ...profile,
            organizationId: profile.organizationId || null,
            status,
        },
        $inc: { authVersion: actor.id === id ? 0 : 1 },
    };
    // Changing a pending recipient invalidates the invitation sent to the old mailbox.
    if (user.status === "pending" && user.email !== profile.email) {
        (update.$set as Record<string, unknown>).invitationHash =
            hashInvitationToken(randomBytes(32).toString("hex"));
        update.$unset = { invitationExpiresAt: "", invitationSentAt: "" };
    }
    const result = await User.updateOne(
        {
            _id: id,
            status: user.status,
            updatedAt: user.updatedAt,
            deletedAt: { $exists: false },
        },
        update,
        { runValidators: true },
    );
    if (!result.matchedCount) throw new InvitationError("conflict", 409);
    if (actor.id !== id) await Session.deleteMany({ userId: id });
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
    // Preserve references in orders/recipes/shifts while immediately revoking access.
    await User.updateOne(
        { _id: id },
        {
            $set: { status: "fired", deletedAt: new Date() },
            $inc: { authVersion: 1 },
            $unset: {
                invitationHash: "",
                invitationExpiresAt: "",
                invitationSentAt: "",
            },
        },
    );
    await Session.deleteMany({ userId: id });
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
