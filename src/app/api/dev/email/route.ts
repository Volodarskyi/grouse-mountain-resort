import { requireSuperAdmin } from "@/features/auth/lib/session";
import {
    invitationFailure,
    requireInvitationOrigin,
} from "@/features/auth/lib/invitationHttp";
import {
    emailTestSchema,
    getEmailTestSettings,
    isEmailTestKeyValid,
    claimEmailTestSlot,
} from "@/features/dev/lib/emailTest";
import { EmailConfigurationError } from "@/lib/email/emailConfig";
import { sendEmail } from "@/lib/email/sendEmail";

export const runtime = "nodejs";

function reply(body: object, status: number) {
    return Response.json(body, {
        status,
        headers: { "Cache-Control": "no-store" },
    });
}

async function handlePOST(request: Request) {
    const settings = getEmailTestSettings();
    if (!settings.enabled) return reply({ error: "disabled" }, 404);
    if (
        settings.requiresKey &&
        !isEmailTestKeyValid(request.headers.get("x-email-test-key"))
    ) {
        return reply({ error: "unauthorized" }, 403);
    }
    // Next dev may normalize request.url to localhost even when opened via 127.0.0.1.
    const host = request.headers.get("host") ?? new URL(request.url).host;
    const origin = request.headers.get("origin");
    if (!origin || ![`http://${host}`, `https://${host}`].includes(origin)) {
        return reply({ error: "unauthorized" }, 403);
    }
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
        return reply({ error: "invalid" }, 415);
    }

    // Bound streaming input as well as the parsed text.
    const reader = request.body?.getReader();
    if (!reader) return reply({ error: "invalid" }, 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    let input: unknown;
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 65_536) {
                await reader.cancel();
                return reply({ error: "invalid" }, 413);
            }
            chunks.push(value);
        }
        input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
        return reply({ error: "invalid" }, 400);
    } finally {
        reader.releaseLock();
    }
    const parsed = emailTestSchema.safeParse(input);
    if (!parsed.success) return reply({ error: "invalid" }, 400);
    if (!settings.recipients.includes(parsed.data.to))
        return reply({ error: "recipient" }, 403);
    if (!claimEmailTestSlot()) return reply({ error: "rateLimit" }, 429);

    const startedAt = Date.now();
    try {
        const result = await sendEmail({
            ...parsed.data,
            subject: "Grouse Mountain Resort — Email test",
        });
        console.info("[email-test] SMTP accepted", {
            messageId: result.messageId,
            durationMs: Date.now() - startedAt,
        });
        return reply(result, 200);
    } catch (error) {
        // SMTP errors may contain account details; do not log or return raw errors.
        const configuration = error instanceof EmailConfigurationError;
        console.error("[email-test] Send failed", {
            type: configuration ? "configuration" : "smtp",
            durationMs: Date.now() - startedAt,
        });
        return reply(
            { error: configuration ? "configuration" : "sendFailed" },
            configuration ? 503 : 502,
        );
    }
}

export async function POST(request: Request) {
    try {
        await requireSuperAdmin();
        requireInvitationOrigin(request);
        return await handlePOST(request);
    } catch (error) {
        return invitationFailure(error);
    }
}
