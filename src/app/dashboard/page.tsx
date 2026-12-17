import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/lib/session";
import { getVisibleOrganizations } from "@/features/tenancy/lib/tenancyServer";
import { getDictionary } from "@/i18n/getDictionary";
import { SignOutButton } from "@/features/owner/components/SignOutButton";
import "@/features/auth/components/OwnerSetup.Styles.scss";
export default async function DashboardPage({
    searchParams,
}: {
    searchParams: Promise<{ lang?: string }>;
}) {
    const locale = (await searchParams).lang === "fr" ? "fr" : "en";
    const user = await getCurrentUser();
    if (!user) redirect(`/login?lang=${locale}`);
    if (user.accessLevel === "super_admin") redirect(`/owner?lang=${locale}`);
    const t = getDictionary(locale).ownerDashboard;
    const organizations = await getVisibleOrganizations();
    return (
        <main className="owner-setup">
            <h1>{t.dashboard}</h1>
            <p>{t.dashboardDescription}</p>
            {organizations.length ? (
                <ul>
                    {organizations.map((org) => (
                        <li key={org.id}>
                            <Link href={`/org/${org.slug}`}>{org.name}</Link>
                        </li>
                    ))}
                </ul>
            ) : (
                <p>{t.noOrganizations}</p>
            )}
            <SignOutButton
                label={t.signOut}
                errorLabel={t.errors.unavailable}
                locale={locale}
            />
        </main>
    );
}
