import type { ReactNode } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import "./UiSubmoduleCard.Styles.scss";

type UiSubmoduleCardProps = {
    title: string;
    description: string;
    iconSrc: string;
    actionLabel: string;
    href?: string;
    disabled?: boolean;
    status?: string;
};

export function UiSubmoduleCard({
    title,
    description,
    iconSrc,
    actionLabel,
    href,
    disabled = false,
    status,
}: UiSubmoduleCardProps) {
    const unavailable = disabled || !href;

    return (
        <article
            className={[
                "ui-submodule-card",
                unavailable ? "ui-submodule-card--disabled" : "",
            ]
                .filter(Boolean)
                .join(" ")}
        >
            <div className="ui-submodule-card__head">
                <div className="ui-submodule-card__image-wrapper">
                    <UiIcon
                        src={iconSrc}
                        className="ui-submodule-card__image"
                        preserveColors
                        sizes="(max-width: 640px) 100vw, 360px"
                    />
                </div>
                {status && (
                    <span className="ui-submodule-card__status">{status}</span>
                )}
            </div>
            <div className="ui-submodule-card__body">
                <h2 className="ui-submodule-card__title">{title}</h2>
                <p className="ui-submodule-card__text">{description}</p>
            </div>
            {unavailable ? (
                <UiButton type="button" disabled variant="secondary">
                    {actionLabel}
                </UiButton>
            ) : (
                <UiButton href={href}>{actionLabel}</UiButton>
            )}
        </article>
    );
}

export function UiSubmoduleGrid({
    children,
    label,
}: {
    children: ReactNode;
    label: string;
}) {
    return (
        <section className="ui-submodule-grid" aria-label={label}>
            {children}
        </section>
    );
}
