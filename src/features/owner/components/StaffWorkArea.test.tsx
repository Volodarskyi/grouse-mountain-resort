// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
    within,
} from "@testing-library/react";
import { StaffExplorer } from "@/features/staff/components/StaffExplorer";
import type { StaffData } from "@/features/staff/model/staffTypes";

const { openModal } = vi.hoisted(() => ({ openModal: vi.fn() }));
vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({ modalStore: { openModal } }),
}));

const data: StaffData = {
    organization: { id: "org", slug: "resort", name: "Resort" },
    actor: {
        id: "owner",
        organizationId: "org",
        superAdmin: true,
        role: "",
        scopeId: "",
    },
    departments: [
        {
            id: "food",
            name: "Food & Beverage",
            parentId: "",
            catalogId: "food",
            groupId: "",
        },
        {
            id: "kitchen",
            name: "Kitchen",
            parentId: "food",
            catalogId: "kitchen",
            groupId: "",
        },
    ],
    employees: [
        {
            id: "chef",
            firstName: "Sam",
            secondName: "Cook",
            jobTitle: "Executive Chef",
            jobTitleId: "chef",
            departmentId: "kitchen",
            managerId: "",
            email: "sam@example.com",
            groupIds: [],
            locationIds: [],
            status: "active",
            staffAdminRole: "",
            staffAdminScopeId: "",
        },
        {
            id: "cook",
            firstName: "Alex",
            secondName: "Cook",
            jobTitle: "First Cook",
            jobTitleId: "cook",
            departmentId: "kitchen",
            managerId: "chef",
            email: "alex@example.com",
            groupIds: [],
            locationIds: [],
            status: "active",
            staffAdminRole: "",
            staffAdminScopeId: "",
        },
    ],
    catalog: [],
    jobTitles: [],
    groups: [],
    locations: [],
};

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

it("keeps every department action connected to the existing modal and parent", () => {
    render(
        <StaffExplorer
            organizationSlug="resort"
            locale="en"
            initialData={data}
            workArea
        />,
    );
    const cases = [
        ["Add Subdepartment", "department", "", "food"],
        ["Add Employee", "employee", "", "food"],
        ["Edit", "department", "food", ""],
        ["Delete", "deleteDepartment", "food", ""],
    ];
    for (const [name, kind, recordId, parentId] of cases) {
        fireEvent.click(screen.getByRole("button", { name }));
        expect(openModal).toHaveBeenLastCalledWith(
            "STAFF_EDITOR",
            expect.objectContaining({ kind, recordId, parentId }),
            expect.any(Object),
        );
    }
    expect(
        screen
            .getByRole("button", { name: "Food & Beverage" })
            .getAttribute("aria-expanded"),
    ).toBe("false");
});

it("expands nested departments and preserves real employee links and reporting order", () => {
    const { container } = render(
        <StaffExplorer
            organizationSlug="resort"
            locale="en"
            initialData={data}
            workArea
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Food & Beverage" }));
    fireEvent.click(screen.getByRole("button", { name: "Kitchen" }));
    const kitchen = screen.getByRole("region", { name: "Kitchen" });
    expect(
        within(kitchen)
            .getByRole("link", { name: "Sam Cook, Executive Chef" })
            .getAttribute("href"),
    ).toBe("/org/resort/staff/chef?lang=en");
    expect(
        within(kitchen)
            .getByRole("link", { name: "Alex Cook, First Cook" })
            .getAttribute("href"),
    ).toBe("/org/resort/staff/cook?lang=en");
    expect(
        container.querySelector(
            ".staff-work-area__reports .staff-work-area__name",
        )?.textContent,
    ).toBe("Alex Cook");
    fireEvent.click(screen.getByRole("button", { name: "Food & Beverage" }));
    expect(screen.queryByRole("region", { name: "Kitchen" })).toBeNull();
});

it("preserves read-only permissions and localized action names", () => {
    render(
        <StaffExplorer
            organizationSlug="resort"
            locale="fr"
            initialData={{
                ...data,
                actor: { ...data.actor, id: "viewer", superAdmin: false },
            }}
            workArea
        />,
    );
    expect(
        screen.queryByRole("button", { name: "Ajouter Un Employé" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Modifier" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Supprimer" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Food & Beverage" }));
    expect(screen.getByRole("button", { name: "Kitchen" })).toBeTruthy();
});
