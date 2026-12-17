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
export type UserRow = {
    id: string;
    email: string;
    firstName: string;
    secondName: string;
    role: string;
    accessLevel: "super_admin" | "employee";
    organizationId: string;
    locations: string[];
    status: string;
    isOwner: boolean;
};
export type OwnerData = {
    organizations: OrganizationRow[];
    locations: LocationOption[];
    users: UserRow[];
};
