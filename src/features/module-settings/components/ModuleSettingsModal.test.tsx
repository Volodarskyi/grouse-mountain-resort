// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
import ModuleSettingsModal from "./ModuleSettingsModal";
import { resolveModuleCatalog } from "../lib/moduleCatalog";
import { getDictionary } from "@/i18n/getDictionary";

const modalStore = vi.hoisted(() => ({
    activeModal: "MODULE_SETTINGS",
    setModalOptions: vi.fn(),
    closeModal: vi.fn(),
}));
vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({ modalStore }),
}));
const module = resolveModuleCatalog("en")[0];
const t = getDictionary("en").moduleSettings;
const props = {
    locale: "en" as const,
    module,
    locationTypes: [],
    departments: [],
};
beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
});
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

it("saves edited settings once, locks the shared footer and returns the saved module", async () => {
    let finish!: (value: unknown) => void;
    const fetchMock = vi.fn().mockImplementation(
        () =>
            new Promise((resolve) => {
                finish = resolve;
            }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const onSaved = vi.fn();
    const { container } = render(
        <ModuleSettingsModal {...props} onSaved={onSaved} />,
    );
    fireEvent.change(screen.getByRole("textbox", { name: t.name }), {
        target: { value: "Team skills" },
    });
    const form = container.querySelector("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(modalStore.setModalOptions).toHaveBeenCalledWith(
        expect.objectContaining({ confirmLoading: true, cancelDisabled: true }),
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.name).toBe("Team skills");
    expect(body.submodules.map((row: { slug: string }) => row.slug)).toEqual([
        "training",
        "knowledge",
        "practice",
    ]);
    expect(body.locale).toBe("en");
    const saved = { ...module, name: "Team skills" };
    await act(async () => {
        finish({ ok: true, status: 200, json: async () => saved });
    });
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(saved));
    expect(modalStore.closeModal).toHaveBeenCalledOnce();
});

it("keeps errors and entered values visible and releases loading after failure", async () => {
    vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
            ok: false,
            status: 503,
            json: async () => ({ error: "unavailable" }),
        }),
    );
    const onSaved = vi.fn();
    const { container } = render(
        <ModuleSettingsModal {...props} onSaved={onSaved} />,
    );
    fireEvent.submit(container.querySelector("form")!);
    await screen.findByRole("alert");
    expect(onSaved).not.toHaveBeenCalled();
    expect(modalStore.closeModal).not.toHaveBeenCalled();
    expect(modalStore.setModalOptions).toHaveBeenLastCalledWith(
        expect.objectContaining({
            confirmLoading: false,
            cancelDisabled: false,
        }),
    );
    expect(
        (screen.getByRole("textbox", { name: t.name }) as HTMLInputElement)
            .value,
    ).toBe(module.name);
});
