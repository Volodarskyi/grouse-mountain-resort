import type { ReactNode } from "react";
import Link from "next/link";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import "./UiModuleCard.Styles.scss";

type UiModuleCardProps = {
    title: string;
    description: string;
    iconSrc: string;
    href?: string;
    headingLevel?: 2 | 3;
};

export function UiModuleCard({
    title,
    description,
    iconSrc,
    href,
    headingLevel = 2,
}: UiModuleCardProps) {
    const Heading = headingLevel === 3 ? "h3" : "h2";
    const content = (
        <>
            <div className="ui-module-card__artwork">
                <UiIcon className="ui-module-card__icon" src={iconSrc} />
            </div>
            <div className="ui-module-card__content">
                <Heading className="ui-module-card__title">{title}</Heading>
                <p className="ui-module-card__description">{description}</p>
            </div>
        </>
    );

    return (
        <li className="ui-module-grid__item">
            {href ? (
                <Link
                    href={href}
                    className="ui-module-card ui-module-card--link"
                >
                    {content}
                </Link>
            ) : (
                <article className="ui-module-card">{content}</article>
            )}
        </li>
    );
}

export function UiModuleGrid({ children }: { children: ReactNode }) {
    return <ul className="ui-module-grid">{children}</ul>;
}
