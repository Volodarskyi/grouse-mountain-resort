import { notFound, redirect } from "next/navigation";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { ModuleHeader } from "@/components/layout/Header/ModuleHeader";
import { getDictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import { getStaffData } from "../lib/staffData";
import { StaffExplorer } from "./StaffExplorer";

export async function StaffScreen({
    slug,
    employeeId,
    locale = "en",
    withHeader = true,
}: {
    slug: string;
    employeeId?: string;
    locale?: Locale;
    withHeader?: boolean;
}) {
    const t = getDictionary(locale).staff;
    let data;
    try {
        data = await getStaffData(slug);
    } catch (error) {
        if (error instanceof InvitationError) {
            if (error.status === 401) redirect(`/login?lang=${locale}`);
            if (error.status === 404 || error.status === 403) notFound();
        }
        throw error;
    }
    if (employeeId && !data.employees.some((u) => u.id === employeeId))
        notFound();
    return (
        <>
            {withHeader && (
                <ModuleHeader
                    title={t.title}
                    organizationHref={`/org/${slug}`}
                    locationName={data.organization.name}
                    backLabel={t.back}
                    backHref={
                        employeeId
                            ? `/org/${slug}/staff?lang=${locale}`
                            : `/org/${slug}`
                    }
                    locale={locale}
                />
            )}
            <main>
                <StaffExplorer
                    organizationSlug={slug}
                    locale={locale}
                    initialData={data}
                    employeeId={employeeId}
                />
            </main>
        </>
    );
}
