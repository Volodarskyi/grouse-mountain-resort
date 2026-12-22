import { StaffScreen } from "@/features/staff/components/StaffScreen";

export default async function StaffModulePage({ params, searchParams }: { params: Promise<{ organizationSlug: string; locationSlug: string }>; searchParams: Promise<{ lang?: string }> }) {
    return <StaffScreen slug={(await params).organizationSlug} locale={(await searchParams).lang === "fr" ? "fr" : "en"} withHeader={false} />;
}
