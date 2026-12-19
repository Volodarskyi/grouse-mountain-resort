import { describe, expect, it } from "vitest";
import { jobTitleInputSchema } from "./jobTitleValidation";

describe("job title input", () => {
    it("trims fields and preserves multiline descriptions", () => {
        expect(
            jobTitleInputSchema.parse({
                jobTitle: "  Chef  ",
                description: "  Kitchen\nTeam  ",
            }),
        ).toEqual({ jobTitle: "Chef", description: "Kitchen\nTeam" });
        expect(jobTitleInputSchema.parse({ jobTitle: "Café" })).toEqual({
            jobTitle: "Café",
            description: "",
        });
    });

    it.each([
        { jobTitle: "   " },
        { jobTitle: "a".repeat(151) },
        { jobTitle: "Chef\nKitchen" },
        { jobTitle: "Chef", description: "a".repeat(2001) },
        { jobTitle: "Chef", jobTitleId: "a".repeat(24) },
    ])("rejects invalid or unexpected fields: %j", (input) => {
        expect(jobTitleInputSchema.safeParse(input).success).toBe(false);
    });
});
