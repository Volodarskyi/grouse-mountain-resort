import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/lib/session";
import { getOwnerData } from "@/features/owner/lib/ownerData";
import { organizationManagementData } from "@/features/owner/lib/organizationManagement";
import { OrganizationManagement } from "@/features/owner/components/OrganizationManagement";
import { getDictionary } from "@/i18n/getDictionary";

export const metadata = {
    title: "Organization management",
    robots: { index: false, follow: false },
};

export default async function OrganizationManagementPage({
    params,
    searchParams,
}: {
    params: Promise<{ organizationSlug: string }>;
    searchParams: Promise<{ lang?: string }>;
}) {
    const { organizationSlug } = await params;
    const locale = (await searchParams).lang === "fr" ? "fr" : "en";
    const actor = await getCurrentUser();
    if (!actor) redirect(`/login?lang=${locale}`);
    if (actor.accessLevel !== "super_admin")
        redirect(`/dashboard?lang=${locale}`);
    const directory = await getOwnerData();
    const data = organizationManagementData(directory, organizationSlug);
    if (!data) notFound();
    return (
        <OrganizationManagement
            initialData={data}
            actor={actor}
            locale={locale}
            labels={getDictionary(locale).ownerDashboard}
        />
    );
}
