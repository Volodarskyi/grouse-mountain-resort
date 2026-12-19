import Link from "next/link";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/getDictionary";
import { ownerCatalogs } from "../model/ownerCatalogs";
import "./OwnerCatalogs.Styles.scss";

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
            <div className="owner-catalogs__grid">
                {ownerCatalogs.map((catalog) => (
                    <Link
                        className="owner-catalogs__card"
                        key={catalog.slug}
                        href={`/owner/catalogs/${catalog.slug}?lang=${locale}`}
                    >
                        <div className="owner-catalogs__artwork">
                            <UiIcon
                                className="owner-catalogs__icon"
                                src={catalog.icon}
                            />
                        </div>
                        <div className="owner-catalogs__body">
                            <h3>{t.catalogTitles[catalog.titleKey]}</h3>
                            <p>{t.catalogDescriptions[catalog.titleKey]}</p>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}
