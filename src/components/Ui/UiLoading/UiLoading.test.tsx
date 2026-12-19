// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiGlobalLoader } from "@/components/Ui/UiLoading/UiGlobalLoader";
import { UiGlobalLoaderRoot } from "@/components/Ui/UiLoading/UiGlobalLoader";
import { UiRouteLoading } from "@/components/Ui/UiLoading/UiRouteLoading";

const originalShowModal = Object.getOwnPropertyDescriptor(
    HTMLDialogElement.prototype,
    "showModal",
);
const originalClose = Object.getOwnPropertyDescriptor(
    HTMLDialogElement.prototype,
    "close",
);

beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has no native modal top layer; emulate only its lifecycle here.
    Object.defineProperties(HTMLDialogElement.prototype, {
        showModal: {
            configurable: true,
            value: vi.fn(function (this: HTMLDialogElement) {
                this.setAttribute("open", "");
            }),
        },
        close: {
            configurable: true,
            value: vi.fn(function (this: HTMLDialogElement) {
                this.removeAttribute("open");
            }),
        },
    });
});
afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    for (const [name, descriptor] of [
        ["showModal", originalShowModal],
        ["close", originalClose],
    ] as const) {
        if (descriptor)
            Object.defineProperty(
                HTMLDialogElement.prototype,
                name,
                descriptor,
            );
        else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
    window.history.replaceState(null, "", "/");
});

it("keeps the button's accessible action name and prevents duplicate clicks", () => {
    const click = vi.fn();
    const { rerender } = render(
        <UiButton loading onClick={click}>
            Save
        </UiButton>,
    );
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.hasAttribute("disabled")).toBe(true);
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.querySelector(".ui-spinner")).not.toBeNull();
    fireEvent.click(button);
    expect(click).not.toHaveBeenCalled();
    rerender(<UiButton onClick={click}>Save</UiButton>);
    fireEvent.click(button);
    expect(click).toHaveBeenCalledOnce();
    expect(button.querySelector(".ui-spinner")).toBeNull();
});

it("keeps an icon-only button named and blocks navigation for loading links", () => {
    const { rerender } = render(
        <UiButton loading aria-label="Save">
            Icon
        </UiButton>,
    );
    expect(
        screen.getByRole("button", { name: "Save" }).getAttribute("aria-busy"),
    ).toBe("true");
    rerender(
        <UiButton loading href="/owner">
            Open
        </UiButton>,
    );
    const link = screen.getByRole("link", { name: "Open" });
    expect(link.hasAttribute("href")).toBe(false);
    expect(link.getAttribute("aria-disabled")).toBe("true");
    rerender(<UiButton href="/owner">Open</UiButton>);
    expect(
        screen.getByRole("link", { name: "Open" }).getAttribute("href"),
    ).toBe("/owner");
});

it("shows the global loader after 200ms and restores scrolling on unmount", () => {
    document.documentElement.style.overflow = "auto";
    document.body.style.overflow = "hidden";
    const { unmount } = render(<UiGlobalLoader label="Chargement…" />);
    act(() => vi.advanceTimersByTime(199));
    expect(HTMLDialogElement.prototype.showModal).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    const dialog = screen.getByRole("dialog", { name: "Chargement…" });
    expect(screen.getByRole("status").textContent).toBe("Chargement…");
    expect(document.documentElement.style.overflow).toBe("hidden");
    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(dialog, cancel);
    expect(cancel.defaultPrevented).toBe(true);
    unmount();
    expect(HTMLDialogElement.prototype.close).toHaveBeenCalledOnce();
    expect(document.documentElement.style.overflow).toBe("auto");
    expect(document.body.style.overflow).toBe("hidden");
});

it("never flashes or locks scrolling when a request finishes before the delay", () => {
    const { unmount } = render(<UiGlobalLoader label="Loading…" />);
    act(() => vi.advanceTimersByTime(100));
    unmount();
    act(() => vi.advanceTimersByTime(500));
    expect(HTMLDialogElement.prototype.showModal).not.toHaveBeenCalled();
    expect(document.documentElement.style.overflow).toBe("");
});

it("connects route lifetime to the shared loader and localizes its status", () => {
    window.history.replaceState(null, "", "/owner?lang=fr");
    const { rerender } = render(
        <>
            <UiRouteLoading />
            <UiGlobalLoaderRoot />
        </>,
    );
    act(() => vi.advanceTimersByTime(200));
    expect(screen.getByRole("dialog", { name: "Chargement…" })).toBeTruthy();
    rerender(<UiGlobalLoaderRoot />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
});
