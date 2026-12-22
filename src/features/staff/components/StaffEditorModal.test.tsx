// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
    within,
    waitFor,
} from "@testing-library/react";
import StaffEditorModal from "./StaffEditorModal";
import { StaffExplorer } from "./StaffExplorer";
import type { StaffData } from "../model/staffTypes";
const m = vi.hoisted(() => ({
    options: vi.fn(),
    close: vi.fn(),
    open: vi.fn(),
}));
vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({
        modalStore: {
            activeModal: "STAFF_EDITOR",
            setModalOptions: m.options,
            closeModal: m.close,
            openModal: m.open,
        },
    }),
}));
const org = "a".repeat(24),
    dept = "b".repeat(24),
    employeeId = "c".repeat(24),
    titleId = "d".repeat(24);
const data: StaffData = {
    organization: { id: org, slug: "resort", name: "Resort" },
    actor: {
        id: "admin",
        organizationId: org,
        superAdmin: true,
        role: "",
        scopeId: "",
    },
    departments: [
        {
            id: dept,
            parentId: "",
            groupId: "",
            catalogId: "kitchen",
            name: "Kitchen",
        },
    ],
    employees: [
        {
            id: employeeId,
            firstName: "Sam",
            secondName: "Cook",
            email: "sam@example.com",
            jobTitleId: titleId,
            jobTitle: "Chef",
            departmentId: dept,
            managerId: "",
            groupIds: [],
            locationIds: [],
            staffAdminRole: "",
            staffAdminScopeId: "",
            status: "pending",
        },
    ],
    catalog: [{ id: "kitchen", parentId: "", name: "Kitchen" }],
    jobTitles: [{ id: titleId, name: "Chef" }],
    groups: [],
    locations: [],
};
beforeEach(() => {
    vi.resetAllMocks();
    window.matchMedia = vi.fn().mockImplementation(() => ({
        matches: false,
        addListener() {},
        removeListener() {},
        addEventListener() {},
        removeEventListener() {},
    }));
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        },
    );
    const style = window.getComputedStyle;
    vi.spyOn(window, "getComputedStyle").mockImplementation((element) =>
        style(element),
    );
});
afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});
it("saves the employee's catalog position without sending display fields or credentials", async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => ({ data }) });
    vi.stubGlobal("fetch", fetchMock);
    const saved = vi.fn();
    render(
        <StaffEditorModal
            locale="en"
            data={data}
            kind="employee"
            recordId={employeeId}
            onSaved={saved}
        />,
    );
    fireEvent.submit(document.getElementById("staff-editor-form")!);
    await waitFor(() => expect(saved).toHaveBeenCalledWith(data));
    const input = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(input).toMatchObject({
        kind: "employee",
        id: employeeId,
        jobTitleId: titleId,
        departmentId: dept,
        staffAdminRole: "",
    });
    expect(input).not.toHaveProperty("jobTitle");
    expect(input).not.toHaveProperty("password");
    expect(input).not.toHaveProperty("accessLevel");
    expect(m.options).toHaveBeenCalledWith(
        expect.objectContaining({ confirmLoading: true }),
    );
    expect(m.close).toHaveBeenCalledOnce();
});
it("keeps the dialog open and shows server authorization errors", async () => {
    vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
            ok: false,
            json: async () => ({ error: "forbidden" }),
        }),
    );
    render(
        <StaffEditorModal
            locale="en"
            data={data}
            kind="deleteEmployee"
            recordId={employeeId}
            onSaved={vi.fn()}
        />,
    );
    fireEvent.submit(document.getElementById("staff-editor-form")!);
    expect((await screen.findByRole("alert")).textContent).toContain(
        "outside your administration scope",
    );
    expect(m.close).not.toHaveBeenCalled();
    expect(m.options).toHaveBeenCalledWith(
        expect.objectContaining({ confirmLoading: false }),
    );
});
it("opens employee pages from folders and shows full names and positions", () => {
    render(
        <StaffExplorer
            organizationSlug="resort"
            locale="en"
            initialData={data}
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Kitchen/ }));
    const link = screen.getByRole("link", { name: /Sam Cook, Chef/ });
    expect(link.getAttribute("href")).toBe(
        `/org/resort/staff/${employeeId}?lang=en`,
    );
});
it("shows an ordinary employee's profile without administration controls", () => {
    render(
        <StaffExplorer
            organizationSlug="resort"
            locale="en"
            employeeId={employeeId}
            initialData={{
                ...data,
                actor: { ...data.actor, id: employeeId, superAdmin: false },
            }}
        />,
    );
    expect(screen.getByText("Chef")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
});

it("expands subdepartments in place and passes the selected parent to add actions", () => {
    const childId = "e".repeat(24);
    render(
        <StaffExplorer
            organizationSlug="resort"
            locale="en"
            initialData={{
                ...data,
                departments: [
                    ...data.departments,
                    {
                        id: childId,
                        parentId: dept,
                        groupId: "",
                        catalogId: "bakery",
                        name: "Bakery",
                    },
                ],
            }}
        />,
    );
    const kitchen = screen.getByRole("button", { name: "Kitchen" });
    expect(kitchen.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Bakery" })).toBeNull();
    fireEvent.click(kitchen);
    expect(kitchen.getAttribute("aria-expanded")).toBe("true");
    const bakery = screen.getByRole("button", { name: "Bakery" });
    fireEvent.click(bakery);
    const region = screen.getByRole("region", { name: "Bakery" });
    fireEvent.click(
        within(region).getByRole("button", { name: "Add Subdepartment" }),
    );
    expect(m.open).toHaveBeenCalledWith(
        "STAFF_EDITOR",
        expect.objectContaining({ kind: "department", parentId: childId }),
        expect.anything(),
    );
    fireEvent.click(kitchen);
    expect(screen.queryByRole("button", { name: "Bakery" })).toBeNull();
    expect(screen.queryByRole("link", { name: /Sam Cook/ })).toBeNull();
    fireEvent.click(kitchen);
    expect(
        screen
            .getByRole("button", { name: "Bakery" })
            .getAttribute("aria-expanded"),
    ).toBe("true");
});

it("draws reporting branches with circular initial avatars and employee profile links", () => {
    const reportId = "f".repeat(24);
    render(
        <StaffExplorer
            organizationSlug="resort"
            locale="en"
            initialData={{
                ...data,
                employees: [
                    ...data.employees,
                    {
                        ...data.employees[0],
                        id: reportId,
                        firstName: "Alex",
                        secondName: "Baker",
                        jobTitle: "Baker",
                        managerId: employeeId,
                    },
                ],
            }}
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Kitchen" }));
    const manager = screen.getByRole("link", { name: "Sam Cook, Chef" });
    const report = screen.getByRole("link", { name: "Alex Baker, Baker" });
    const branch = manager.closest("li")!;
    expect(
        branch.querySelector(".staff-hierarchy__children")?.contains(report),
    ).toBe(true);
    expect(manager.querySelector(".staff-hierarchy__avatar")?.textContent).toBe(
        "SC",
    );
    expect(report.getAttribute("href")).toBe(
        `/org/resort/staff/${reportId}?lang=en`,
    );
});

it("keeps a new subdepartment attached to the parent it was added from", async () => {
    const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => ({ data }) });
    vi.stubGlobal("fetch", fetchMock);
    render(
        <StaffEditorModal
            locale="en"
            data={{
                ...data,
                catalog: [
                    ...data.catalog,
                    { id: "bakery", name: "Bakery", parentId: "kitchen" },
                ],
            }}
            kind="department"
            parentId={dept}
            onSaved={vi.fn()}
        />,
    );
    const parent = screen.getByRole("combobox", {
        name: "Parent department",
    }) as HTMLInputElement;
    expect(parent.disabled).toBe(true);
    fireEvent.mouseDown(
        screen.getByRole("combobox", { name: "Department catalog" }),
    );
    fireEvent.click(await screen.findByText("Kitchen / Bakery"));
    fireEvent.submit(document.getElementById("staff-editor-form")!);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
        kind: "department",
        catalogId: "bakery",
        parentId: dept,
    });
});

