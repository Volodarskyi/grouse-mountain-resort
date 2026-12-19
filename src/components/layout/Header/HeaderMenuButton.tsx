"use client";

import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { getDictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import { useStores } from "@/store/hooks/useStores";
import "./HeaderMenuButton.Styles.scss";

export function HeaderMenuButton({
    locale,
    onClick,
}: {
    locale: Locale;
    onClick?: () => void;
}) {
    const { drawerStore } = useStores();
    const t = getDictionary(locale).headerMenu;

    function openMenu() {
        const queryLocale = new URL(window.location.href).searchParams.get(
            "lang",
        );
        const currentLocale =
            queryLocale === "en" || queryLocale === "fr" ? queryLocale : locale;
        drawerStore.openDrawer(
            "HEADER_MENU",
            { locale: currentLocale },
            {
                title: getDictionary(currentLocale).headerMenu.title,
            },
        );
    }

    return (
        <button
            type="button"
            className="header-menu-button"
            aria-label={t.openMenu}
            aria-haspopup="dialog"
            onClick={onClick ?? openMenu}
        >
            <UiIcon src="/assets/icons/icon-grid-menu.svg" />
        </button>
    );
}
