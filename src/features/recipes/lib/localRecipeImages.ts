import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
    getRecipeImageExtension,
    isRecipeImageUploadPath,
    maxRecipeImageBytes,
} from "./recipeImagePolicy";

export class LocalRecipeImageError extends Error {}

export async function saveLocalRecipeImage(
    file: File,
    organizationSlug: string,
    locationSlug: string,
) {
    const extension = getRecipeImageExtension(file.type);
    if (!extension || !file.size || file.size > maxRecipeImageBytes)
        throw new LocalRecipeImageError("Invalid image type or size");
    const pathname = `recipes/${organizationSlug}/${locationSlug}/${randomUUID()}.${extension}`;
    if (!isRecipeImageUploadPath(pathname, organizationSlug, locationSlug))
        throw new LocalRecipeImageError("Invalid image path");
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
    if (!valid) throw new LocalRecipeImageError("Invalid image contents");
    const imageUrl = `/assets/photo/${pathname}`;
    const targetPath = path.join(
        process.cwd(),
        "public",
        ...imageUrl.split("/"),
    );
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, buffer, { flag: "wx" });
    return { imageUrl };
}
