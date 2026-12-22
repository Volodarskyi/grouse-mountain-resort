export type StaffRole =
    | ""
    | "organization_admin"
    | "department_admin"
    | "group_admin";
export type StaffDepartment = {
    id: string;
    name: string;
    catalogId: string;
    parentId: string;
    groupId: string;
};
export type StaffEmployee = {
    id: string;
    firstName: string;
    secondName: string;
    email: string;
    jobTitle: string;
    jobTitleId: string;
    departmentId: string;
    managerId: string;
    groupIds: string[];
    locationIds: string[];
    status: string;
    staffAdminRole: StaffRole;
    staffAdminScopeId: string;
};
export type StaffActor = {
    id: string;
    organizationId: string;
    superAdmin: boolean;
    role: StaffRole;
    scopeId: string;
};
export type StaffData = {
    organization: { id: string; slug: string; name: string };
    actor: StaffActor;
    departments: StaffDepartment[];
    employees: StaffEmployee[];
    catalog: { id: string; parentId: string; name: string }[];
    jobTitles: { id: string; name: string }[];
    groups: { id: string; name: string }[];
    locations: { id: string; name: string }[];
};
