"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import { HeaderMenuButton } from "./HeaderMenuButton";
import { ModuleHeader } from "./ModuleHeader";
import "./Header.Styles.scss";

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
    const route = pathname?.match(
        /^(\/org\/[^/]+\/location\/[^/]+)\/([^/]+)(?:\/([^/]+))?/,
    );
    const moduleSlug = route?.[2];
    const submoduleSlug = route?.[3];
    const titles: Record<string, string> = {
        skills: dictionary.skills.title,
        training: dictionary.skills.training.title,
        orders: dictionary.ownerDashboard.moduleCatalog.orders.title,
        kitchen: dictionary.ownerDashboard.moduleCatalog.kitchen.title,
        menu: dictionary.ownerDashboard.moduleCatalog.menu.title,
        recipes: dictionary.recipes.title,
        inventory: dictionary.ownerDashboard.moduleCatalog.inventory.title,
        employees: dictionary.ownerDashboard.moduleCatalog.employees.title,
        reports: dictionary.ownerDashboard.moduleCatalog.reports.title,
        schedule: dictionary.ownerDashboard.moduleCatalog.schedule.title,
    };
    let title = moduleSlug ? titles[moduleSlug] : undefined;
    if (moduleSlug === "skills") {
        if (submoduleSlug === "training")
            title = dictionary.skills.training.title;
        if (submoduleSlug === "knowledge")
            title = pathname?.endsWith("/manage")
                ? dictionary.knowledge.manageTitle
                : dictionary.skills.knowledge.title;
        if (submoduleSlug === "practice")
            title = dictionary.skills.practice.title;
    }
    if (moduleSlug === "orders" && submoduleSlug === "public")
        title = dictionary.moduleHeader.publicOrdering;

    // These viewport workspaces render this same ModuleHeader inside their grid.
    if (
        moduleSlug === "kitchen" ||
        (moduleSlug === "orders" &&
            (submoduleSlug === "make" || submoduleSlug === "prepare"))
    )
        return null;

    if (route && title) {
        const moduleHref = `${route[1]}/${moduleSlug}`;
        return (
            <ModuleHeader
                title={title}
                organizationName={organizationName}
                organizationHref={homeHref}
                locationName={locationName}
                locationHref={locationHref ?? route[1]}
                locale={lang}
                backLabel={dictionary.recipes.goBack}
                onBack={() => {
                    if (window.history.length > 1) router.back();
                    else
                        router.replace(
                            pathname === moduleHref ? route[1] : moduleHref,
                        );
                }}
            />
        );
    }

    return (
        <header className="header">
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
            <div className="header__actions">
                <HeaderMenuButton locale={lang} />
            </div>
        </header>
    );
}
