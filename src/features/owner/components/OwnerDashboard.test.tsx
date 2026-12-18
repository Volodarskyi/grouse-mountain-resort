// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
import { OwnerDashboard } from "./OwnerDashboard";
import { OrganizationManagement } from "./OrganizationManagement";
import { organizationSummaries } from "../lib/organizationManagement";
import { getDictionary } from "@/i18n/getDictionary";
import type { OwnerData } from "../model/ownerTypes";

const { openModal } = vi.hoisted(() => ({ openModal: vi.fn() }));
vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({ modalStore: { openModal } }),
}));
const t = getDictionary("en").ownerDashboard;
const org = "a".repeat(24),
    department = "b".repeat(24),
    boss = "c".repeat(24);
const data: OwnerData = {
    canManageStructure: true,
    organizations: [
        {
            id: org,
            name: "Resort",
            slug: "resort",
            status: "active",
            defaultLocationSlug: "",
        },
    ],
    departments: [{ id: department, name: "Accounting", organizationId: org }],
    groups: [],
    locations: [],
    users: [
        {
            id: boss,
            firstName: "Alex",
            secondName: "Manager",
            email: "manager@example.com",
            jobTitle: "Accounting manager",
            accessLevel: "employee",
            organizationId: org,
            departmentId: department,
            managerId: "",
            groupIds: [],
            locationIds: [],
            status: "active",
            isOwner: false,
        },
    ],
};

beforeEach(() => {
    openModal.mockReset();
    window.matchMedia = vi.fn().mockImplementation(() => ({
        matches: false,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
    }));
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
        window.setTimeout(() => callback(performance.now()), 16),
    );
    vi.stubGlobal("cancelAnimationFrame", (id: number) =>
        window.clearTimeout(id),
    );
    Element.prototype.scrollIntoView = vi.fn();
    const computedStyle = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation((element) =>
        computedStyle(element),
    );
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

it("adds a subordinate in the selected department with Job title and optional memberships", async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({
            ok: true,
            status: 201,
            json: async () => ({ created: true, invitationSent: true }),
        })
        .mockResolvedValueOnce({ ok: true, json: async () => data });
    vi.stubGlobal("fetch", fetchMock);
    render(
        <OrganizationManagement
            initialData={data}
            actor={{
                id: "owner",
                email: "owner@example.com",
                firstName: "Owner",
                secondName: "Account",
                accessLevel: "super_admin",
                organizationId: "",
                locations: [],
            }}
            labels={t}
            locale="en"
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: t.addSubordinate }));
    fireEvent.change(screen.getByLabelText(t.firstName), {
        target: { value: "Sam" },
    });
    fireEvent.change(screen.getByLabelText(t.secondName), {
        target: { value: "Accountant" },
    });
    fireEvent.change(screen.getByLabelText(t.email), {
        target: { value: "sam@example.com" },
    });
    fireEvent.change(screen.getByLabelText(t.jobTitle), {
        target: { value: "Accountant" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create And Invite/i }));
    await waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith(
            "/api/owner/users",
            expect.anything(),
        ),
    );
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.profile).toMatchObject({
        organizationId: org,
        departmentId: department,
        managerId: boss,
        jobTitle: "Accountant",
        groupIds: [],
        locationIds: [],
    });
    expect(body.profile).not.toHaveProperty("role");
    expect(body.profile).not.toHaveProperty("password");
    expect(fetchMock).toHaveBeenCalledWith("/api/org/resort/management", {
        cache: "no-store",
    });
});

it("shows organization summaries with accessible row actions and saves edits through the existing API", async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({
            ok: true,
            json: async () => ({ saved: true }),
        })
        .mockResolvedValueOnce({ ok: true, json: async () => data });
    vi.stubGlobal("fetch", fetchMock);
    render(
        <OwnerDashboard
            initialOrganizations={organizationSummaries(data)}
            actor={{
                id: "owner",
                email: "owner@example.com",
                firstName: "Owner",
                secondName: "Account",
                accessLevel: "super_admin",
                organizationId: "",
                locations: [],
            }}
            labels={t}
            locale="en"
        />,
    );
    expect(
        screen.getAllByRole("columnheader").map((header) => header.textContent),
    ).toEqual([
        t.name,
        t.status,
        t.employeeCount,
        t.departmentCount,
        t.actions,
    ]);
    expect(
        screen.getByRole("link", { name: t.manage }).getAttribute("href"),
    ).toBe("/owner/organizations/resort?lang=en");
    expect(screen.queryByRole("button", { name: t.addEmployee })).toBeNull();
    expect(screen.queryByRole("button", { name: t.addDepartment })).toBeNull();
    expect(screen.queryByRole("button", { name: t.addUser })).toBeNull();
    expect(screen.queryByText("Accounting manager")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: `${t.edit}: Resort` }));
    expect((screen.getByLabelText(t.name) as HTMLInputElement).value).toBe(
        "Resort",
    );
    expect((screen.getByLabelText(t.slug) as HTMLInputElement).disabled).toBe(
        true,
    );
    fireEvent.change(screen.getByLabelText(t.name), {
        target: { value: "Updated Resort" },
    });
    fireEvent.click(screen.getByRole("button", { name: t.save }));
    await waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith(
            `/api/owner/organizations/${org}`,
            {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: "Updated Resort",
                    slug: "resort",
                    status: "active",
                }),
            },
        ),
    );
    await waitFor(() =>
        expect(screen.queryByRole("button", { name: t.save })).toBeNull(),
    );

    fireEvent.click(
        screen.getByRole("button", { name: `${t.delete}: Resort` }),
    );
    expect(fetchMock).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ method: "DELETE" }),
    );
    expect(openModal).toHaveBeenCalledWith(
        "CONFIRM_ACTION",
        {
            message: t.confirmDelete,
            details: `Resort. ${t.deleteOrgHint}`,
        },
        expect.objectContaining({
            confirmText: t.delete,
            onConfirm: expect.any(Function),
        }),
    );
    fetchMock
        .mockResolvedValueOnce({
            ok: true,
            json: async () => ({ deleted: true }),
        })
        .mockResolvedValueOnce({
            ok: true,
            json: async () => ({ ...data, organizations: [] }),
        });
    openModal.mock.calls[0][2].onConfirm();
    await waitFor(() =>
        expect(fetchMock).toHaveBeenCalledWith(
            `/api/owner/organizations/${org}`,
            {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
            },
        ),
    );
    await waitFor(() =>
        expect(screen.queryByRole("link", { name: t.manage })).toBeNull(),
    );
});
