import { SkillsPage } from "@/features/skills/components/SkillsPage";
import { getDictionary } from "@/i18n/getDictionary";

export default async function SkillsModulePage({
    params,
    searchParams,
}: {
    params: Promise<{ organizationSlug: string; locationSlug: string }>;
    searchParams: Promise<{ lang?: string }>;
}) {
    const { organizationSlug, locationSlug } = await params;
    const locale = (await searchParams).lang === "fr" ? "fr" : "en";

    return (
        <SkillsPage
            labels={getDictionary(locale).skills}
            locale={locale}
            basePath={`/org/${organizationSlug}/location/${locationSlug}`}
        />
    );
}
