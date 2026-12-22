import { expect, it } from "vitest";
import { departmentHierarchy } from "./departmentHierarchy";
import type { StaffDepartment } from "../model/staffTypes";
const catalog = [
    { id: "food_and_beverage", parentId: "", name: "Food and Beverage" },
    { id: "kitchen", parentId: "food_and_beverage", name: "Kitchen" },
    { id: "bakery", parentId: "kitchen", name: "Bakery" },
];
const department = (
    id: string,
    catalogId: string,
    name: string,
    parentId = "",
): StaffDepartment => ({ id, catalogId, name, parentId, groupId: "" });
it("nests an already saved root Kitchen inside Food and Beverage using catalog identities", () => {
    const rows = [
        department("food", "food_and_beverage", "Food and Beverage"),
        department("kitchen", "kitchen", "Kitchen"),
        department("bakery", "bakery", "Bakery"),
    ];
    const result = departmentHierarchy(rows, catalog);
    expect(result.map((row) => row.parentId)).toEqual(["", "food", "kitchen"]);
    expect(rows[1].parentId).toBe("");
});
it("recovers references discarded by an older cached model when catalog names match uniquely", () => {
    const result = departmentHierarchy(
        [
            department("food", "", "Food and Beverage"),
            department("kitchen", "", "Kitchen"),
        ],
        catalog,
    );
    expect(result[1]).toMatchObject({ catalogId: "kitchen", parentId: "food" });
});
it("preserves explicit parents and inherits the parent group", () => {
    const result = departmentHierarchy(
        [
            {
                ...department("food", "food_and_beverage", "Food and Beverage"),
                groupId: "food-group",
            },
            department("kitchen", "kitchen", "Kitchen", "food"),
        ],
        catalog,
    );
    expect(result[1]).toMatchObject({
        parentId: "food",
        groupId: "food-group",
    });
});
it("does not guess between multiple catalog parents or ambiguous names", () => {
    const result = departmentHierarchy(
        [
            department("food1", "food_and_beverage", "Food and Beverage"),
            department("food2", "food_and_beverage", "Food and Beverage"),
            department("kitchen", "kitchen", "Kitchen"),
        ],
        catalog,
    );
    expect(result[2].parentId).toBe("");
    expect(
        departmentHierarchy(
            [department("legacy", "", "Kitchen")],
            [...catalog, { id: "other", parentId: "", name: "Kitchen" }],
        )[0].catalogId,
    ).toBe("");
});
it("does not introduce cycles from a malformed catalog", () => {
    const result = departmentHierarchy(
        [department("a", "a", "A"), department("b", "b", "B")],
        [
            { id: "a", name: "A", parentId: "b" },
            { id: "b", name: "B", parentId: "a" },
        ],
    );
    expect(result.some((row) => row.parentId === "")).toBe(true);
});
