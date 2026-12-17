import { AcceptInvitationForm } from "@/features/auth/components/AcceptInvitationForm";
import { getDictionary } from "@/i18n/getDictionary";
import "@/features/auth/components/OwnerSetup.Styles.scss";

export const metadata = {
    title: "Invitation",
    robots: { index: false, follow: false },
    referrer: "no-referrer" as const,
};

export default async function AcceptInvitationPage({
    searchParams,
}: {
    searchParams: Promise<{ lang?: string }>;
}) {
    const locale = (await searchParams).lang === "fr" ? "fr" : "en";
    const labels = getDictionary(locale).ownerSetup;
    return (
        <main className="owner-setup">
            <h1>{labels.acceptTitle}</h1>
            <p>{labels.acceptDescription}</p>
            <AcceptInvitationForm labels={labels} />
        </main>
    );
}
