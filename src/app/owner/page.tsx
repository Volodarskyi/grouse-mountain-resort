import { OwnerSetupForm } from "@/features/auth/components/OwnerSetupForm";
import { getDictionary } from "@/i18n/getDictionary";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/lib/session";
import { User } from "@/features/users/model/User";
import { connectToMongoDB } from "@/lib/mongodb";
import { getOwnerData } from "@/features/owner/lib/ownerData";
import { OwnerDashboard } from "@/features/owner/components/OwnerDashboard";
import { organizationSummaries } from "@/features/owner/lib/organizationManagement";
import "@/features/auth/components/OwnerSetup.Styles.scss";

export const metadata = {
    title: "Owner",
    robots: { index: false, follow: false },
    referrer: "no-referrer" as const,
};

export default async function OwnerPage({
    searchParams,
}: {
    searchParams: Promise<{ lang?: string; section?: string }>;
}) {
    const query = await searchParams;
    const locale = query.lang === "fr" ? "fr" : "en";
    const user = await getCurrentUser();
    if (user?.accessLevel === "super_admin") {
        const data = await getOwnerData();
        return (
            <OwnerDashboard
                initialOrganizations={organizationSummaries(data)}
                actor={user}
                locale={locale}
                initialSection={
                    query.section === "catalogs" ? "catalogs" : "organizations"
                }
                labels={getDictionary(locale).ownerDashboard}
            />
        );
    }
    if (user) redirect(`/dashboard?lang=${locale}`);
    await connectToMongoDB();
    if (await User.exists({ bootstrapOwnerKey: "owner" }))
        redirect(`/login?lang=${locale}`);
    const labels = getDictionary(locale).ownerSetup;
    return (
        <main className="owner-setup">
            <h1>{labels.title}</h1>
            <p>{labels.description}</p>
            <OwnerSetupForm labels={labels} locale={locale} />
        </main>
    );
}
