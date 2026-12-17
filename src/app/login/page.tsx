import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/lib/session";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { getDictionary } from "@/i18n/getDictionary";
import "@/features/auth/components/OwnerSetup.Styles.scss";
export const metadata = { robots: { index: false, follow: false } };
export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ lang?: string }>;
}) {
    const locale = (await searchParams).lang === "fr" ? "fr" : "en";
    if (await getCurrentUser()) redirect(`/dashboard?lang=${locale}`);
    const labels = getDictionary(locale).ownerDashboard;
    return (
        <main className="owner-setup">
            <h1>{labels.signIn}</h1>
            <p>{labels.loginDescription}</p>
            <LoginForm labels={labels} locale={locale} />
        </main>
    );
}
