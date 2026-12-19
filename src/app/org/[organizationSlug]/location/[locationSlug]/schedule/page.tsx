import { getDictionary } from "@/i18n/getDictionary";

export default async function ScheduleModulePage({
    searchParams,
}: {
    searchParams: Promise<{ lang?: string }>;
}) {
    const locale = (await searchParams).lang === "fr" ? "fr" : "en";
    const labels = getDictionary(locale).ownerDashboard.moduleCatalog.schedule;

    return <main style={{ padding: 32 }}>{labels.title}</main>;
}
