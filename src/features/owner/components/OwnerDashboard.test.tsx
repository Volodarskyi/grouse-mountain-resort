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

it("opens the Staff folder explorer from organization departments", async () => {
    const staff = {
        organization: { id: org, slug: "resort", name: "Resort" },
        actor: {
            id: "owner",
            organizationId: org,
            superAdmin: true,
            role: "",
            scopeId: "",
        },
        departments: [
            {
                id: department,
                name: "Accounting",
                parentId: "",
                groupId: "",
                catalogId: "accounting",
            },
        ],
        employees: [],
        catalog: [],
        jobTitles: [],
        groups: [],
        locations: [],
    };
    const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => staff });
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
    fireEvent.click(screen.getByRole("button", { name: t.departmentCount }));
    fireEvent.click(await screen.findByRole("button", { name: /Accounting/ }));
    fireEvent.click(
        screen.getByRole("button", {
            name: getDictionary("en").staff.addEmployee,
        }),
    );
    expect(openModal).toHaveBeenCalledWith(
        "STAFF_EDITOR",
        expect.objectContaining({ kind: "employee", parentId: department }),
        expect.anything(),
    );
    expect(fetchMock).toHaveBeenCalledWith(
        "/api/org/resort/staff",
        expect.objectContaining({ cache: "no-store" }),
    );
});

it("shows Users as a reporting chart with employee cards instead of a table", () => {
    const report = {
        ...data.users[0],
        id: "d".repeat(24),
        firstName: "Sam",
        secondName: "Accountant",
        jobTitle: "Accountant",
        managerId: boss,
    };
    render(
        <OrganizationManagement
            initialData={{ ...data, users: [...data.users, report] }}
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
    expect(screen.queryByRole("table")).toBeNull();
    const manager = screen.getByRole("link", {
        name: "Alex Manager, Accounting manager",
    });
    const employee = screen.getByRole("link", {
        name: "Sam Accountant, Accountant",
    });
    expect(
        manager
            .closest("li")
            ?.querySelector(".staff-hierarchy__children")
            ?.contains(employee),
    ).toBe(true);
    expect(employee.getAttribute("href")).toBe(
        `/org/resort/staff/${report.id}?lang=en`,
    );
});

it("opens prefilled organization editing in the shared modal and refreshes after saving", async () => {
    const fetchMock = vi
        .fn()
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
        t.employeeCount,
        t.departmentCount,
        t.locationCount,
        t.actions,
    ]);
    expect(screen.getByRole("heading", { name: t.organizations })).toBeTruthy();
    const navigation = screen.getByRole("navigation", {
        name: t.ownerNavigation,
    });
    expect(navigation.querySelectorAll("button")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: t.catalogs }));
    expect(screen.getByRole("heading", { name: t.catalogs })).toBeTruthy();
    expect(
        screen.getByRole("heading", {
            name: t.catalogTitles.organizationTypes,
        }),
    ).toBeTruthy();
    expect(
        screen.getByRole("heading", { name: t.catalogTitles.locationTypes }),
    ).toBeTruthy();
    expect(
        screen.getByRole("heading", { name: t.catalogTitles.departments }),
    ).toBeTruthy();
    expect(
        screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toEqual([
        "/owner/catalogs/organization-types?lang=en",
        "/owner/catalogs/location-types?lang=en",
        "/owner/catalogs/departments?lang=en",
        "/owner/catalogs/job-titles?lang=en",
        "/owner/catalogs/roles?lang=en",
        "/owner/catalogs/ingredients?lang=en",
        "/owner/catalogs/modules?lang=en",
    ]);
    expect(screen.queryByRole("table")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.organizations }));
    expect(
        screen
            .getByRole("button", { name: t.organizations })
            .getAttribute("aria-current"),
    ).toBe("page");
    expect(
        screen.getByRole("link", { name: t.manage }).getAttribute("href"),
    ).toBe("/owner/organizations/resort?lang=en");
    expect(
        screen
            .getByRole("link", {
                name: new RegExp(t.organizationSettings, "i"),
            })
            .getAttribute("href"),
    ).toBe("/owner/organizations/resort/settings?lang=en");
    expect(screen.queryByRole("button", { name: t.addEmployee })).toBeNull();
    expect(screen.queryByRole("button", { name: t.addDepartment })).toBeNull();
    expect(screen.queryByRole("button", { name: t.addUser })).toBeNull();
    expect(screen.queryByText("Accounting manager")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: t.addOrganization }));
    expect(openModal).toHaveBeenCalledWith(
        "CREATE_ORGANIZATION",
        {
            locale: "en",
            onCreated: expect.any(Function),
        },
        {
            title: t.createOrganization,
            cancelText: t.cancel,
            confirmText: t.save,
        },
    );
    expect(screen.queryByLabelText(t.name)).toBeNull();
    openModal.mockClear();

    fireEvent.click(screen.getByRole("button", { name: `${t.edit}: Resort` }));
    expect(openModal).toHaveBeenCalledWith(
        "CREATE_ORGANIZATION",
        {
            locale: "en",
            organization: expect.objectContaining({
                id: org,
                name: "Resort",
                slug: "resort",
            }),
            onCreated: expect.any(Function),
        },
        {
            title: t.editOrganization,
            cancelText: t.cancel,
            confirmText: t.save,
        },
    );
    expect(screen.queryByLabelText(t.name)).toBeNull();
    await openModal.mock.calls[0][1].onCreated();
    expect(fetchMock).toHaveBeenCalledWith("/api/owner/dashboard", {
        cache: "no-store",
    });
    openModal.mockClear();

    fireEvent.click(
        screen.getByRole("button", { name: `${t.delete}: Resort` }),
    );
    expect(fetchMock).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ method: "DELETE" }),
    );
    expect(openModal).toHaveBeenCalledWith(
        "DELETE_ORGANIZATION",
        {
            locale: "en",
            organization: expect.objectContaining({ id: org }),
            onChanged: expect.any(Function),
        },
        {
            title: t.deleteOrganization,
            cancelText: t.cancel,
            confirmText: t.makeInactive,
        },
    );
    fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...data, organizations: [] }),
    });
    await openModal.mock.calls[0][1].onChanged("deleted");
    await waitFor(() =>
        expect(screen.queryByRole("link", { name: t.manage })).toBeNull(),
    );
});

