import { InvitationError } from "@/features/auth/lib/invitationHttp";

// Module settings contain several descriptions and up to two catalog selections.
export async function readModuleSettingsJson(
    request: Request,
): Promise<unknown> {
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
            if (size > 65536) {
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
