import {
    UiModuleCard,
    UiModuleGrid,
} from "@/components/Ui/UiModuleCard/UiModuleCard";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { ownerCatalogs } from "../model/ownerCatalogs";

export function OwnerCatalogs({
    labels: t,
    locale,
}: {
    labels: Dictionary["ownerDashboard"];
    locale: Locale;
}) {
    return (
        <section>
            <div className="owner-dashboard__section-heading">
                <h2>{t.catalogs}</h2>
            </div>
            <UiModuleGrid>
                {ownerCatalogs.map((catalog) => (
                    <UiModuleCard
                        key={catalog.slug}
                        href={`/owner/catalogs/${catalog.slug}?lang=${locale}`}
                        title={t.catalogTitles[catalog.titleKey]}
                        description={t.catalogDescriptions[catalog.titleKey]}
                        iconSrc={catalog.icon}
                        headingLevel={3}
                    />
                ))}
            </UiModuleGrid>
        </section>
    );
}