it("shows the location count and updates it when fresh server data arrives", () => {
    const initial = organizationSummaries(data);
    const actor = {
        id: "owner",
        email: "owner@example.com",
        firstName: "Owner",
        secondName: "Account",
        accessLevel: "super_admin" as const,
        organizationId: "",
        locations: [],
    };
    const { rerender } = render(
        <OwnerDashboard
            initialOrganizations={initial}
            actor={actor}
            labels={t}
            locale="en"
        />,
    );
    const locationText = () =>
        screen
            .getByRole("link", { name: t.manage })
            .closest("tr")!
            .querySelectorAll("td")[3].textContent;
    expect(locationText()).toBe("0");
    rerender(
        <OwnerDashboard
            initialOrganizations={initial.map((row) => ({
                ...row,
                locationCount: 4,
            }))}
            actor={actor}
            labels={t}
            locale="en"
        />,
    );
    expect(locationText()).toBe("4");
});

it("switches independent management workspaces and removes organization actions", () => {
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
    expect(
        screen.queryByRole("button", { name: t.editOrganization }),
    ).toBeNull();
    expect(screen.queryByText(t.structure)).toBeNull();
    expect(screen.getByRole("button", { name: t.addUser })).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.addDepartment })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.groups }));
    expect(screen.getByRole("button", { name: t.addGroup })).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.addUser })).toBeNull();
    expect(screen.queryByRole("button", { name: t.addLocation })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.locationCount }));
    expect(screen.getByRole("button", { name: t.addLocation })).toBeTruthy();
    expect(screen.queryByRole("button", { name: t.addGroup })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: t.managementReports }));
    expect(screen.getByText(t.managementComingSoon)).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
});

it("renders only supplied section capabilities and their workspaces", () => {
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
            availableSections={["reports"]}
        />,
    );
    expect(screen.queryByRole("button", { name: t.users })).toBeNull();
    expect(
        screen.queryByRole("button", { name: t.departmentCount }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: t.addUser })).toBeNull();
    expect(
        screen
            .getByRole("button", { name: t.managementReports })
            .getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.getByText(t.managementComingSoon)).toBeTruthy();
});
