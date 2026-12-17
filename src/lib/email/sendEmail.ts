import nodemailer from "nodemailer";

import { getEmailConfig } from "./emailConfig";

export async function sendEmail(message: {
    to: string;
    subject: string;
    text: string;
}) {
    const config = getEmailConfig();
    const transport = nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_PORT === 465,
        requireTLS: true,
        auth: {
            user: config.SMTP_USER,
            pass: config.SMTP_PASSWORD.replace(/\s/g, ""),
        },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 20_000,
        pool: false,
        disableFileAccess: true,
        disableUrlAccess: true,
    });

    const result = await transport.sendMail({
        from: { name: config.MAIL_FROM_NAME, address: config.SMTP_USER },
        to: message.to,
        subject: message.subject,
        text: message.text,
    });

    if (!result.accepted.length || result.rejected.length) {
        throw new Error("Recipient rejected by SMTP");
    }

    return { messageId: result.messageId as string };
}
