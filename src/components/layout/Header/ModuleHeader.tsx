"use client";

import Link from "next/link";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import type { Locale } from "@/i18n/config";
import { HeaderMenuButton } from "./HeaderMenuButton";
import { ModuleHeaderSubtitle } from "./ModuleHeaderSubtitle";
import "./ModuleHeader.Styles.scss";

type ModuleHeaderProps = {
    title: string;
    organizationName?: string;
    organizationHref: string;
    locationName?: string;
    locationHref?: string;
    backLabel: string;
    backHref?: string;
    onBack?: () => void;
    onMenu?: () => void;
    locale?: Locale;
    className?: string;
};

export function ModuleHeader({
    title,
    organizationName,
    organizationHref,
    locationName,
    locationHref,
    backLabel,
    backHref,
    onBack,
    onMenu,
    locale = "en",
    className = "",
}: ModuleHeaderProps) {
    return (
        <header
            className={["module-header", className].filter(Boolean).join(" ")}
        >
            <div className="module-header__heading">
                {backHref ? (
                    <Link
                        className="module-header__back"
                        href={backHref}
                        aria-label={backLabel}
                    >
                        <UiIcon src="/assets/icons/icon-back.svg" />
                    </Link>
                ) : (
                    <button
                        type="button"
                        className="module-header__back"
                        onClick={onBack}
                        aria-label={backLabel}
                    >
                        <UiIcon src="/assets/icons/icon-back.svg" />
                    </button>
                )}
                <div className="module-header__content">
                    <h1 className="module-header__title">{title}</h1>
                    {locationName && (
                        <ModuleHeaderSubtitle
                            className="module-header__subtitle"
                            organizationName={organizationName}
                            organizationHref={organizationHref}
                            locationName={locationName}
                            locationHref={locationHref}
                        />
                    )}
                </div>
            </div>
            <HeaderMenuButton locale={locale} onClick={onMenu} />
        </header>
    );
}
