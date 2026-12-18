import { randomUUID } from "node:crypto";
import { organizationInputSchema } from "./ownerValidation";

export const organizationCreationSchema = organizationInputSchema.pick({
    name: true,
});

export function createOrganizationSlug(name: string) {
    const base =
        name
            .normalize("NFKD")
            .replace(/\p{M}/gu, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 90)
            .replace(/-+$/g, "") || "organization";
    return `${base}-${randomUUID().slice(0, 8)}`;
}
