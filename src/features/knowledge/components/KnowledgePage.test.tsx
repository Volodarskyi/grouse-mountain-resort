// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
import { KnowledgePage } from "./KnowledgePage";
import type { KnowledgeData } from "../model/knowledgeTypes";
import { getDictionary } from "@/i18n/getDictionary";

const modal = vi.hoisted(() => ({ openModal: vi.fn() }));
vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({ modalStore: modal }),
}));
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});

const employeeId = "a".repeat(24);
const data: KnowledgeData = {
    canManage: true,
    employees: [
        { id: employeeId, name: "Alex Taylor", departmentId: "kitchen" },
        { id: "b".repeat(24), name: "Sam Lee", departmentId: "service" },
    ],
    departments: [
        { id: "kitchen", name: "Kitchen" },
        { id: "service", name: "Service" },
    ],
    recipes: [
        {
            code: "BURGER",
            name: "Burger",
            videoUrl: "https://youtu.be/dQw4w9WgXcQ",
        },
    ],
    own: [],
    assigned: [],
};
const labels = getDictionary("en").knowledge;
const props = {
    initialData: data,
    labels,
    apiPath: "/api/knowledge",
    knowledgeHref: "/org/resort/location/cafe/skills/knowledge?lang=en",
};

it("uses the shared footer to link managers to a separate Manage page", () => {
    render(<KnowledgePage {...props} />);
    expect(screen.queryByLabelText(labels.employee)).toBeNull();
    const link = screen.getByRole("link", { name: labels.manage });
    expect(link.getAttribute("href")).toBe(
        "/org/resort/location/cafe/skills/knowledge/manage?lang=en",
    );
    expect(link.closest("footer")?.classList.contains("app-footer")).toBe(true);
});

it("does not show management controls to an employee without direct reports", () => {
    render(
        <KnowledgePage
            {...props}
            initialData={{
                ...data,
                canManage: false,
                employees: [],
                departments: [],
            }}
        />,
    );
    expect(screen.queryByRole("link", { name: labels.manage })).toBeNull();
    expect(screen.queryByRole("contentinfo")).toBeNull();
});

it("shows Manage to a super administrator even without employees or assignments", () => {
    render(
        <KnowledgePage
            {...props}
            initialData={{
                ...data,
                canManage: true,
                employees: [],
                departments: [],
                assigned: [],
            }}
        />,
    );
    expect(screen.getByRole("link", { name: labels.manage })).toBeTruthy();
});

it("filters direct reports by department and clears the previous selection", () => {
    render(<KnowledgePage {...props} management />);
    fireEvent.change(screen.getByLabelText(labels.employee), {
        target: { value: employeeId },
    });
    fireEvent.change(screen.getByLabelText(labels.department), {
        target: { value: "service" },
    });
    expect(screen.queryByRole("option", { name: "Alex Taylor" })).toBeNull();
    expect(screen.getByRole("option", { name: "Sam Lee" })).toBeTruthy();
    expect(
        (screen.getByLabelText(labels.employee) as HTMLSelectElement).value,
    ).toBe("");
});

it("assigns a selected recipe and previews its video through the shared modal", async () => {
    const fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
            assignment: {
                id: "assignment",
                title: "Burger",
                videoUrl: data.recipes[0].videoUrl,
                employeeId,
                employeeName: "Alex Taylor",
                completedAt: null,
            },
        }),
    });
    vi.stubGlobal("fetch", fetch);
    render(<KnowledgePage {...props} management />);
    fireEvent.change(screen.getByLabelText(labels.employee), {
        target: { value: employeeId },
    });
    fireEvent.change(screen.getByLabelText(labels.recipe), {
        target: { value: "BURGER" },
    });
    fireEvent.click(screen.getByRole("button", { name: labels.watch }));
    expect(modal.openModal).toHaveBeenCalledWith(
        "RECIPE_VIDEO",
        {
            title: "Burger",
            videoUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
        },
        expect.any(Object),
    );
    fireEvent.click(screen.getByRole("button", { name: labels.assign }));
    await waitFor(() => expect(screen.getByText(labels.saved)).toBeTruthy());
    expect(fetch).toHaveBeenCalledWith(
        "/api/knowledge",
        expect.objectContaining({
            method: "POST",
            body: JSON.stringify({ employeeId, recipeCode: "BURGER" }),
        }),
    );
    expect(screen.getByText("Alex Taylor", { selector: "p" })).toBeTruthy();
});
