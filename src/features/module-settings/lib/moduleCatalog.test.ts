import { expect, it } from "vitest";
import { resolveModuleCatalog } from "./moduleCatalog";
import { parseModuleSettings } from "./moduleSettingsValidation";
import type { SavedModuleSettings } from "../model/moduleSettingsTypes";

it("provides nine default modules with canonical Skills and Orders submodules", () => {
    const rows = resolveModuleCatalog("en");
    expect(rows).toHaveLength(9);
    expect(rows[0].submodules.map((row) => row.slug)).toEqual([
        "training",
        "knowledge",
        "practice",
    ]);
    expect(rows[1].submodules.map((row) => row.slug)).toEqual([
        "make",
        "prepare",
        "public",
    ]);
    expect(
        rows.every((row) => row.allLocationTypes && !row.allDepartments),
    ).toBe(true);
});

it("overrides text only in its locale and shares availability across locales", () => {
    const saved: SavedModuleSettings[] = [
        {
            slug: "skills",
            allLocationTypes: false,
            locationTypeIds: ["a".repeat(24)],
            allDepartments: false,
            departmentIds: ["kitchen"],
            translations: {
                en: {
                    name: "Team skills",
                    description: "",
                    submodules: [
                        {
                            slug: "training",
                            name: "Build a dish",
                            description: "Ingredients",
                        },
                    ],
                },
            },
        },
    ];
    const en = resolveModuleCatalog("en", saved)[0];
    const fr = resolveModuleCatalog("fr", saved)[0];
    expect(en.name).toBe("Team skills");
    expect(en.description).toBe("");
    expect(en.submodules[0].name).toBe("Build a dish");
    expect(en.submodules[1].name).toBe("Knowledge");
    expect(fr.name).toBe("Compétences");
    expect(fr.departmentIds).toEqual(["kitchen"]);
    expect(fr.locationTypeIds).toEqual(en.locationTypeIds);
});

function input() {
    const { slug: _slug, icon: _icon, ...row } = resolveModuleCatalog("en")[0];
    return { ...row, locale: "en", name: "  Skills  " };
}

it("trims module names and accepts valid department and location selections", () => {
    expect(
        parseModuleSettings("skills", {
            ...input(),
            locationTypeIds: ["a".repeat(24)],
            departmentIds: ["food_service"],
        }).name,
    ).toBe("Skills");
});

it("rejects unknown modules and altered or duplicated submodule identities", () => {
    expect(() => parseModuleSettings("unknown", input())).toThrow();
    expect(() =>
        parseModuleSettings("skills", { ...input(), submodules: [] }),
    ).toThrow();
    expect(() =>
        parseModuleSettings("skills", {
            ...input(),
            submodules: [
                input().submodules[0],
                input().submodules[0],
                input().submodules[0],
            ],
        }),
    ).toThrow();
    expect(() =>
        parseModuleSettings("skills", {
            ...input(),
            submodules: input().submodules.map((row) => ({
                ...row,
                slug: "fake",
            })),
        }),
    ).toThrow();
});

it("rejects malformed IDs, duplicate selections and invalid form text", () => {
    for (const invalid of [
        { locationTypeIds: ["bad-id"] },
        { departmentIds: ["a", "a"] },
        { name: " " },
        { description: "x".repeat(2001) },
        { departmentIds: ["Bad ID"] },
        { locale: "de" },
    ])
        expect(() =>
            parseModuleSettings("skills", { ...input(), ...invalid }),
        ).toThrow();
});
