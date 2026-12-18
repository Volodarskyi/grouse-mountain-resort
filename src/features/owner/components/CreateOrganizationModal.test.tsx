// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
import CreateOrganizationModal from "./CreateOrganizationModal";
import UiModalRoot from "@/components/Ui/UiModals/UiModalRoot";
import modalStore, { type ModalPropsMap } from "@/store/reducers/modalStore";
import { getDictionary } from "@/i18n/getDictionary";

vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({ modalStore }),
}));
vi.mock("@/components/Ui/UiModals/ModalRegistry", () => ({
    MODAL_REGISTRY: {
        CREATE_ORGANIZATION: {
            defaultOptions: { confirmForm: "create-organization-form" },
        },
    },
    renderModalBody: (
        _type: unknown,
        props: ModalPropsMap["CREATE_ORGANIZATION"],
    ) => <CreateOrganizationModal {...props} />,
}));
const t = getDictionary("en").ownerDashboard;
const onCreated = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(URL, "createObjectURL", {
        configurable: true,
        value: vi.fn(() => "blob:logo-preview"),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
        configurable: true,
        value: vi.fn(),
    });
    const computed = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation((element) =>
        computed(element),
    );
    modalStore.openModal(
        "CREATE_ORGANIZATION",
        { locale: "en", onCreated },
        {
            title: t.createOrganization,
            confirmText: t.save,
            cancelText: t.cancel,
        },
    );
});
afterEach(() => {
    cleanup();
    modalStore.closeModal();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

it.each([false, true])(
    "prefills organization editing and saves a PATCH (replace logo: %s)",
    async (replaceLogo) => {
        const organization = {
            id: "a".repeat(24),
            name: "Existing Resort",
            slug: "existing-resort",
            defaultLocationSlug: "",
            status: "inactive" as const,
            logoUrl: "/assets/logo/existing.png",
        };
        modalStore.openModal(
            "CREATE_ORGANIZATION",
            { locale: "en", organization, onCreated },
            {
                title: t.editOrganization,
                confirmText: t.save,
                cancelText: t.cancel,
            },
        );
        const fetchMock = vi
            .fn()
            .mockResolvedValue({
                ok: true,
                json: async () => ({ saved: true }),
            });
        vi.stubGlobal("fetch", fetchMock);
    render(<UiModalRoot />);
        expect(screen.getByText(t.editOrganization)).toBeTruthy();
        expect(
            (screen.getByLabelText(t.organizationName) as HTMLInputElement)
                .value,
        ).toBe("Existing Resort");
        expect(
            document
                .querySelector(".create-organization-modal__preview img")
                ?.getAttribute("src"),
        ).toBe(organization.logoUrl);
        fireEvent.change(screen.getByLabelText(t.organizationName), {
            target: { value: "Renamed Resort" },
        });
        if (replaceLogo)
            fireEvent.change(screen.getByLabelText(t.changeLogo), {
                target: {
                    files: [
                        new File(["png"], "replacement.png", {
                            type: "image/png",
                        }),
                    ],
                },
            });
        fireEvent.click(screen.getByRole("button", { name: t.save }));
        await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
        const [url, request] = fetchMock.mock.calls[0];
        expect(url).toBe(`/api/owner/organizations/${organization.id}`);
        expect(request.method).toBe("PATCH");
        expect(request.body.get("name")).toBe("Renamed Resort");
        expect(request.body.has("logo")).toBe(replaceLogo);
        expect(request.body.has("slug")).toBe(false);
        expect(request.body.has("status")).toBe(false);
    },
);

it("creates from the shared footer with name and selected logo, closes and refreshes", async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => ({ saved: true }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<UiModalRoot />);
    expect(screen.getByText(t.createOrganization)).toBeTruthy();
    expect(screen.queryByLabelText(t.slug)).toBeNull();
    expect(screen.queryByLabelText(t.status)).toBeNull();
    fireEvent.change(screen.getByLabelText(t.organizationName), {
        target: { value: "  New Resort  " },
    });
    const file = new File(["png"], "logo.png", { type: "image/png" });
    fireEvent.change(screen.getByLabelText(t.addLogo), {
        target: { files: [file] },
    });
    fireEvent.click(screen.getByRole("button", { name: t.save }));
    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    const [url, request] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/owner/organizations");
    expect(request.method).toBe("POST");
    expect(request.body.get("name")).toBe("New Resort");
    expect(request.body.get("logo").name).toBe("logo.png");
    expect(modalStore.isOpen).toBe(false);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:logo-preview");
});

it("keeps validation and server errors in the modal so the user can retry", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: "duplicate" }),
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<UiModalRoot />);
    fireEvent.change(screen.getByLabelText(t.organizationName), {
        target: { value: "   " },
    });
    fireEvent.click(screen.getByRole("button", { name: t.save }));
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(t.organizationName), {
        target: { value: "Resort" },
    });
    fireEvent.click(screen.getByRole("button", { name: t.save }));
    await waitFor(() =>
        expect(screen.getByRole("alert").textContent).toContain(
            t.errors.duplicate,
        ),
    );
    expect(modalStore.isOpen).toBe(true);
    expect(
        (screen.getByRole("button", { name: t.save }) as HTMLButtonElement)
            .disabled,
    ).toBe(false);
    expect(onCreated).not.toHaveBeenCalled();
});

it("cancels without saving and blocks duplicate submissions while saving", async () => {
    let resolveRequest!: (value: unknown) => void;
    const fetchMock = vi.fn(
        () =>
            new Promise((resolve) => {
                resolveRequest = resolve;
            }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<UiModalRoot />);
    fireEvent.change(screen.getByLabelText(t.organizationName), {
        target: { value: "Resort" },
    });
    const form = document.getElementById("create-organization-form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(
        (screen.getByRole("button", { name: t.cancel }) as HTMLButtonElement)
            .disabled,
    ).toBe(true);
    resolveRequest({ ok: false, json: async () => ({ error: "unavailable" }) });
    await waitFor(() =>
        expect(
            (
                screen.getByRole("button", {
                    name: t.cancel,
                }) as HTMLButtonElement
            ).disabled,
        ).toBe(false),
    );
    fireEvent.click(screen.getByRole("button", { name: t.cancel }));
    expect(modalStore.isOpen).toBe(false);
    expect(onCreated).not.toHaveBeenCalled();
});
