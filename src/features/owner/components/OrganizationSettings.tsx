import Link from "next/link";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { HeaderMenuButton } from "@/components/layout/Header/HeaderMenuButton";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import type { OrganizationRow } from "../model/ownerTypes";
import "./OwnerDashboard.Styles.scss";

export function OrganizationSettings({
    organization,
    locale,
    labels: t,
}: {
    organization: OrganizationRow;
    locale: Locale;
    labels: Dictionary["ownerDashboard"];
}) {
    return (
        <main className="owner-dashboard">
            <header className="owner-dashboard__header">
                <div className="owner-management__heading">
                    <Link
                        className="owner-management__back"
                        href={`/owner?lang=${locale}`}
                        aria-label={t.backToOrganizations}
                    >
                        <UiIcon src="/assets/icons/icon-back.svg" />
                    </Link>
                    <div>
                        <h1>{t.organizationSettings}</h1>
                        <p>{organization.name}</p>
                    </div>
                </div>
                <HeaderMenuButton locale={locale} />
            </header>
            <div className="owner-dashboard__content">
                {(["pos", "modules", "access"] as const).map((section) => (
                    <section
                        className="owner-dashboard__editor"
                        key={section}
                        aria-labelledby={`organization-settings-${section}`}
                    >
                        <div className="owner-dashboard__section-heading">
                            <h2 id={`organization-settings-${section}`}>
                                {t.organizationSettingsSections[section]}
                            </h2>
                        </div>
                        <p>{t.managementComingSoon}</p>
                    </section>
                ))}
            </div>
        </main>
    );
}
