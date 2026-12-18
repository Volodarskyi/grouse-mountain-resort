import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { InvitationError } from "@/features/auth/lib/invitationHttp";

export const maxOrganizationLogoBytes = 5 * 1024 * 1024;

export async function saveOrganizationLogo(file: File, slug: string) {
    const extension = (
        {
            "image/png": "png",
            "image/jpeg": "jpg",
            "image/webp": "webp",
        } as Record<string, string>
    )[file.type];
    if (!extension || !file.size || file.size > maxOrganizationLogoBytes)
        throw new InvitationError("invalidLogo", 400);
    const buffer = Buffer.from(await file.arrayBuffer());
    const valid =
        extension === "png"
            ? buffer
                  .subarray(0, 8)
                  .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
            : extension === "jpg"
              ? buffer.length >= 3 &&
                buffer[0] === 255 &&
                buffer[1] === 216 &&
                buffer[2] === 255
              : buffer.length >= 12 &&
                buffer.toString("ascii", 0, 4) === "RIFF" &&
                buffer.toString("ascii", 8, 12) === "WEBP";
    if (!valid) throw new InvitationError("invalidLogo", 400);
    const pathname = `organizations/${slug}/logo-${randomUUID()}.${extension}`;
    if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
        return (
            await put(pathname, buffer, {
                access: "public",
                contentType: file.type,
                addRandomSuffix: false,
            })
        ).url;
    }
    if (process.env.NODE_ENV !== "development")
        throw new InvitationError("logoStorageUnavailable", 503);
    const imageUrl = `/assets/photo/${pathname}`;
    const target = path.join(process.cwd(), "public", imageUrl);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, buffer, { flag: "wx" });
    return imageUrl;
}