it("renders a saved subdepartment inside its parent accordion", () => {
    const childId = "e".repeat(24);
    render(
        <StaffExplorer
            organizationSlug="resort"
            locale="en"
            initialData={data}
        />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Kitchen" }));
    fireEvent.click(screen.getByRole("button", { name: "Add Subdepartment" }));
    const props = m.open.mock.calls[0][1];
    expect(props.parentId).toBe(dept);
    expect(m.open.mock.calls[0][2].title).toBe("Add Subdepartment");
    act(() =>
        props.onSaved({
            ...data,
            departments: [
                ...data.departments,
                {
                    id: childId,
                    name: "Bakery",
                    catalogId: "bakery",
                    parentId: dept,
                    groupId: "",
                },
            ],
        }),
    );
    const region = screen.getByRole("region", { name: "Kitchen" });
    expect(within(region).getByRole("button", { name: "Bakery" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Kitchen" }));
    expect(screen.queryByRole("button", { name: "Bakery" })).toBeNull();
});

it("nests the screenshot's previously saved Kitchen root inside Food and Beverage", () => {
    const foodId = "f".repeat(24);
    render(
        <StaffExplorer
            organizationSlug="resort"
            locale="en"
            initialData={{
                ...data,
                catalog: [
                    {
                        id: "food_and_beverage",
                        parentId: "",
                        name: "Food and Beverage",
                    },
                    {
                        id: "kitchen",
                        parentId: "food_and_beverage",
                        name: "Kitchen",
                    },
                ],
                departments: [
                    {
                        id: foodId,
                        name: "Food and Beverage",
                        catalogId: "",
                        parentId: "",
                        groupId: "",
                    },
                    { ...data.departments[0], catalogId: "", parentId: "" },
                ],
            }}
        />,
    );
    expect(screen.queryByRole("button", { name: "Kitchen" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Food and Beverage" }));
    expect(
        within(
            screen.getByRole("region", { name: "Food and Beverage" }),
        ).getByRole("button", { name: "Kitchen" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Food and Beverage" }));
    expect(screen.queryByRole("button", { name: "Kitchen" })).toBeNull();
});

it("selects the catalog parent automatically when adding Kitchen from the top-level action", async () => {
    const foodId = "f".repeat(24);
    const fetchMock = vi
        .fn()
        .mockResolvedValue({ ok: true, json: async () => ({ data }) });
    vi.stubGlobal("fetch", fetchMock);
    render(
        <StaffEditorModal
            locale="en"
            kind="department"
            onSaved={vi.fn()}
            data={{
                ...data,
                catalog: [
                    {
                        id: "food_and_beverage",
                        parentId: "",
                        name: "Food and Beverage",
                    },
                    {
                        id: "kitchen",
                        parentId: "food_and_beverage",
                        name: "Kitchen",
                    },
                ],
                departments: [
                    {
                        id: foodId,
                        name: "Food and Beverage",
                        catalogId: "food_and_beverage",
                        parentId: "",
                        groupId: "",
                    },
                ],
            }}
        />,
    );
    fireEvent.mouseDown(
        screen.getByRole("combobox", { name: "Department catalog" }),
    );
    fireEvent.click(await screen.findByText("Food and Beverage / Kitchen"));
    await waitFor(() =>
        expect(
            (
                screen.getByRole("combobox", {
                    name: "Parent department",
                }) as HTMLInputElement
            ).disabled,
        ).toBe(true),
    );
    fireEvent.submit(document.getElementById("staff-editor-form")!);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
        catalogId: "kitchen",
        parentId: foodId,
    });
});
