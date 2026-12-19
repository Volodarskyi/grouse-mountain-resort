export type KnowledgeParams = {
    organizationSlug: string;
    locationSlug: string;
};

export type KnowledgeRow = {
    id: string;
    title: string;
    videoUrl: string;
    employeeId: string;
    employeeName: string;
    completedAt: string | null;
};

export type KnowledgeData = {
    canManage: boolean;
    employees: { id: string; name: string; departmentId: string }[];
    departments: { id: string; name: string }[];
    recipes: { code: string; name: string; videoUrl: string }[];
    assigned: KnowledgeRow[];
    own: KnowledgeRow[];
};
