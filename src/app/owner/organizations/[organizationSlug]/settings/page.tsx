import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/lib/session";
import { getOwnerData } from "@/features/owner/lib/ownerData";
import { OrganizationSettings } from "@/features/owner/components/OrganizationSettings";
import { getDictionary } from "@/i18n/getDictionary";

export const metadata = {
    title: "Organization settings",
    robots: { index: false, follow: false },
};

export default async function OrganizationSettingsPage({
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
    const organization = directory.organizations.find(
        (entry) => entry.slug === organizationSlug,
    );
    if (!organization) notFound();

    return (
        <OrganizationSettings
            organization={organization}
            locale={locale}
            labels={getDictionary(locale).ownerDashboard}
        />
    );
}
