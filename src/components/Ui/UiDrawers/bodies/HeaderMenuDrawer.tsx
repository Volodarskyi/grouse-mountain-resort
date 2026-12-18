"use client";

import { useRouter } from "next/navigation";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { SignOutButton } from "@/features/owner/components/SignOutButton";
import { getDictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { HeaderMenuDrawerProps } from "@/store/reducers/drawerStore";
import { useStores } from "@/store/hooks/useStores";

export default function HeaderMenuDrawer({ locale }: HeaderMenuDrawerProps) {
    const router = useRouter();
    const { drawerStore } = useStores();
    const dictionary = getDictionary(locale);
    const t = dictionary.headerMenu;

    function changeLanguage(nextLocale: Locale) {
        if (nextLocale === locale) return;
        const url = new URL(window.location.href);
        url.searchParams.set("lang", nextLocale);
        drawerStore.closeDrawer();
        router.replace(`${url.pathname}${url.search}${url.hash}`, {
            scroll: false,
        });
    }

    return (
        <div className="header-menu-drawer">
            <section
                className="header-menu-drawer__language"
                aria-label={t.language}
            >
                <h2>{t.language}</h2>
                <div className="header-menu-drawer__languages">
                    {(["en", "fr"] as const).map((value) => (
                        <UiButton
                            key={value}
                            variant={value === locale ? "primary" : "secondary"}
                            aria-pressed={value === locale}
                            onClick={() => changeLanguage(value)}
                        >
                            {value === "en" ? "English" : "Français"}
                        </UiButton>
                    ))}
                </div>
            </section>
            <div className="header-menu-drawer__sign-out">
                <SignOutButton
                    label={dictionary.ownerDashboard.signOut}
                    errorLabel={dictionary.ownerDashboard.errors.unavailable}
                    locale={locale}
                />
            </div>
        </div>
    );
}
