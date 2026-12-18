import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as invite } from "@/app/api/owner/invitation/route";
import { POST as preview } from "@/app/api/auth/invitation/preview/route";
import { POST as accept } from "@/app/api/auth/invitation/accept/route";
import {
    inviteOwner,
    previewOwnerInvitation,
    acceptOwnerInvitation,
} from "./ownerInvitation";
import { InvitationError } from "./invitationHttp";
import { createSession } from "./session";

vi.mock("./ownerInvitation", () => ({
    inviteOwner: vi.fn(),
    previewOwnerInvitation: vi.fn(),
    acceptOwnerInvitation: vi.fn(),
}));
vi.mock("./session", () => ({ createSession: vi.fn() }));

const body = {
    email: "owner@example.com",
    firstName: "Alex",
    secondName: "Taylor",
    jobTitle: "owner",
    accessLevel: "super_admin",
};
function request(input: unknown = body, headers: Record<string, string> = {}) {
    return new Request("https://app.example.com/api/owner/invitation", {
        method: "POST",
        headers: {
            origin: "https://app.example.com",
            "content-type": "application/json",
            "x-email-test-key": "a".repeat(32),
            ...headers,
        },
        body: JSON.stringify(input),
    });
}
beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("EMAIL_TEST_KEY", "a".repeat(32));
    vi.mocked(acceptOwnerInvitation).mockResolvedValue("invited-user-id");
});
afterEach(() => {
    vi.unstubAllEnvs();
});

describe("owner bootstrap routes", () => {
    it("requires the secret even in development, rejects missing/weak keys and cross-origin requests", async () => {
        vi.stubEnv("NODE_ENV", "development");
        expect(
            (await invite(request(body, { "x-email-test-key": "" }))).status,
        ).toBe(403);
        expect(
            (
                await invite(
                    request(body, { origin: "https://evil.example.com" }),
                )
            ).status,
        ).toBe(403);
        vi.stubEnv("EMAIL_TEST_KEY", "short");
        expect((await invite(request())).status).toBe(403);
        expect(inviteOwner).not.toHaveBeenCalled();
    });
    it("normalizes input and sends without relying on the diagnostic flag or allowlist", async () => {
        vi.stubEnv("EMAIL_TEST_ENABLED", "false");
        const response = await invite(
            request({ ...body, email: "OWNER@example.com" }),
        );
        expect(response.status).toBe(200);
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(await response.json()).toEqual({ sent: true });
        expect(inviteOwner).toHaveBeenCalledWith(
            { ...body, email: "owner@example.com", locale: "en" },
            "https://app.example.com",
        );
    });
    it("rejects malformed, oversized and authority-bearing bodies", async () => {
        expect(
            (await invite(request({ ...body, status: "active" }))).status,
        ).toBe(400);
        expect(
            (await invite(request(body, { "content-type": "text/plain" })))
                .status,
        ).toBe(400);
        expect(
            (await invite(request({ ...body, firstName: "a".repeat(9000) })))
                .status,
        ).toBe(413);
        expect(inviteOwner).not.toHaveBeenCalled();
    });
    it("returns safe conflict, throttle and unexpected server errors", async () => {
        vi.mocked(inviteOwner).mockRejectedValue(
            new InvitationError("ownerExists", 409),
        );
        expect((await invite(request())).status).toBe(409);
        vi.mocked(inviteOwner).mockRejectedValue(
            new InvitationError("rateLimit", 429),
        );
        expect((await invite(request())).status).toBe(429);
        vi.mocked(inviteOwner).mockRejectedValue(
            new Error("password or SMTP secret"),
        );
        const response = await invite(request());
        expect(response.status).toBe(503);
        expect(await response.json()).toEqual({ error: "unavailable" });
    });
    it("checks preview tokens and does not consume invitations during preview", async () => {
        expect((await preview(request({ token: "bad" }))).status).toBe(400);
        vi.mocked(previewOwnerInvitation).mockResolvedValue({
            ...body,
        });
        expect((await preview(request({ token: "a".repeat(64) }))).status).toBe(
            200,
        );
        expect(acceptOwnerInvitation).not.toHaveBeenCalled();
    });
    it("accepts only a token and matching password, never client profile/authority fields", async () => {
        const input = {
            token: "a".repeat(64),
            password: "a strong password",
            confirmation: "a strong password",
        };
        for (const field of [
            "firstName",
            "secondName",
            "jobTitle",
            "role",
            "accessLevel",
        ]) {
            expect(
                (await accept(request({ ...input, [field]: "changed" })))
                    .status,
            ).toBe(400);
        }
        expect(
            (await accept(request({ ...input, email: "other@example.com" })))
                .status,
        ).toBe(400);
        expect(
            (await accept(request({ ...input, confirmation: "different" })))
                .status,
        ).toBe(400);
        expect(
            (
                await accept(
                    request(input, { origin: "https://evil.example.com" }),
                )
            ).status,
        ).toBe(403);
        expect(acceptOwnerInvitation).not.toHaveBeenCalled();
        expect((await accept(request(input))).status).toBe(200);
        expect(acceptOwnerInvitation).toHaveBeenCalledWith(
            input.token,
            input.password,
        );
        expect(createSession).toHaveBeenCalledWith("invited-user-id");
    });
});
