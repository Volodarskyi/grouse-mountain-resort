export type OrganizationRow = {
    id: string;
    name: string;
    slug: string;
    defaultLocationSlug: string;
    status: "active" | "inactive";
};
export type LocationOption = {
    id: string;
    organizationId: string;
    name: string;
    slug: string;
};

export type OrganizationSummary = OrganizationRow & {
    employeeCount: number;
    departmentCount: number;
};
export type UserRow = {
    id: string;
    email: string;
    firstName: string;
    secondName: string;
    jobTitle: string;
    accessLevel: "super_admin" | "employee";
    organizationId: string;
    locationIds: string[];
    groupIds: string[];
    departmentId: string;
    managerId: string;
    status: string;
    isOwner: boolean;
};
export type OwnerData = {
    canManageStructure: boolean;
    departments: StructureOption[];
    groups: StructureOption[];
    organizations: OrganizationRow[];
    locations: LocationOption[];
    users: UserRow[];
};

export type StructureOption = {
    id: string;
    organizationId: string;
    name: string;
};
