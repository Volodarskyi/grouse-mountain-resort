import { z } from "zod";

export class EmailConfigurationError extends Error {}

export function getEmailConfig(
    env: Record<string, string | undefined> = process.env,
) {
    const result = z
        .object({
            SMTP_HOST: z.string().trim().min(1),
            SMTP_PORT: z.coerce
                .number()
                .refine((port) => port === 465 || port === 587),
            SMTP_USER: z.email(),
            SMTP_PASSWORD: z.string().min(1),
            MAIL_FROM_NAME: z
                .string()
                .trim()
                .min(1)
                .max(100)
                .regex(/^[^\r\n<>]+$/),
        })
        .safeParse(env);

    if (!result.success) {
        throw new EmailConfigurationError(
            "Email configuration is incomplete or invalid",
        );
    }

    return result.data;
}
