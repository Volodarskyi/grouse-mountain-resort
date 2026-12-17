export class InvitationError extends Error {
    constructor(
        public code: string,
        public status: number,
    ) {
        super(code);
    }
}

export function invitationReply(body: unknown, status = 200) {
    return Response.json(body, {
        status,
        headers: {
            "Cache-Control": "no-store",
            "Referrer-Policy": "no-referrer",
        },
    });
}

export function requireInvitationOrigin(request: Request) {
    const origin = request.headers.get("origin");
    const url = new URL(request.url);
    const host = request.headers.get("host") ?? url.host;
    let parsed: URL;
    try {
        parsed = new URL(origin ?? "");
    } catch {
        throw new InvitationError("unauthorized", 403);
    }
    const local =
        process.env.NODE_ENV === "development" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if (
        parsed.origin !== origin ||
        parsed.host !== host ||
        (parsed.protocol !== "https:" &&
            !(local && parsed.protocol === "http:"))
    ) {
        throw new InvitationError("unauthorized", 403);
    }
    return parsed.origin;
}

export async function readInvitationJson(request: Request): Promise<unknown> {
    if (
        request.headers.get("content-type")?.split(";")[0].trim() !==
        "application/json"
    )
        throw new InvitationError("invalid", 400);
    const reader = request.body?.getReader();
    if (!reader) throw new InvitationError("invalid", 400);
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.byteLength;
            if (size > 8192) {
                await reader.cancel();
                throw new InvitationError("invalid", 413);
            }
            chunks.push(value);
        }
        return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch (error) {
        if (error instanceof InvitationError) throw error;
        throw new InvitationError("invalid", 400);
    } finally {
        reader.releaseLock();
    }
}

export function invitationFailure(error: unknown) {
    if (error instanceof InvitationError)
        return invitationReply({ error: error.code }, error.status);
    // Never expose Mongo/SMTP errors, credentials, passwords or invitation tokens.
    return invitationReply({ error: "unavailable" }, 503);
}
