import { notFound } from "next/navigation";
import { UiButton } from "@/components/Ui/UiButton/UiButton";

import { Header } from "@/components/layout/Header/Header";
import {
    getLocationsByOrganization,
    getOrganizationBySlug,
} from "@/features/tenancy/lib/tenancyServer";
import { defaultLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import { OrganizationLocationsPage } from "@/views/OrganizationLocationsPage/OrganizationLocationsPage";

type OrganizationPageProps = {
    params: Promise<{
        organizationSlug: string;
    }>;
};

export default async function OrganizationPage({
    params,
}: OrganizationPageProps) {
    const { organizationSlug } = await params;
    const organization = await getOrganizationBySlug(organizationSlug);

    if (!organization) {
        notFound();
    }

    const locations = await getLocationsByOrganization(organization.id);
    const dictionary = getDictionary(defaultLocale);

    return (
        <>
            <Header
                lang={defaultLocale}
                dictionary={dictionary}
                homeHref={`/org/${organization.slug}`}
            />
            <OrganizationLocationsPage
                organization={organization}
                locations={locations}
            />
            <div style={{ padding: "var(--space-24)", textAlign: "center" }}>
                <UiButton href={`/org/${organization.slug}/staff`}>
                    {dictionary.staff.title}
                </UiButton>
            </div>
        </>
    );
}
