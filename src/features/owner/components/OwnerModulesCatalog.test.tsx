// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
} from "@testing-library/react";
import { getDictionary } from "@/i18n/getDictionary";
import { OwnerModulesCatalog } from "./OwnerModulesCatalog";
const { openModal } = vi.hoisted(() => ({ openModal: vi.fn() }));
vi.mock("@/store/hooks/useStores", () => ({
    useStores: () => ({ modalStore: { openModal } }),
}));

afterEach(cleanup);

it.each(["en", "fr"] as const)(
    "switches categories without showing location modules for departments (%s)",
    (locale) => {
        const labels = getDictionary(locale).ownerDashboard.moduleCatalog;
        render(<OwnerModulesCatalog labels={labels} locale={locale} />);

        expect(
            screen.getByRole("radiogroup", { name: labels.scopeLabel }),
        ).toBeTruthy();
        expect(screen.getAllByRole("listitem")).toHaveLength(9);
        expect(
            screen.getByRole("heading", { name: labels.skills.title }),
        ).toBeTruthy();
        expect(
            screen.getByRole("heading", { name: labels.schedule.title }),
        ).toBeTruthy();

        fireEvent.click(
            screen.getByRole("radio", { name: labels.forDepartments }),
        );
        expect(screen.queryByRole("listitem")).toBeNull();
        expect(screen.getByRole("status").textContent).toBe(
            labels.noDepartmentModules,
        );

        fireEvent.click(
            screen.getByRole("radio", { name: labels.forLocations }),
        );
        expect(screen.getAllByRole("listitem")).toHaveLength(9);
        expect(screen.queryByRole("status")).toBeNull();
    },
);

it("opens shared module settings and updates the tile after saving", () => {
    openModal.mockClear();
    const dictionary = getDictionary("en");
    render(
        <OwnerModulesCatalog
            labels={dictionary.ownerDashboard.moduleCatalog}
            locale="en"
        />,
    );
    fireEvent.click(
        screen.getByRole("button", {
            name: `${dictionary.moduleSettings.open}: Skills`,
        }),
    );
    expect(openModal).toHaveBeenCalledOnce();
    const [type, props, options] = openModal.mock.calls[0];
    expect(type).toBe("MODULE_SETTINGS");
    expect(props.module.submodules).toHaveLength(3);
    expect(options.confirmText).toBe(dictionary.ownerDashboard.save);
    act(() =>
        props.onSaved({
            ...props.module,
            name: "Team skills",
            allDepartments: true,
        }),
    );
    expect(screen.getByRole("heading", { name: "Team skills" })).toBeTruthy();
    fireEvent.click(
        screen.getByRole("radio", {
            name: dictionary.ownerDashboard.moduleCatalog.forDepartments,
        }),
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    fireEvent.click(
        screen.getByRole("button", {
            name: `${dictionary.moduleSettings.open}: Team skills`,
        }),
    );
    expect(openModal.mock.calls[1][1].module.name).toBe("Team skills");
});
