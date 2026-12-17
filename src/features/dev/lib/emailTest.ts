import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const emailTestSchema = z
    .object({
        to: z.string().trim().toLowerCase().max(254).pipe(z.email()),
        text: z.string().trim().min(1).max(10_000),
    })
    .strict();

export function getEmailTestSettings(
    env: Record<string, string | undefined> = process.env,
) {
    const recipients = (env.EMAIL_TEST_RECIPIENTS ?? "")
        .split(",")
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean);
    const requiresKey = env.NODE_ENV !== "development";
    const key = env.EMAIL_TEST_KEY ?? "";

    return {
        enabled:
            env.EMAIL_TEST_ENABLED === "true" &&
            recipients.length > 0 &&
            recipients.every((value) => z.email().safeParse(value).success) &&
            (!requiresKey || key.length >= 32),
        recipients,
        requiresKey,
    };
}

export function isEmailTestKeyValid(
    value: string | null,
    env: Record<string, string | undefined> = process.env,
) {
    const expected = env.EMAIL_TEST_KEY ?? "";
    if (expected.length < 32 || !value || value.length > 256) return false;
    const actualBuffer = Buffer.from(value);
    const expectedBuffer = Buffer.from(expected);
    return (
        actualBuffer.length === expectedBuffer.length &&
        timingSafeEqual(actualBuffer, expectedBuffer)
    );
}

// Per-process protection only. Remote testing also requires a secret and allowlist.
let nextSendAt = 0;
export function claimEmailTestSlot(now = Date.now()) {
    if (now < nextSendAt) return false;
    nextSendAt = now + 30_000;
    return true;
}
