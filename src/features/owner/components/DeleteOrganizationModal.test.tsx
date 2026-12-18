// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
import DeleteOrganizationModal from "./DeleteOrganizationModal";
import UiModalRoot from "@/components/Ui/UiModals/UiModalRoot";
import modalStore, { type ModalPropsMap } from "@/store/reducers/modalStore";
import { getDictionary } from "@/i18n/getDictionary";

vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({ modalStore }),
}));
vi.mock("@/components/Ui/UiModals/ModalRegistry", () => ({
    MODAL_REGISTRY: {
        DELETE_ORGANIZATION: {
            defaultOptions: { confirmForm: "delete-organization-form" },
        },
    },
    renderModalBody: (
        _type: unknown,
        props: ModalPropsMap["DELETE_ORGANIZATION"],
    ) => <DeleteOrganizationModal {...props} />,
}));
const t = getDictionary("en").ownerDashboard;
const onChanged = vi.fn();
const organization = {
    id: "a".repeat(24),
    name: "Resort",
    slug: "resort",
    defaultLocationSlug: "",
    status: "active" as const,
};

beforeEach(() => {
    vi.clearAllMocks();
    const computed = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation((element) =>
        computed(element),
    );
    modalStore.openModal(
        "DELETE_ORGANIZATION",
        { locale: "en", organization, onChanged },
        {
            title: t.deleteOrganization,
            cancelText: t.cancel,
            confirmText: t.makeInactive,
        },
    );
});
afterEach(() => {
    cleanup();
    modalStore.closeModal();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});
function chooseDelete() {
    fireEvent.click(
        screen.getByRole("radio", { name: new RegExp(t.deletePermanently) }),
    );
}

it("offers deactivation by default and preserves organization data", async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => ({ saved: true }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<UiModalRoot />);
    expect(screen.queryByLabelText(t.deletionKey)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.makeInactive }));
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith("inactive"));
    expect(fetchMock).toHaveBeenCalledWith(
        `/api/owner/organizations/${organization.id}`,
        {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "inactive" }),
        },
    );
    expect(modalStore.isOpen).toBe(false);
});

it("requires an entered key before sending a permanent deletion request", async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => ({ deleted: true }) });
    vi.stubGlobal("fetch", fetchMock);
    render(<UiModalRoot />);
    chooseDelete();
    fireEvent.submit(document.getElementById("delete-organization-form")!);
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(t.deletionKey), {
        target: { value: "entered-test-key" },
    });
    fireEvent.click(screen.getByRole("button", { name: t.deletePermanently }));
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith("deleted"));
    expect(fetchMock).toHaveBeenCalledWith(
        `/api/owner/organizations/${organization.id}`,
        {
            method: "DELETE",
            headers: { "x-email-test-key": "entered-test-key" },
        },
    );
});

it("keeps a wrong-key error in the dialog and allows correction or deactivation", async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue({
            ok: false,
            json: async () => ({ error: "invalidDeletionKey" }),
        });
    vi.stubGlobal("fetch", fetchMock);
    render(<UiModalRoot />);
    chooseDelete();
    fireEvent.change(screen.getByLabelText(t.deletionKey), {
        target: { value: "wrong-key" },
    });
    fireEvent.click(screen.getByRole("button", { name: t.deletePermanently }));
    await waitFor(() =>
        expect(screen.getByRole("alert").textContent).toContain(
            t.errors.invalidDeletionKey,
        ),
    );
    expect(modalStore.isOpen).toBe(true);
    expect(onChanged).not.toHaveBeenCalled();
    fireEvent.click(
        screen.getByRole("radio", { name: new RegExp(t.makeInactive) }),
    );
    expect(screen.queryByLabelText(t.deletionKey)).toBeNull();
    chooseDelete();
    expect(
        (screen.getByLabelText(t.deletionKey) as HTMLInputElement).value,
    ).toBe("");
});

it("cancels without a request", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<UiModalRoot />);
    fireEvent.click(screen.getByRole("button", { name: t.cancel }));
    expect(modalStore.isOpen).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
});
