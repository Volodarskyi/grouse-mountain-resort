import { StaffScreen } from "@/features/staff/components/StaffScreen";
export default async function StaffPage({
    params,
    searchParams,
}: {
    params: Promise<{ organizationSlug: string }>;
    searchParams: Promise<{ lang?: string }>;
}) {
    return (
        <StaffScreen
            slug={(await params).organizationSlug}
            locale={(await searchParams).lang === "fr" ? "fr" : "en"}
        />
    );
}
