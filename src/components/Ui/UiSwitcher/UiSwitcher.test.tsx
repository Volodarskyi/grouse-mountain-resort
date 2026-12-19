// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import {
    cleanup,
    fireEvent,
    render,
    screen,
    within,
} from "@testing-library/react";
import { UiSwitcher } from "./UiSwitcher";

afterEach(cleanup);

const options = [
    { value: "all", label: "All" },
    { value: "work", label: "Work" },
    { value: "personal", label: "Personal", disabled: true },
] as const;

it("reports a choice and follows the value supplied by its parent", () => {
    const onChange = vi.fn();
    const { rerender } = render(
        <UiSwitcher
            label="Chats"
            options={options}
            value="all"
            onChange={onChange}
        />,
    );
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(
        (screen.getByRole("radio", { name: "All" }) as HTMLInputElement)
            .checked,
    ).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "Work" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("work");
    expect(
        (screen.getByRole("radio", { name: "All" }) as HTMLInputElement)
            .checked,
    ).toBe(true);

    rerender(
        <UiSwitcher
            label="Chats"
            options={options}
            value="work"
            onChange={onChange}
        />,
    );
    expect(
        (screen.getByRole("radio", { name: "Work" }) as HTMLInputElement)
            .checked,
    ).toBe(true);
});

it("prevents changes to disabled options and disabled groups", () => {
    const onChange = vi.fn();
    const { rerender } = render(
        <UiSwitcher
            label="Chats"
            options={options}
            value="all"
            onChange={onChange}
        />,
    );
    fireEvent.click(screen.getByText("Personal"));
    expect(onChange).not.toHaveBeenCalled();
    rerender(
        <UiSwitcher
            label="Chats"
            options={options}
            value="all"
            onChange={onChange}
            disabled
        />,
    );
    expect(
        screen
            .getAllByRole("radio")
            .every((radio) => (radio as HTMLInputElement).disabled),
    ).toBe(true);
    fireEvent.click(screen.getByText("Work"));
    expect(onChange).not.toHaveBeenCalled();
});

it("keeps native radio groups independent when multiple controls are mounted", () => {
    render(
        <>
            <UiSwitcher
                label="First"
                options={options.slice(0, 2)}
                value="all"
                onChange={vi.fn()}
            />
            <UiSwitcher
                label="Second"
                options={options.slice(0, 2)}
                value="work"
                onChange={vi.fn()}
            />
        </>,
    );
    const first = within(
        screen.getByRole("radiogroup", { name: "First" }),
    ).getByRole("radio", { name: "All" }) as HTMLInputElement;
    const second = within(
        screen.getByRole("radiogroup", { name: "Second" }),
    ).getByRole("radio", { name: "Work" }) as HTMLInputElement;
    expect(first.name).not.toBe(second.name);
    expect(first.checked && second.checked).toBe(true);
});
