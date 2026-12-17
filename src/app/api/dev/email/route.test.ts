import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { sendEmail } from "@/lib/email/sendEmail";
import { EmailConfigurationError } from "@/lib/email/emailConfig";

vi.mock("@/lib/email/sendEmail", () => ({ sendEmail: vi.fn() }));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: vi.fn() }));
beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("EMAIL_TEST_ENABLED", "true");
    vi.stubEnv("EMAIL_TEST_RECIPIENTS", "recipient@example.com");
    vi.stubEnv("EMAIL_TEST_KEY", "a".repeat(32));
    vi.useFakeTimers();
    vi.setSystemTime(Date.now() + 60_000);
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.clearAllMocks();
    vi.useRealTimers();
});

function request(
    body: unknown = { to: "recipient@example.com", text: "Hello" },
    headers: Record<string, string> = {},
) {
    return new Request("https://app.example.com/api/dev/email", {
        method: "POST",
        headers: {
            origin: "https://app.example.com",
            "content-type": "application/json",
            "x-email-test-key": "a".repeat(32),
            ...headers,
        },
        body: JSON.stringify(body),
    });
}

describe("POST /api/dev/email", () => {
    it("accepts the browser host when Next normalizes the internal URL", async () => {
        vi.stubEnv("NODE_ENV", "development");
        const response = await POST(
            request(
                { to: "invalid", text: "" },
                {
                    host: "127.0.0.1:3100",
                    origin: "http://127.0.0.1:3100",
                },
            ),
        );
        expect(response.status).toBe(400);
    });
    it("does not send when disabled, unauthorized or cross-origin", async () => {
        vi.stubEnv("EMAIL_TEST_ENABLED", "false");
        expect((await POST(request())).status).toBe(404);
        vi.stubEnv("EMAIL_TEST_ENABLED", "true");
        expect(
            (await POST(request(undefined, { "x-email-test-key": "wrong" })))
                .status,
        ).toBe(403);
        expect(
            (
                await POST(
                    request(undefined, { origin: "https://other.example.com" }),
                )
            ).status,
        ).toBe(403);
        expect(sendEmail).not.toHaveBeenCalled();
    });

    it("rejects malformed data, large bodies and recipients outside the allowlist", async () => {
        expect(
            (await POST(request({ to: "recipient@example.com", text: " " })))
                .status,
        ).toBe(400);
        expect(
            (await POST(request({ to: "other@example.com", text: "Hi" })))
                .status,
        ).toBe(403);
        expect((await POST(request({ text: "a".repeat(70_000) }))).status).toBe(
            413,
        );
        expect(sendEmail).not.toHaveBeenCalled();
    });

    it("awaits sending and prevents immediate duplicate requests", async () => {
        vi.mocked(sendEmail).mockResolvedValue({ messageId: "test-id" });
        const response = await POST(request());
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ messageId: "test-id" });
        expect((await POST(request())).status).toBe(429);
        expect(sendEmail).toHaveBeenCalledTimes(1);
    });

    it("returns safe SMTP and configuration errors without secrets", async () => {
        vi.advanceTimersByTime(60_000);
        vi.mocked(sendEmail).mockRejectedValue(
            new Error("secret SMTP details"),
        );
        const response = await POST(request());
        expect(response.status).toBe(502);
        expect(await response.text()).not.toContain("secret");
        vi.advanceTimersByTime(60_000);
        vi.mocked(sendEmail).mockRejectedValue(
            new EmailConfigurationError("private"),
        );
        expect((await POST(request())).status).toBe(503);
    });
});
