// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { UiIcon } from "./UiIcon";

afterEach(cleanup);

it("hides decorative icons while retaining the parent control's accessible name", () => {
    const { container } = render(
        <button aria-label="Remove ingredient">
            <UiIcon src="/assets/icons/icon-minus.svg" />
        </button>,
    );
    expect(
        screen.getByRole("button", { name: "Remove ingredient" }),
    ).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    expect(
        container.querySelector(".ui-icon")?.getAttribute("aria-hidden"),
    ).toBe("true");
});

it("uses the same renderer for plus, minus and dynamic catalog icons", () => {
    const { container, rerender } = render(
        <UiIcon src="/assets/icons/icon-plus.svg" />,
    );
    expect((container.firstElementChild as HTMLElement).style.maskImage).toBe(
        'url("/assets/icons/icon-plus.svg")',
    );
    rerender(<UiIcon src="/assets/icons/icon-minus.svg" />);
    expect((container.firstElementChild as HTMLElement).style.maskImage).toBe(
        'url("/assets/icons/icon-minus.svg")',
    );
    rerender(<UiIcon src="/assets/icons/menu/icon-burger.svg" />);
    expect((container.firstElementChild as HTMLElement).style.maskImage).toBe(
        'url("/assets/icons/menu/icon-burger.svg")',
    );
    expect((container.firstElementChild as HTMLElement).style.color).toBe("");
    expect(container.querySelector("img")).toBeNull();
});

it("exposes a meaningful accessible name for a standalone informative icon", () => {
    render(<UiIcon src="/assets/icons/icon-done.svg" label="Completed" />);
    expect(
        screen
            .getByRole("img", { name: "Completed" })
            .getAttribute("aria-hidden"),
    ).toBeNull();
});

it("preserves artwork colors only when explicitly requested", () => {
    const { container } = render(
        <UiIcon
            src="/assets/icons/horecan/icon-horecan-pos.png"
            className="orders-home-page__image"
            preserveColors
        />,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.classList.contains("ui-icon--original")).toBe(true);
    expect(root.style.maskImage).toBe("");
    expect(root.querySelector("img")?.getAttribute("src")).toContain(
        encodeURIComponent("/assets/icons/horecan/icon-horecan-pos.png"),
    );
    expect(root.querySelector("img")?.getAttribute("alt")).toBe("");
});
