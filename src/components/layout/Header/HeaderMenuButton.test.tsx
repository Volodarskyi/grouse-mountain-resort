// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
import { HeaderMenuButton } from "./HeaderMenuButton";
import HeaderMenuDrawer from "@/components/Ui/UiDrawers/bodies/HeaderMenuDrawer";
import { Header } from "./Header";
import { getDictionary } from "@/i18n/getDictionary";

const mocks = vi.hoisted(() => ({
    openDrawer: vi.fn(),
    closeDrawer: vi.fn(),
    replace: vi.fn(),
    push: vi.fn(),
    pathname: "/org/resort/location/cafe/recipes",
}));

vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({ drawerStore: mocks }),
}));
vi.mock("next/navigation", () => ({
    useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
    usePathname: () => mocks.pathname,
}));

beforeEach(() => {
    vi.clearAllMocks();
    mocks.pathname = "/org/resort/location/cafe/recipes";
    window.history.replaceState(
        null,
        "",
        "/owner?lang=en&filter=active#organizations",
    );
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

it("opens the shared localized header menu", () => {
    window.history.replaceState(null, "", "/owner?lang=fr");
    render(<HeaderMenuButton locale="fr" />);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir Le Menu" }));
    expect(mocks.openDrawer).toHaveBeenCalledWith(
        "HEADER_MENU",
        { locale: "fr" },
        { title: "Menu" },
    );
});

it("uses the selected query language when reopening a menu in a shared layout", () => {
    window.history.replaceState(null, "", "/org/resort?lang=fr");
    render(<HeaderMenuButton locale="en" />);
    fireEvent.click(screen.getByRole("button", { name: "Open Menu" }));
    expect(mocks.openDrawer).toHaveBeenCalledWith(
        "HEADER_MENU",
        { locale: "fr" },
        { title: "Menu" },
    );
});

it("moves language selection and logout into the drawer and preserves the current URL", () => {
    render(<HeaderMenuDrawer locale="en" />);
    expect(
        screen
            .getByRole("button", { name: "English" })
            .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(screen.getByRole("button", { name: "Sign Out" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Français" }));
    expect(mocks.closeDrawer).toHaveBeenCalledOnce();
    expect(mocks.replace).toHaveBeenCalledWith(
        "/owner?lang=fr&filter=active#organizations",
        { scroll: false },
    );
});

it("keeps logout errors visible inside the drawer", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false });
    vi.stubGlobal("fetch", fetchMock);
    render(<HeaderMenuDrawer locale="en" />);
    fireEvent.click(screen.getByRole("button", { name: "Sign Out" }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", {
        method: "POST",
    });
});

it("shows the menu trigger in module headers instead of the language switcher", () => {
    render(<Header lang="en" dictionary={getDictionary("en")} />);
    expect(screen.getByRole("button", { name: "Open Menu" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "EN" })).toBeNull();
});

it("uses the common menu trigger in the Orders header", () => {
    mocks.pathname = "/org/resort/location/cafe/orders";
    render(<Header lang="en" dictionary={getDictionary("en")} />);
    expect(screen.getByRole("button", { name: "Open Menu" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "EN" })).toBeNull();
    expect(screen.queryByRole("button", { name: "FR" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Orders" })).toBeTruthy();
});
