import { describe, expect, it } from "vitest";
import { organizationTypeInputSchema } from "./organizationTypeValidation";

describe("organization type input", () => {
    it("trims fields and preserves multiline descriptions", () => {
        expect(
            organizationTypeInputSchema.parse({
                name: "  Resort  ",
                description: "  Hotel\nRestaurant  ",
            }),
        ).toEqual({ name: "Resort", description: "Hotel\nRestaurant" });
        expect(organizationTypeInputSchema.parse({ name: "Café" })).toEqual({
            name: "Café",
            description: "",
        });
    });

    it.each([
        { name: "   " },
        { name: "a".repeat(151) },
        { name: "Resort\nHotel" },
        { name: "Resort", description: "a".repeat(2001) },
        { name: "Resort", organizationTypeId: "a".repeat(24) },
    ])("rejects invalid or unexpected fields: %j", (input) => {
        expect(organizationTypeInputSchema.safeParse(input).success).toBe(
            false,
        );
    });
});
