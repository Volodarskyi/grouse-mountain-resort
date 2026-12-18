"use client";

import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import type { Dictionary } from "@/i18n/getDictionary";
import { Locale } from "@/i18n/config";

import "./Header.Styles.scss";
import { ModuleHeaderSubtitle } from "./ModuleHeaderSubtitle";
import { HeaderMenuButton } from "./HeaderMenuButton";

type HeaderProps = {
    lang: Locale;
    dictionary: Dictionary;
    homeHref?: string;
    locationName?: string;
    organizationName?: string;
    locationHref?: string;
};

export function Header({
    lang,
    dictionary,
    homeHref = "/org",
    locationName,
    organizationName,
    locationHref,
}: HeaderProps) {
    const pathname = usePathname();
    const router = useRouter();
    const [activeLang, setActiveLang] = useState(lang);
    const recipeModule = pathname?.match(/^(.*)\/recipes(?:\/|$)/);

    if (pathname?.includes("/orders/make")) {
        return null;
    }

    function handleLanguageChange(nextLang: "en" | "fr") {
        if (nextLang === lang || !pathname) return;

        setActiveLang(nextLang);

        const nextPath = pathname.replace(`/${lang}`, `/${nextLang}`);

        window.setTimeout(() => {
            router.push(nextPath);
        }, 220);
    }

    return (
        <header className={`header${recipeModule ? " header--module" : ""}`}>
            {recipeModule ? (
                <div className="header__module">
                    <button
                        type="button"
                        className="header__back-button"
                        aria-label={dictionary.recipes.goBack}
                        onClick={() => {
                            if (window.history.length > 1) router.back();
                            else
                                router.replace(
                                    pathname === `${recipeModule[1]}/recipes`
                                        ? recipeModule[1]
                                        : `${recipeModule[1]}/recipes`,
                                );
                        }}
                    >
                        <UiIcon src="/assets/icons/icon-back.svg" />
                    </button>
                    <div className="header__module-content">
                        <span className="header__module-title">
                            {dictionary.recipes.title}
                        </span>
                        {locationName && (
                            <ModuleHeaderSubtitle
                                className="header__module-subtitle"
                                organizationName={organizationName}
                                organizationHref={homeHref}
                                locationName={locationName}
                                locationHref={locationHref}
                            />
                        )}
                    </div>
                </div>
            ) : (
                <Link
                    href={homeHref}
                    className="header__logo"
                    aria-label="Grouse Mountain Resort"
                >
                    <Image
                        src="/assets/logo/GMR_logo_white.png"
                        alt="Grouse Mountain Resort"
                        width={280}
                        height={90}
                        priority
                        className="header__logo-image"
                    />
                    <div className="header__logo-text">
                        <span>Grouse</span>
                        <span>Mountain</span>
                    </div>
                </Link>
            )}

            <div className="header__actions">
                {pathname?.match(/\/orders(?:\/|$)/) ? (
                    <div className="header__language-switcher">
                        <span
                            className={`header__language-indicator ${
                                activeLang === "fr"
                                    ? "header__language-indicator--right"
                                    : ""
                            }`}
                        />

                        <button
                            type="button"
                            onClick={() => handleLanguageChange("en")}
                            className={`header__language-button ${
                                activeLang === "en"
                                    ? "header__language-button--active"
                                    : ""
                            }`}
                        >
                            EN
                        </button>

                        <button
                            type="button"
                            onClick={() => handleLanguageChange("fr")}
                            className={`header__language-button ${
                                activeLang === "fr"
                                    ? "header__language-button--active"
                                    : ""
                            }`}
                        >
                            FR
                        </button>
                    </div>
                ) : (
                    <HeaderMenuButton locale={lang} />
                )}
            </div>
        </header>
    );
}
