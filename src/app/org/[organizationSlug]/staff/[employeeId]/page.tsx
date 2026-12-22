import { StaffScreen } from "@/features/staff/components/StaffScreen";
export default async function EmployeePage({
    params,
    searchParams,
}: {
    params: Promise<{ organizationSlug: string; employeeId: string }>;
    searchParams: Promise<{ lang?: string }>;
}) {
    const { organizationSlug, employeeId } = await params;
    return (
        <StaffScreen
            slug={organizationSlug}
            employeeId={employeeId}
            locale={(await searchParams).lang === "fr" ? "fr" : "en"}
        />
    );
}
