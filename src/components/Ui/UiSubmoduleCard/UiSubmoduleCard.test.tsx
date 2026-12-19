// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { OrdersHomePage } from "@/views/OrdersHomePage/OrdersHomePage";
import { SkillsPage } from "@/features/skills/components/SkillsPage";
import { getDictionary } from "@/i18n/getDictionary";

afterEach(cleanup);

it("preserves Orders navigation and keeps Public unavailable after extraction", () => {
    render(<OrdersHomePage baseHref="/org/resort/location/cafe/orders" />);
    expect(
        screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toEqual([
        "/org/resort/location/cafe/orders/make",
        "/org/resort/location/cafe/orders/prepare",
    ]);
    expect(
        (screen.getByRole("button", { name: "Disabled" }) as HTMLButtonElement)
            .disabled,
    ).toBe(true);
    expect(screen.getByText("Coming soon")).toBeTruthy();
});

it.each(["en", "fr"] as const)(
    "opens Training and Knowledge while keeping Practice unavailable (%s)",
    (locale) => {
        const labels = getDictionary(locale).skills;
        render(
            <SkillsPage
                basePath="/org/resort/location/cafe"
                labels={labels}
                locale={locale}
            />,
        );
        expect(screen.getAllByRole("article")).toHaveLength(3);
        expect(
            screen.getAllByRole("link", { name: labels.open })
                .map((link) => link.getAttribute("href")),
        ).toEqual([
            `/org/resort/location/cafe/skills/training?lang=${locale}`,
            `/org/resort/location/cafe/skills/knowledge?lang=${locale}`,
        ]);
        expect(
            screen
                .getAllByRole("button", { name: labels.disabled })
                .every((button) => (button as HTMLButtonElement).disabled),
        ).toBe(true);
        expect(screen.getAllByRole("link")).toHaveLength(2);
        expect(screen.getAllByRole("button", { name: labels.disabled })).toHaveLength(1);
    },
);
