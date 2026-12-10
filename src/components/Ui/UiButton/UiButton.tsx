import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { formatButtonLabel } from "./formatButtonLabel";

import "./UiButton.Styles.scss";

type UiButtonVariant = "primary" | "secondary";
type UiButtonSize = "s" | "m" | "l";

type UiButtonProps = {
    children: ReactNode;
    className?: string;
    href?: string;
    size?: UiButtonSize;
    variant?: UiButtonVariant;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function UiButton({
    children,
    className = "",
    href,
    size = "m",
    type = "button",
    variant = "primary",
    ...buttonProps
}: UiButtonProps) {
    const classes = [
        "ui-button",
        `ui-button--${variant}`,
        `ui-button--${size}`,
        className,
    ]
        .filter(Boolean)
        .join(" ");
    const label = formatButtonLabel(children);

    if (href) {
        return (
            <Link href={href} className={classes}>
                {label}
            </Link>
        );
    }

    return (
        <button type={type} className={classes} {...buttonProps}>
            {label}
        </button>
    );
}
