import { describe, expect, it } from "vitest";
import { departmentCatalogInputSchema as schema } from "./departmentCatalogValidation";

describe("department catalog validation", () => {
    it("accepts a root and a child using readable IDs", () => {
        expect(
            schema.parse({
                id: "executive_management",
                name: " Executive Management ",
            }),
        ).toEqual({
            id: "executive_management",
            parentId: "",
            name: "Executive Management",
            description: "",
        });
        expect(
            schema.parse({
                id: "kitchen",
                parentId: "food_and_beverage",
                name: "Kitchen",
                description: "Cooking",
            }).parentId,
        ).toBe("food_and_beverage");
    });
    it("rejects invalid identifiers, self-parenting and unknown fields", () => {
        for (const input of [
            { id: "", name: "Kitchen" },
            { id: "Kitchen", name: "Kitchen" },
            { id: "../kitchen", name: "Kitchen" },
            { id: "kitchen", name: "Kitchen", parentId: "kitchen" },
            { id: "kitchen", name: "Kitchen", parentId: "bad parent" },
            { id: "kitchen", name: "Kitchen", organizationId: "other" },
            { id: "kitchen", name: " " },
            { id: "kitchen", name: "Kitchen", description: "a".repeat(2001) },
        ])
            expect(schema.safeParse(input).success).toBe(false);
    });
});
