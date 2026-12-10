import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatButtonLabel } from "./formatButtonLabel";

describe("formatButtonLabel", () => {
    it.each([
        ["ADD RECIPE", "Add Recipe"],
        ["DONE", "Done"],
        ["RESET SEARCH AND FILTERS", "Reset search and filters"],
        ["Back To Recipes", "Back To Recipes"],
        ["+ add RECIPE", "+ Add Recipe"],
        ["Ajouter Une Recette", "Ajouter Une Recette"],
        ["ÉTAPE SUIVANTE", "Étape Suivante"],
        ["добавить РЕЦЕПТ", "Добавить Рецепт"],
    ])("formats %s using the button label rule", (input, expected) => {
        expect(formatButtonLabel(input)).toBe(expected);
    });

    it("keeps nested markup, attributes and numeric badges", () => {
        const label = [
            createElement(
                "span",
                { key: "text", className: "label" },
                "ADD ",
                createElement("strong", null, "RECIPE"),
            ),
            createElement("span", { key: "count" }, 12),
        ];
        expect(
            renderToStaticMarkup(
                createElement("button", null, formatButtonLabel(label)),
            ),
        ).toBe(
            '<button><span class="label">Add <strong>Recipe</strong></span><span>12</span></button>',
        );
    });

    it("does not change icon-only labels or count null children as text", () => {
        expect(formatButtonLabel(null)).toBe(null);
        expect(formatButtonLabel(12)).toBe(12);
        expect(formatButtonLabel("+")).toBe("+");
    });
});
