// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Header } from "./Header";
import { ModuleHeader } from "./ModuleHeader";
import { getDictionary } from "@/i18n/getDictionary";

const mocks = vi.hoisted(() => ({
    pathname: "",
    openDrawer: vi.fn(),
    back: vi.fn(),
    replace: vi.fn(),
}));
vi.mock("next/navigation", () => ({
    usePathname: () => mocks.pathname,
    useRouter: () => mocks,
}));
vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({ drawerStore: mocks }),
}));

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("matchMedia", () => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    }));
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            disconnect() {}
        },
    );
    vi.stubGlobal("requestAnimationFrame", () => 0);
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

it.each([
    ["orders", "Orders"],
    ["orders/public", "Public"],
    ["skills", "Skills"],
    ["skills/training", "Training"],
    ["training", "Training"],
    ["recipes", "Recipes"],
    ["recipes/create", "Recipes"],
    ["menu", "Menu"],
    ["menu/create", "Menu"],
    ["inventory", "Inventory"],
    ["employees", "Staff"],
    ["reports", "Reports"],
    ["schedule", "Schedule"],
])("shows the common module header on %s", (path, title) => {
    mocks.pathname = `/org/resort/location/cafe/${path}`;
    render(
        <Header
            lang="en"
            dictionary={getDictionary("en")}
            homeHref="/org/resort"
            locationHref="/org/resort/location/cafe"
            organizationName="Resort"
            locationName="Cafe"
        />,
    );
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    expect(
        screen.getByRole("link", { name: "Resort" }).getAttribute("href"),
    ).toBe("/org/resort");
    expect(
        screen.getByRole("link", { name: "Cafe" }).getAttribute("href"),
    ).toBe("/org/resort/location/cafe");
    fireEvent.click(screen.getByRole("button", { name: "Open Menu" }));
    expect(mocks.openDrawer).toHaveBeenCalledWith(
        "HEADER_MENU",
        { locale: "en" },
        { title: "Menu" },
    );
    expect(screen.queryByRole("button", { name: "EN" })).toBeNull();
});

it.each([
    "orders/make",
    "orders/prepare",
    "orders/prepare/bar",
    "orders/prepare/expo",
    "orders/prepare/front-desk",
    "kitchen",
])("avoids duplicate headers in the %s workspace", (path) => {
    mocks.pathname = `/org/resort/location/cafe/${path}`;
    const { container } = render(
        <Header lang="en" dictionary={getDictionary("en")} />,
    );
    expect(container.firstChild).toBeNull();
});

it("preserves a workspace's menu callback in the shared header", () => {
    const onMenu = vi.fn();
    render(
        <ModuleHeader
            title="Kitchen"
            organizationName="Resort"
            organizationHref="/org/resort"
            locationName="Cafe"
            locationHref="/org/resort/location/cafe"
            backLabel="Go Back"
            backHref="/org/resort/location/cafe"
            onMenu={onMenu}
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Open Menu" }));
    expect(onMenu).toHaveBeenCalledOnce();
    expect(mocks.openDrawer).not.toHaveBeenCalled();
});
