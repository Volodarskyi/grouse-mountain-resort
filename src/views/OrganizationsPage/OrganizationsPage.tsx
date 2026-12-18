import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import Link from "next/link";

import type { Organization } from "@/features/tenancy/model/tenancy";

import "./OrganizationsPage.Styles.scss";

export function OrganizationsPage({
    organizations,
}: {
    organizations: Organization[];
}) {
    return (
        <main className="organizations-page">
            <h1>Organizations</h1>
            <ul className="organizations-page__grid">
                {organizations.map((organization) => (
                    <li key={organization.id}>
                        <Link
                            className="organizations-page__tile"
                            href={`/org/${organization.slug}`}
                        >
                            <span className="organizations-page__logo-wrapper">
                                {organization.slug === "grouse-mountain" && (
                                    <UiIcon
                                        src="/assets/icons/icon-grouse-logo.svg"
                                        className="organizations-page__logo"
                                        preserveColors
                                        sizes="240px"
                                    />
                                )}
                            </span>
                            <span className="organizations-page__name">
                                {organization.name}
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </main>
    );
}
