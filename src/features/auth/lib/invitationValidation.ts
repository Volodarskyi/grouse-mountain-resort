import { z } from "zod";

const name = z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[^\r\n\x00-\x1f]+$/);

export const ownerInvitationSchema = z
    .object({
        email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
        firstName: name,
        secondName: name,
        jobTitle: z.literal("owner"),
        accessLevel: z.literal("super_admin"),
        locale: z.enum(["en", "fr"]).default("en"),
    })
    .strict();

export const invitationTokenSchema = z.string().regex(/^[a-f0-9]{64}$/);
export const invitationPreviewSchema = z
    .object({ token: invitationTokenSchema })
    .strict();
// bcrypt only considers the first 72 bytes. Reject longer UTF-8 passwords.
export const invitationAcceptSchema = z
    .object({
        token: invitationTokenSchema,
        password: z
            .string()
            .min(12)
            .max(72)
            .refine((value) => new TextEncoder().encode(value).length <= 72),
        confirmation: z.string(),
    })
    .strict()
    .refine((value) => value.password === value.confirmation);

export type OwnerInvitationInput = z.infer<typeof ownerInvitationSchema>;
export const INVITATION_LIFETIME_MS = 48 * 60 * 60 * 1000;
