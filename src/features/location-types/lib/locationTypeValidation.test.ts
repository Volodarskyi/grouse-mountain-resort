import { describe, expect, it } from "vitest";
import { locationTypeInputSchema } from "./locationTypeValidation";

describe("location type input", () => {
    it("trims fields and preserves multiline descriptions", () => {
        expect(
            locationTypeInputSchema.parse({
                name: "  Resort  ",
                description: "  Hotel\nRestaurant  ",
            }),
        ).toEqual({ name: "Resort", description: "Hotel\nRestaurant" });
        expect(locationTypeInputSchema.parse({ name: "Café" })).toEqual({
            name: "Café",
            description: "",
        });
    });

    it.each([
        { name: "   " },
        { name: "a".repeat(151) },
        { name: "Resort\nHotel" },
        { name: "Resort", description: "a".repeat(2001) },
        { name: "Resort", locationTypeId: "a".repeat(24) },
    ])("rejects invalid or unexpected fields: %j", (input) => {
        expect(locationTypeInputSchema.safeParse(input).success).toBe(false);
    });
});

describe("location type SVG input", () => {
    const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>';
    it("accepts an optional uploaded icon, preserves omission and allows removal", () => {
        expect(
            locationTypeInputSchema.parse({ name: "Cafe", iconSvg: svg })
                .iconSvg,
        ).toBe(svg);
        expect(
            locationTypeInputSchema.parse({ name: "Cafe" }),
        ).not.toHaveProperty("iconSvg");
        expect(
            locationTypeInputSchema.parse({ name: "Cafe", iconSvg: "" })
                .iconSvg,
        ).toBe("");
    });
    it.each([
        "photo.png",
        "<svg><script>alert(1)</script></svg>",
        '<svg onload="alert(1)"></svg>',
        "<svg><foreignObject>text</foreignObject></svg>",
        '<svg><use href="https://example.com/icon.svg#id"/></svg>',
        '<svg><style>@import "https://example.com/style.css";</style></svg>',
        "<!DOCTYPE svg><svg></svg>",
        "<svg>" + " ".repeat(262144) + "</svg>",
    ])("rejects invalid or unsafe SVG content", (iconSvg) => {
        expect(
            locationTypeInputSchema.safeParse({ name: "Cafe", iconSvg })
                .success,
        ).toBe(false);
    });
});

it("accepts local SVG definitions, XML headers and comments", () => {
    expect(
        locationTypeInputSchema.safeParse({
            name: "Cafe",
            iconSvg:
                '<?xml version="1.0"?><!--icon--><svg xmlns="http://www.w3.org/2000/svg"><defs><path id="p" d="M0 0h1v1z"/></defs><use href="#p" fill="url(#gradient)"/></svg>',
        }).success,
    ).toBe(true);
});
