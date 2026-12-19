import { describe, expect, it } from "vitest";
import { roleInputSchema } from "./roleValidation";

describe("role input", () => {
    it("trims fields and preserves multiline descriptions", () => {
        expect(
            roleInputSchema.parse({
                title: "  Chef  ",
                description: "  Kitchen\nTeam  ",
            }),
        ).toEqual({ title: "Chef", description: "Kitchen\nTeam" });
        expect(roleInputSchema.parse({ title: "Café" })).toEqual({
            title: "Café",
            description: "",
        });
    });

    it.each([
        { title: "   " },
        { title: "a".repeat(151) },
        { title: "Chef\nKitchen" },
        { title: "Chef", description: "a".repeat(2001) },
        { title: "Chef", titleId: "a".repeat(24) },
    ])("rejects invalid or unexpected fields: %j", (input) => {
        expect(roleInputSchema.safeParse(input).success).toBe(false);
    });
});
