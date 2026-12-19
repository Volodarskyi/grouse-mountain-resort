import { SkillsPage } from "@/features/skills/components/SkillsPage";
import { getDictionary } from "@/i18n/getDictionary";
import { getKnowledge } from "@/features/knowledge/lib/knowledge";
import { Footer } from "@/components/layout/Footer/Footer";
import { UiButton } from "@/components/Ui/UiButton/UiButton";

export default async function SkillsModulePage({
    params,
    searchParams,
}: {
    params: Promise<{ organizationSlug: string; locationSlug: string }>;
    searchParams: Promise<{ lang?: string }>;
}) {
    const { organizationSlug, locationSlug } = await params;
    const locale = (await searchParams).lang === "fr" ? "fr" : "en";
    const data = await getKnowledge({ organizationSlug, locationSlug });
    const basePath = `/org/${organizationSlug}/location/${locationSlug}`;

    return (
        <>
            <SkillsPage
                labels={getDictionary(locale).skills}
                locale={locale}
                basePath={basePath}
            />
            {data.canManage && (
                <Footer position="fixed">
                    <UiButton href={`${basePath}/skills/knowledge/manage?lang=${locale}`}>
                        {getDictionary(locale).knowledge.manage}
                    </UiButton>
                </Footer>
            )}
        </>
    );
}
