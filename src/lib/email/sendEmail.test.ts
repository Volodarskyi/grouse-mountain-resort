import { afterEach, describe, expect, it, vi } from "vitest";
import nodemailer from "nodemailer";
import { getEmailConfig } from "./emailConfig";
import { sendEmail } from "./sendEmail";

vi.mock("nodemailer", () => ({ default: { createTransport: vi.fn() } }));
afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
});

describe("SMTP email", () => {
    const config = {
        SMTP_HOST: "smtp.gmail.com",
        SMTP_PORT: "465",
        SMTP_USER: "sender@example.com",
        SMTP_PASSWORD: "test password",
        MAIL_FROM_NAME: "Grouse Mountain Resort",
    };

    it("validates server configuration without exposing credentials", () => {
        expect(getEmailConfig(config).SMTP_PORT).toBe(465);
        expect(() => getEmailConfig({ ...config, SMTP_PORT: "25" })).toThrow(
            "Email configuration",
        );
        expect(() =>
            getEmailConfig({
                ...config,
                MAIL_FROM_NAME: "Name\r\nBcc: someone",
            }),
        ).toThrow("Email configuration");
        expect(() => getEmailConfig({})).toThrow("Email configuration");
    });

    it("waits for SMTP acceptance and uses a fixed sender with plain text", async () => {
        for (const [key, value] of Object.entries(config))
            vi.stubEnv(key, value);
        const sendMail = vi
            .fn()
            .mockResolvedValue({
                accepted: ["recipient@example.com"],
                rejected: [],
                messageId: "test-id",
            });
        vi.mocked(nodemailer.createTransport).mockReturnValue({
            sendMail,
        } as never);
        await expect(
            sendEmail({
                to: "recipient@example.com",
                subject: "Test",
                text: "Bonjour\nПривет",
            }),
        ).resolves.toEqual({ messageId: "test-id" });
        expect(nodemailer.createTransport).toHaveBeenCalledWith(
            expect.objectContaining({
                secure: true,
                auth: { user: config.SMTP_USER, pass: "testpassword" },
                disableFileAccess: true,
            }),
        );
        expect(sendMail).toHaveBeenCalledWith({
            from: { name: config.MAIL_FROM_NAME, address: config.SMTP_USER },
            to: "recipient@example.com",
            subject: "Test",
            text: "Bonjour\nПривет",
        });
    });

    it("does not report success for a rejected recipient", async () => {
        for (const [key, value] of Object.entries(config))
            vi.stubEnv(key, value);
        vi.mocked(nodemailer.createTransport).mockReturnValue({
            sendMail: vi
                .fn()
                .mockResolvedValue({
                    accepted: [],
                    rejected: ["recipient@example.com"],
                }),
        } as never);
        await expect(
            sendEmail({
                to: "recipient@example.com",
                subject: "Test",
                text: "Hello",
            }),
        ).rejects.toThrow("Recipient rejected");
    });
});
