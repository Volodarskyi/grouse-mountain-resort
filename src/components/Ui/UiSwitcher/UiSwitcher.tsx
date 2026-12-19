"use client";

import { useId } from "react";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import "./UiSwitcher.Styles.scss";

export type UiSwitcherOption<T extends string = string> = {
    value: T;
    label: string;
    iconSrc?: string;
    disabled?: boolean;
};

export type UiSwitcherProps<T extends string = string> = {
    /** Localized accessible name for the whole group. */
    label: string;
    options: readonly UiSwitcherOption<T>[];
    value: T;
    onChange: (value: T) => void;
    disabled?: boolean;
    className?: string;
};

/** A controlled single-choice selector with two or more equal-width segments. */
export function UiSwitcher<T extends string>({
    label,
    options,
    value,
    onChange,
    disabled = false,
    className = "",
}: UiSwitcherProps<T>) {
    const name = useId();
    const selectedIndex = options.findIndex((option) => option.value === value);

    return (
        <div
            className={["ui-switcher", className].filter(Boolean).join(" ")}
            role="radiogroup"
            aria-label={label}
            aria-disabled={disabled || undefined}
        >
            <div className="ui-switcher__track">
                {selectedIndex >= 0 && (
                    <span
                        className="ui-switcher__selection"
                        aria-hidden="true"
                        style={{
                            width: `${100 / options.length}%`,
                            insetInlineStart: `${(selectedIndex / options.length) * 100}%`,
                        }}
                    />
                )}
                {options.map((option) => (
                    <label className="ui-switcher__option" key={option.value}>
                        <input
                            className="ui-switcher__input"
                            type="radio"
                            name={name}
                            value={option.value}
                            checked={option.value === value}
                            disabled={disabled || option.disabled}
                            onChange={(event) => {
                                if (
                                    event.currentTarget.checked &&
                                    !disabled &&
                                    !option.disabled
                                ) {
                                    onChange(option.value);
                                }
                            }}
                        />
                        <span className="ui-switcher__content">
                            {option.iconSrc && (
                                <UiIcon
                                    src={option.iconSrc}
                                    className="ui-switcher__icon"
                                />
                            )}
                            <span>{option.label}</span>
                        </span>
                    </label>
                ))}
            </div>
        </div>
    );
}
