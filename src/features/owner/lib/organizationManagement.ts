import type { OrganizationSummary, OwnerData } from "../model/ownerTypes";

export function organizationSummaries(data: OwnerData): OrganizationSummary[] {
    const employees = new Map<string, number>();
    const departments = new Map<string, number>();
    const locations = new Map<string, number>();
    for (const user of data.users) {
        if (user.accessLevel === "employee" && !user.isOwner)
            employees.set(
                user.organizationId,
                (employees.get(user.organizationId) ?? 0) + 1,
            );
    }
    for (const department of data.departments)
        departments.set(
            department.organizationId,
            (departments.get(department.organizationId) ?? 0) + 1,
        );
    for (const location of data.locations)
        locations.set(
            location.organizationId,
            (locations.get(location.organizationId) ?? 0) + 1,
        );
    return data.organizations.map((organization) => ({
        ...organization,
        employeeCount: employees.get(organization.id) ?? 0,
        departmentCount: departments.get(organization.id) ?? 0,
        locationCount: locations.get(organization.id) ?? 0,
    }));
}

export function organizationManagementData(
    data: OwnerData,
    slug: string,
): OwnerData | undefined {
    const organization = data.organizations.find((item) => item.slug === slug);
    if (!organization) return undefined;
    const belongs = (item: { organizationId: string }) =>
        item.organizationId === organization.id;
    return {
        canManageStructure: data.canManageStructure,
        organizations: [organization],
        departments: data.departments.filter(belongs),
        groups: data.groups.filter(belongs),
        locations: data.locations.filter(belongs),
        users: data.users.filter((user) => belongs(user) && !user.isOwner),
    };
}
