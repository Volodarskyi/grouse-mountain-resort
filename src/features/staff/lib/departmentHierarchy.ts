import type { StaffDepartment } from "../model/staffTypes";

type CatalogEntry = { id: string; parentId: string; name: string };

/** Recover catalog relationships omitted by older department records. */
export function departmentHierarchy(
    departments: StaffDepartment[],
    catalog: CatalogEntry[],
): StaffDepartment[] {
    const rows = departments.map((department) => {
        const matches = catalog.filter(
            (entry) => entry.name === department.name,
        );
        return {
            ...department,
            catalogId:
                department.catalogId ||
                (matches.length === 1 ? matches[0].id : ""),
        };
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    for (const row of rows) {
        if (row.parentId && byId.has(row.parentId)) continue;
        const catalogParent = catalog.find(
            (entry) => entry.id === row.catalogId,
        )?.parentId;
        if (!catalogParent) continue;
        const parents = rows.filter(
            (parent) =>
                parent.id !== row.id && parent.catalogId === catalogParent,
        );
        if (parents.length === 1) row.parentId = parents[0].id;
    }
    for (const row of rows) {
        const seen = new Set([row.id]);
        let parent = byId.get(row.parentId);
        while (parent && !seen.has(parent.id)) {
            seen.add(parent.id);
            parent = byId.get(parent.parentId);
        }
        if (parent) row.parentId = "";
    }
    for (const row of rows) {
        if (row.groupId) continue;
        let parent = byId.get(row.parentId);
        const seen = new Set([row.id]);
        while (parent && !seen.has(parent.id)) {
            seen.add(parent.id);
            if (parent.groupId) {
                row.groupId = parent.groupId;
                break;
            }
            parent = byId.get(parent.parentId);
        }
    }
    return rows;
}
