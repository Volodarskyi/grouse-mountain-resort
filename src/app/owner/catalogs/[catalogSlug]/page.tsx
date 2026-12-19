import { getRoles } from "@/features/roles/lib/roleData";
import { getDepartmentCatalog } from "@/features/department-catalog/lib/departmentCatalogData";
import { getLocationTypes } from "@/features/location-types/lib/locationTypeData";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/lib/session";
import { OwnerCatalogPage } from "@/features/owner/components/OwnerCatalogPage";
import { ownerCatalogs } from "@/features/owner/model/ownerCatalogs";
import { getDictionary } from "@/i18n/getDictionary";
import { getOrganizationTypes } from "@/features/organization-types/lib/organizationTypeData";
import { getJobTitles } from "@/features/job-titles/lib/jobTitleData";
import { getModuleSettings } from "@/features/module-settings/lib/moduleSettingsData";

export const metadata = {
    title: "Owner catalog",
    robots: { index: false, follow: false },
};

export default async function CatalogPage({
    params,
    searchParams,
}: {
    params: Promise<{ catalogSlug: string }>;
    searchParams: Promise<{ lang?: string }>;
}) {
    const { catalogSlug } = await params;
    const locale = (await searchParams).lang === "fr" ? "fr" : "en";
    const actor = await getCurrentUser();
    if (!actor) redirect(`/login?lang=${locale}`);
    if (actor.accessLevel !== "super_admin")
        redirect(`/dashboard?lang=${locale}`);
    const catalog = ownerCatalogs.find((entry) => entry.slug === catalogSlug);
    if (!catalog) notFound();

    return (
        <OwnerCatalogPage
            catalog={catalog}
            locale={locale}
            labels={getDictionary(locale).ownerDashboard}
            modules={
                catalog.slug === "modules"
                    ? await getModuleSettings(locale)
                    : []
            }
            roles={catalog.slug === "roles" ? await getRoles() : []}
            jobTitles={
                catalog.slug === "job-titles" ? await getJobTitles() : []
            }
            locationTypes={
                catalog.slug === "location-types" || catalog.slug === "modules"
                    ? await getLocationTypes()
                    : []
            }
            departments={
                catalog.slug === "departments" || catalog.slug === "modules"
                    ? await getDepartmentCatalog()
                    : []
            }
            organizationTypes={
                catalog.slug === "organization-types"
                    ? await getOrganizationTypes()
                    : []
            }
        />
    );
}
