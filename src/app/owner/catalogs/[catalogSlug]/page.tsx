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
            roles={catalog.slug === "roles" ? await getRoles() : []}
            jobTitles={catalog.slug === "job-titles" ? await getJobTitles() : []}
            locationTypes={
                catalog.slug === "location-types"
                    ? await getLocationTypes()
                    : []
            }
            departments={
                catalog.slug === "departments" ? await getDepartmentCatalog() : []
            }
            organizationTypes={
                catalog.slug === "organization-types"
                    ? await getOrganizationTypes()
                    : []
            }
        />
    );
}
