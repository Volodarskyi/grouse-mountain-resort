import { describe, expect, it } from "vitest";
import { userJobTitle, userLocationIds } from "./userFields";

describe("existing account compatibility", () => {
    it("reads old titles and location grants without exposing old field names", () => {
        expect(userJobTitle({ role: "Accountant" })).toBe("Accountant");
        expect(userLocationIds({ locations: ["restaurant"] })).toEqual([
            "restaurant",
        ]);
    });
    it("prefers new values including explicitly cleared location membership", () => {
        expect(userJobTitle({ role: "Chef", jobTitle: "Accountant" })).toBe(
            "Accountant",
        );
        expect(
            userLocationIds({ locations: ["restaurant"], locationIds: [] }),
        ).toEqual([]);
        expect(userLocationIds({})).toEqual([]);
    });
});
