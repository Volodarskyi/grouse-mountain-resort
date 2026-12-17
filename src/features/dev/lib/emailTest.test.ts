import { describe, expect, it } from "vitest";
import {
    claimEmailTestSlot,
    emailTestSchema,
    getEmailTestSettings,
    isEmailTestKeyValid,
} from "./emailTest";

describe("email test access", () => {
    const env = {
        NODE_ENV: "development",
        EMAIL_TEST_ENABLED: "true",
        EMAIL_TEST_RECIPIENTS: "Person@example.com",
    };

    it("requires explicit enablement and a valid nonempty allowlist", () => {
        expect(getEmailTestSettings({}).enabled).toBe(false);
        expect(
            getEmailTestSettings({ ...env, EMAIL_TEST_RECIPIENTS: "" }).enabled,
        ).toBe(false);
        expect(
            getEmailTestSettings({ ...env, EMAIL_TEST_RECIPIENTS: "not-email" })
                .enabled,
        ).toBe(false);
        expect(getEmailTestSettings(env).recipients).toEqual([
            "person@example.com",
        ]);
        expect(getEmailTestSettings(env).enabled).toBe(true);
    });

    it("fails closed outside development unless a long key is set", () => {
        expect(
            getEmailTestSettings({ ...env, NODE_ENV: "production" }).enabled,
        ).toBe(false);
        expect(
            getEmailTestSettings({
                ...env,
                NODE_ENV: "production",
                EMAIL_TEST_KEY: "a".repeat(32),
            }).enabled,
        ).toBe(true);
    });

    it("rejects missing, incorrect and oversized keys", () => {
        const keyEnv = { EMAIL_TEST_KEY: "a".repeat(32) };
        expect(isEmailTestKeyValid(null, keyEnv)).toBe(false);
        expect(isEmailTestKeyValid("a".repeat(31), keyEnv)).toBe(false);
        expect(isEmailTestKeyValid("b".repeat(32), keyEnv)).toBe(false);
        expect(isEmailTestKeyValid("a".repeat(257), keyEnv)).toBe(false);
        expect(isEmailTestKeyValid(keyEnv.EMAIL_TEST_KEY, keyEnv)).toBe(true);
    });

    it("normalizes recipients and rejects injected headers, empty or oversized messages", () => {
        expect(
            emailTestSchema.parse({
                to: " PERSON@example.com ",
                text: " hello ",
            }),
        ).toEqual({ to: "person@example.com", text: "hello" });
        for (const input of [
            {
                to: "person@example.com\r\nBcc:other@example.com",
                text: "hello",
            },
            { to: "person@example.com", text: "   " },
            { to: "person@example.com", text: "a".repeat(10001) },
            {
                to: "person@example.com",
                text: "hello",
                from: "other@example.com",
            },
        ])
            expect(emailTestSchema.safeParse(input).success).toBe(false);
    });

    it("enforces a 30 second cooldown", () => {
        expect(claimEmailTestSlot(100_000)).toBe(true);
        expect(claimEmailTestSlot(100_001)).toBe(false);
        expect(claimEmailTestSlot(129_999)).toBe(false);
        expect(claimEmailTestSlot(130_000)).toBe(true);
    });
});
