import { expect, it } from "vitest";
import {
    createOrganizationSlug,
    organizationCreationSchema,
} from "./organizationCreation";
import { organizationInputSchema } from "./ownerValidation";

it("creates portable unique slugs from names without requiring a slug field", () => {
    for (const name of [
        "Grouse Mountain Resort",
        "Café de l’Été",
        "Ресторан",
        "A".repeat(150),
    ]) {
        const slug = createOrganizationSlug(name);
        expect(slug.length).toBeLessThanOrEqual(100);
        expect(
            organizationInputSchema.safeParse({ name, slug, status: "active" })
                .success,
        ).toBe(true);
        expect(createOrganizationSlug(name)).not.toBe(slug);
    }
    expect(createOrganizationSlug("Café de l’Été")).toMatch(
        /^cafe-de-l-ete-[a-f0-9]{8}$/,
    );
});

it("validates and trims the organization name", () => {
    expect(organizationCreationSchema.parse({ name: "  Resort  " })).toEqual({
        name: "Resort",
    });
    for (const name of [" ", "A".repeat(151), "Invalid\nName"]) {
        expect(organizationCreationSchema.safeParse({ name }).success).toBe(
            false,
        );
    }
});
