import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { formatButtonLabel } from "./formatButtonLabel";
import { UiButtonContent } from "@/components/Ui/UiLoading/UiButtonContent";

import "./UiButton.Styles.scss";

type UiButtonVariant = "primary" | "secondary";
type UiButtonSize = "s" | "m" | "l";

type UiButtonProps = {
    children: ReactNode;
    className?: string;
    href?: string;
    size?: UiButtonSize;
    variant?: UiButtonVariant;
    loading?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function UiButton({
    children,
    className = "",
    href,
    size = "m",
    type = "button",
    variant = "primary",
    loading = false,
    ...buttonProps
}: UiButtonProps) {
    const classes = [
        "ui-button",
        `ui-button--${variant}`,
        `ui-button--${size}`,
        className,
        loading ? "ui-button-loading" : "",
    ]
        .filter(Boolean)
        .join(" ");
    const label = formatButtonLabel(children);

    if (href) {
        if (loading) {
            return (
                <a
                    className={classes}
                    role="link"
                    aria-disabled="true"
                    aria-busy={loading || undefined}
                    aria-label={buttonProps["aria-label"]}
                >
                    <UiButtonContent loading={loading}>{label}</UiButtonContent>
                </a>
            );
        }
        return (
            <Link href={href} className={classes}>
                {label}
            </Link>
        );
    }

    return (
        <button
            type={type}
            className={classes}
            {...buttonProps}
            disabled={buttonProps.disabled || loading}
            aria-busy={loading || buttonProps["aria-busy"]}
        >
            <UiButtonContent loading={loading}>{label}</UiButtonContent>
        </button>
    );
}
