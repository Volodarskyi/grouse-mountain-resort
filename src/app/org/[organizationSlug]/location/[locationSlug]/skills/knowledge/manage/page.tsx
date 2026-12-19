import { KnowledgePage } from "@/features/knowledge/components/KnowledgePage";
import { getKnowledge } from "@/features/knowledge/lib/knowledge";
import type { KnowledgeParams } from "@/features/knowledge/model/knowledgeTypes";
import { getDictionary } from "@/i18n/getDictionary";

export default async function KnowledgeManagePage({ params, searchParams }: {
    params: Promise<KnowledgeParams>;
    searchParams: Promise<{ lang?: string }>;
}) {
    const tenant = await params;
    const locale = (await searchParams).lang === "fr" ? "fr" : "en";
    const data = await getKnowledge(tenant, true);
    return <KnowledgePage
        management
        initialData={data}
        labels={getDictionary(locale).knowledge}
        knowledgeHref={`/org/${tenant.organizationSlug}/location/${tenant.locationSlug}/skills/knowledge?lang=${locale}`}
        apiPath={`/api/org/${tenant.organizationSlug}/location/${tenant.locationSlug}/skills/knowledge`}
    />;
}
