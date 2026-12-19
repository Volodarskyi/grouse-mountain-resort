// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { getDictionary } from "@/i18n/getDictionary";
import { OwnerModulesCatalog } from "./OwnerModulesCatalog";

afterEach(cleanup);

it.each(["en", "fr"] as const)(
    "switches categories without showing location modules for departments (%s)",
    (locale) => {
        const labels = getDictionary(locale).ownerDashboard.moduleCatalog;
        render(<OwnerModulesCatalog labels={labels} />);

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
