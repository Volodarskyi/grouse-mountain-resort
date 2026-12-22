import type {
    StaffActor,
    StaffDepartment,
    StaffEmployee,
    StaffRole,
} from "../model/staffTypes";

export function departmentWithin(
    departments: StaffDepartment[],
    id: string,
    root: string,
): boolean {
    const seen = new Set<string>();
    while (id && !seen.has(id)) {
        if (id === root) return true;
        seen.add(id);
        id = departments.find((row) => row.id === id)?.parentId ?? "";
    }
    return false;
}

export function managesDepartment(
    actor: StaffActor,
    departments: StaffDepartment[],
    id: string,
): boolean {
    if (actor.superAdmin || actor.role === "organization_admin") return true;
    if (!id) return false;
    if (actor.role === "department_admin")
        return departmentWithin(departments, id, actor.scopeId);
    return (
        actor.role === "group_admin" &&
        departments.find((row) => row.id === id)?.groupId === actor.scopeId
    );
}

export function managesEmployee(
    actor: StaffActor,
    departments: StaffDepartment[],
    employee: Pick<StaffEmployee, "departmentId" | "groupIds">,
): boolean {
    if (actor.superAdmin || actor.role === "organization_admin") return true;
    if (actor.role === "department_admin")
        return managesDepartment(actor, departments, employee.departmentId);
    return (
        actor.role === "group_admin" &&
        employee.groupIds.includes(actor.scopeId)
    );
}

export function canGrant(
    actor: StaffActor,
    departments: StaffDepartment[],
    role: StaffRole,
    scopeId: string,
): boolean {
    if (!role) return !scopeId;
    if (!scopeId) return false;
    if (actor.superAdmin || actor.role === "organization_admin") return true;
    if (role === "department_admin" && actor.role === "department_admin")
        return departmentWithin(departments, scopeId, actor.scopeId);
    return (
        role === "group_admin" &&
        actor.role === "group_admin" &&
        scopeId === actor.scopeId
    );
}
