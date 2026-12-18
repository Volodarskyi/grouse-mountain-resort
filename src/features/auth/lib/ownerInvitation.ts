import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { User } from "@/features/users/model/User";
import { connectToMongoDB } from "@/lib/mongodb";
import { sendEmail } from "@/lib/email/sendEmail";
import { getDictionary } from "@/i18n/getDictionary";
import { InvitationError } from "./invitationHttp";
import { userJobTitle } from "@/features/users/lib/userFields";
import {
    INVITATION_LIFETIME_MS,
    type OwnerInvitationInput,
} from "./invitationValidation";

export function hashInvitationToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

function duplicate(error: unknown) {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
    );
}

export async function inviteOwner(input: OwnerInvitationInput, origin: string) {
    await connectToMongoDB();
    // Wait for the unique indexes before any concurrent bootstrap requests.
    await User.init();
    const now = new Date();
    const token = randomBytes(32).toString("hex");
    const invitationHash = hashInvitationToken(token);
    let user;
    try {
        user = await User.findOneAndUpdate(
            {
                bootstrapOwnerKey: "owner",
                email: input.email,
                status: "pending",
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
                    firstName: input.firstName,
                    secondName: input.secondName,
                    email: input.email,
                    // Never copy authority fields from the request.
                    jobTitle: "owner",
                    accessLevel: "super_admin",
                    bootstrapOwnerKey: "owner",
                    status: "pending",
                    invitationHash,
                    invitationExpiresAt: new Date(
                        now.getTime() + INVITATION_LIFETIME_MS,
                    ),
                    invitationSentAt: now,
                },
            },
            { upsert: true, returnDocument: "after", runValidators: true },
        );
    } catch (error) {
        if (!duplicate(error)) throw error;
        const owner = await User.findOne({ bootstrapOwnerKey: "owner" }).lean();
        if (owner?.status === "pending" && owner.email === input.email)
            throw new InvitationError("rateLimit", 429);
        throw new InvitationError("ownerExists", 409);
    }
    const labels = getDictionary(input.locale).ownerSetup;
    const link = `${origin}/accept-invitation?lang=${input.locale}#${token}`;
    try {
        await sendEmail({
            to: user.email,
            subject: labels.emailSubject,
            text: `${labels.emailGreeting} ${user.firstName} ${user.secondName},\n\n${labels.emailBody}\n\n${link}\n\n${labels.emailExpiry}`,
        });
    } catch {
        // SMTP acceptance may be ambiguous. Keep this token valid; retry after cooldown.
        throw new InvitationError("sendFailed", 502);
    }
}

function pendingInvitation(token: string, now = new Date()) {
    return {
        status: "pending",
        invitationHash: hashInvitationToken(token),
        invitationExpiresAt: { $gt: now },
    };
}

export async function previewOwnerInvitation(token: string) {
    await connectToMongoDB();
    const user = await User.findOne(pendingInvitation(token))
        .select("email firstName secondName jobTitle role accessLevel")
        .lean();
    if (!user) throw new InvitationError("expired", 410);
    return {
        email: user.email as string,
        firstName: user.firstName as string,
        secondName: user.secondName as string,
        jobTitle: userJobTitle(user),
        accessLevel: user.accessLevel as string,
    };
}

export async function acceptOwnerInvitation(token: string, password: string) {
    // Invalid tokens never trigger expensive password hashing.
    await previewOwnerInvitation(token);
    const hash = await bcrypt.hash(password, 12);
    // The token, expiry and pending state are checked again atomically after hashing.
    const user = await User.findOneAndUpdate(
        pendingInvitation(token),
        {
            $set: { password: hash, status: "active" },
            $unset: {
                invitationHash: "",
                invitationExpiresAt: "",
                invitationSentAt: "",
            },
        },
        { returnDocument: "after", runValidators: true },
    );
    if (!user) throw new InvitationError("expired", 410);
    return user._id.toString() as string;
}
