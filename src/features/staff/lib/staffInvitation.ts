import { randomBytes } from "node:crypto";
import { User } from "@/features/users/model/User";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { hashInvitationToken } from "@/features/auth/lib/ownerInvitation";
import { INVITATION_LIFETIME_MS } from "@/features/auth/lib/invitationValidation";
import { sendEmail } from "@/lib/email/sendEmail";
import { getDictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import { staffContext } from "./staffData";
import { canGrant, managesEmployee } from "./staffAccess";

export async function sendStaffInvitation(
    slug: string,
    id: string,
    origin: string,
    locale: Locale,
) {
    const { actor, organizationId, departments } = await staffContext(slug);
    const target = await User.findOne({
        _id: id,
        organizationId,
        accessLevel: { $ne: "super_admin" },
        deletedAt: { $exists: false },
    }).lean();
    if (!target) throw new InvitationError("notFound", 404);
    if (
        !managesEmployee(actor, departments, {
            departmentId: String(target.departmentId ?? ""),
            groupIds: (target.groupIds ?? []).map(String),
        }) ||
        !canGrant(
            actor,
            departments,
            target.staffAdminRole || "",
            String(target.staffAdminScopeId ?? ""),
        )
    )
        throw new InvitationError("forbidden", 403);
    const token = randomBytes(32).toString("hex");
    const now = new Date();
    const user = await User.findOneAndUpdate(
        {
            _id: id,
            organizationId,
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
