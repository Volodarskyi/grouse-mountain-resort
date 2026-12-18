import type { UserRow } from "../model/ownerTypes";

export type EmployeeNode = UserRow & { children?: EmployeeNode[] };

export function descendantIds(users: UserRow[], id: string): Set<string> {
    const descendants = new Set<string>([id]);
    const children = new Map<string, string[]>();
    for (const user of users)
        children.set(user.managerId, [
            ...(children.get(user.managerId) ?? []),
            user.id,
        ]);
    const pending = [id];
    while (pending.length) {
        for (const child of children.get(pending.pop()!) ?? []) {
            if (!descendants.has(child)) {
                descendants.add(child);
                pending.push(child);
            }
        }
    }
    return descendants;
}

export function employeeTree(
    users: UserRow[],
    departmentId: string,
): EmployeeNode[] {
    const rows = users.filter(
        (user) => user.departmentId === departmentId && !user.isOwner,
    );
    const nodes = new Map(
        rows.map((row) => [row.id, { ...row } as EmployeeNode]),
    );
    const roots: EmployeeNode[] = [];
    for (const row of rows) {
        const node = nodes.get(row.id)!;
        const parent = nodes.get(row.managerId);
        // Keep malformed legacy records visible; never construct a recursive cycle.
        if (parent && !descendantIds(rows, row.id).has(parent.id)) {
            (parent.children ??= []).push(node);
        } else roots.push(node);
    }
    return roots;
}
