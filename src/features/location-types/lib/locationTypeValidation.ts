import { z } from "zod";

export const maxLocationTypeIconBytes = 256 * 1024;

export function isLocationTypeSvg(value: string): boolean {
    const svg = value
        .trim()
        .replace(/^<\?xml[^?]*\?>\s*/i, "")
        .replace(/<!--[\s\S]*?-->/g, "")
        .trim();
    return (
        new TextEncoder().encode(value).length <= maxLocationTypeIconBytes &&
        /^<svg(?:\s|>)/i.test(svg) &&
        /<\/svg>\s*$/i.test(svg) &&
        !/<(?:script|foreignObject|iframe|object|embed|image)\b|<!|<\?|\bon[a-z]+\s*=|@import/i.test(
            svg,
        ) &&
        [...svg.matchAll(/(?:href|src)\s*=\s*(["'])(.*?)\1/gi)].every((match) =>
            match[2].startsWith("#"),
        ) &&
        [...svg.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/gi)].every((match) =>
            match[2].trim().startsWith("#"),
        )
    );
}

export const locationTypeInputSchema = z
    .object({
        iconSvg: z
            .string()
            .refine((value) => value === "" || isLocationTypeSvg(value))
            .optional(),
        name: z
            .string()
            .trim()
            .min(1)
            .max(150)
            .regex(/^[^\x00-\x1f]+$/),
        description: z.string().trim().max(2000).default(""),
    })
    .strict();
