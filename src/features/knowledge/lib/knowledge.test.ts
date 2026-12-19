import { beforeEach, describe, expect, it, vi } from "vitest";
import { assignKnowledge, completeKnowledge, getKnowledge } from "./knowledge";
import { assignmentSchema } from "./knowledgeValidation";

const mocks = vi.hoisted(() => ({
    access: vi.fn(),
    employee: vi.fn(),
    employees: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    findOne: vi.fn(),
    find: vi.fn(),
    recipe: vi.fn(),
    recipes: vi.fn(),
    departments: vi.fn(),
}));
vi.mock("@/features/auth/lib/tenantAccess", () => ({
    requireLocationAccess: mocks.access,
}));
vi.mock("@/features/users/model/User", () => ({
    User: { findOne: mocks.employee, find: mocks.employees },
}));
vi.mock("@/features/recipes/model/Recipe", () => ({
    default: { findOne: mocks.recipe, find: mocks.recipes },
}));
vi.mock("@/features/departments/model/Department", () => ({
    Department: { find: mocks.departments },
}));
vi.mock("../model/KnowledgeAssignment", () => ({
    KnowledgeAssignment: {
        create: mocks.create,
        updateOne: mocks.update,
        findOne: mocks.findOne,
        find: mocks.find,
    },
}));

const params = { organizationSlug: "resort", locationSlug: "cafe" };
const managerId = "a".repeat(24);
const employeeId = "b".repeat(24);
const id = "c".repeat(24);
const input = {
    employeeId,
    recipeCode: "BURGER",
};
const recipe = {
    code: "BURGER",
    name: "Burger",
    videoUrl: "https://youtu.be/dQw4w9WgXcQ",
};
const assignment = {
    ...input,
    title: recipe.name,
    videoUrl: recipe.videoUrl,
    _id: id,
    managerId,
    completedAt: null,
};

beforeEach(() => {
    vi.resetAllMocks();
    mocks.access.mockResolvedValue({
        organization: { _id: "org" },
        location: { _id: "location" },
        user: { id: managerId, firstName: "Sam", secondName: "Lee" },
    });
    mocks.employee.mockReturnValue({
        lean: vi.fn().mockResolvedValue({
            _id: employeeId,
            firstName: "Alex",
            secondName: "Taylor",
        }),
    });
    mocks.create.mockResolvedValue({ toObject: () => assignment });
    mocks.update.mockResolvedValue({ matchedCount: 1 });
    mocks.recipe.mockReturnValue({ lean: vi.fn().mockResolvedValue(recipe) });
});

describe("knowledge assignments", () => {
    it("shows Manage to a super administrator without reports or assignments", async () => {
        mocks.access.mockResolvedValue({
            organization: { _id: "org" },
            location: { _id: "location" },
            user: { id: managerId, accessLevel: "super_admin" },
        });
        mocks.employees.mockReturnValue({
            select: () => ({ sort: () => ({ lean: async () => [] }) }),
        });
        mocks.find.mockReturnValue({ sort: () => ({ lean: async () => [] }) });
        const data = await getKnowledge(params);
        expect(data.canManage).toBe(true);
        expect(mocks.employees).toHaveBeenCalledWith({
            organizationId: "org",
            status: "active",
            $or: [
                { locationIds: "location" },
                { locationIds: { $exists: false }, locations: "location" },
            ],
        });
        expect(mocks.find).toHaveBeenCalledWith({
            organizationId: "org",
            locationId: "location",
        });
    });

    it("keeps Manage hidden for ordinary employees without reports or assignments", async () => {
        mocks.employees.mockReturnValue({
            select: () => ({ sort: () => ({ lean: async () => [] }) }),
        });
        mocks.find.mockReturnValue({ sort: () => ({ lean: async () => [] }) });
        expect((await getKnowledge(params)).canManage).toBe(false);
    });

    it("lets a super administrator assign a recipe video to any active employee of this location", async () => {
        mocks.access.mockResolvedValue({
            organization: { _id: "org" },
            location: { _id: "location" },
            user: { id: managerId, accessLevel: "super_admin" },
        });
        await assignKnowledge(params, input);
        expect(mocks.employee).toHaveBeenCalledWith({
            _id: employeeId,
            organizationId: "org",
            status: "active",
            $or: [
                { locationIds: "location" },
                { locationIds: { $exists: false }, locations: "location" },
            ],
        });
        expect(mocks.create).toHaveBeenCalled();
    });

    it("shows a super administrator assignments created by other managers", async () => {
        mocks.access.mockResolvedValue({
            organization: { _id: "org" },
            location: { _id: "location" },
            user: { id: managerId, accessLevel: "super_admin" },
        });
        mocks.employees.mockReturnValue({
            select: () => ({
                sort: () => ({
                    lean: async () => [
                        {
                            _id: employeeId,
                            firstName: "Alex",
                            secondName: "Taylor",
                        },
                    ],
                }),
            }),
        });
        mocks.find.mockReturnValue({
            sort: () => ({
                lean: async () => [{ ...assignment, managerId: "another" }],
            }),
        });
        const data = await getKnowledge(params);
        expect(data.assigned).toHaveLength(1);
        expect(data.assigned[0].employeeName).toBe("Alex Taylor");
    });

    it("requires a recipe code and employee id instead of accepting arbitrary video links", () => {
        expect(
            assignmentSchema.parse({ ...input, recipeCode: "  BURGER  " })
                .recipeCode,
        ).toBe("BURGER");
        expect(
            assignmentSchema.safeParse({ ...input, recipeCode: " " }).success,
        ).toBe(false);
        expect(
            assignmentSchema.safeParse({ ...input, employeeId: "other" })
                .success,
        ).toBe(false);
    });

    it("assigns only to an active direct report in the tenant location", async () => {
        expect(await assignKnowledge(params, input)).toMatchObject({
            id,
            employeeName: "Alex Taylor",
            completedAt: null,
        });
        expect(mocks.employee).toHaveBeenCalledWith({
            _id: employeeId,
            organizationId: "org",
            managerId,
            status: "active",
            $or: [
                { locationIds: "location" },
                { locationIds: { $exists: false }, locations: "location" },
            ],
        });
        expect(mocks.create).toHaveBeenCalledWith({
            ...input,
            title: recipe.name,
            videoUrl: recipe.videoUrl,
            organizationId: "org",
            locationId: "location",
            managerId,
        });
        expect(mocks.recipe).toHaveBeenCalledWith({
            organizationId: "org",
            locationIds: "location",
            code: "BURGER",
        });
    });

    it.each([
        null,
        { ...recipe, videoUrl: "" },
        { ...recipe, videoUrl: "https://example.com/video" },
    ])(
        "rejects missing, unavailable or invalid recipe videos",
        async (value) => {
            mocks.recipe.mockReturnValue({
                lean: vi.fn().mockResolvedValue(value),
            });
            await expect(assignKnowledge(params, input)).rejects.toMatchObject({
                status: 400,
            });
            expect(mocks.create).not.toHaveBeenCalled();
        },
    );

    it("takes the video and title from the stored recipe rather than the submitted values", async () => {
        await assignKnowledge(params, {
            ...input,
            title: "Fake",
            videoUrl: "https://example.com/fake",
        });
        expect(mocks.create).toHaveBeenCalledWith(
            expect.objectContaining({
                title: recipe.name,
                videoUrl: recipe.videoUrl,
            }),
        );
    });

    it("rejects recipients who are not the manager's direct reports", async () => {
        mocks.employee.mockReturnValue({
            lean: vi.fn().mockResolvedValue(null),
        });
        await expect(assignKnowledge(params, input)).rejects.toMatchObject({
            status: 403,
        });
        expect(mocks.create).not.toHaveBeenCalled();
    });

    it("does not read employee or assignment data without tenant access", async () => {
        mocks.access.mockRejectedValue(new Error("forbidden"));
        await expect(assignKnowledge(params, input)).rejects.toThrow(
            "forbidden",
        );
        expect(mocks.employee).not.toHaveBeenCalled();
        expect(mocks.create).not.toHaveBeenCalled();
    });

    it("retains the first completion timestamp and scopes updates to the recipient", async () => {
        mocks.findOne.mockReturnValue({
            lean: vi.fn().mockResolvedValue({
                ...assignment,
                completedAt: new Date("2026-12-01T00:00:00Z"),
            }),
        });
        const row = await completeKnowledge(params, { id });
        expect(row.completedAt).toBe("2026-12-01T00:00:00.000Z");
        expect(mocks.update).toHaveBeenCalledWith(
            {
                _id: id,
                organizationId: "org",
                locationId: "location",
                employeeId: managerId,
                completedAt: null,
            },
            { $set: { completedAt: expect.any(Date) } },
        );
        expect(mocks.findOne).toHaveBeenCalledWith({
            _id: id,
            organizationId: "org",
            locationId: "location",
            employeeId: managerId,
        });
    });

    it("rejects completion of an assignment belonging to another employee or tenant", async () => {
        mocks.findOne.mockReturnValue({
            lean: vi.fn().mockResolvedValue(null),
        });
        await expect(completeKnowledge(params, { id })).rejects.toMatchObject({
            status: 404,
        });
    });

    it("separates personal videos from manager assignments", async () => {
        mocks.employees.mockReturnValue({
            select: () => ({
                sort: () => ({
                    lean: async () => [
                        {
                            _id: employeeId,
                            firstName: "Alex",
                            secondName: "Taylor",
                        },
                    ],
                }),
            }),
        });
        mocks.find.mockReturnValue({
            sort: () => ({
                lean: async () => [
                    assignment,
                    {
                        ...assignment,
                        _id: "d".repeat(24),
                        employeeId: managerId,
                        managerId: "another",
                    },
                ],
            }),
        });
        const data = await getKnowledge(params);
        expect(data.own).toHaveLength(1);
        expect(data.assigned).toHaveLength(1);
        expect(data.assigned[0].employeeName).toBe("Alex Taylor");
        expect(mocks.find).toHaveBeenCalledWith({
            organizationId: "org",
            locationId: "location",
            $or: [{ employeeId: managerId }, { managerId }],
        });
    });

    it("loads only recipe videos and departments available in this management scope", async () => {
        mocks.employees.mockReturnValue({
            select: () => ({
                sort: () => ({
                    lean: async () => [
                        {
                            _id: employeeId,
                            firstName: "Alex",
                            secondName: "Taylor",
                            departmentId: "dept",
                        },
                    ],
                }),
            }),
        });
        mocks.departments.mockReturnValue({
            sort: () => ({
                lean: async () => [{ _id: "dept", name: "Kitchen" }],
            }),
        });
        mocks.recipes.mockReturnValue({
            select: () => ({
                sort: () => ({
                    lean: async () => [
                        recipe,
                        {
                            ...recipe,
                            code: "INVALID",
                            videoUrl: "https://example.com",
                        },
                        { ...recipe, code: "EMPTY", videoUrl: "" },
                    ],
                }),
            }),
        });
        mocks.find.mockReturnValue({ sort: () => ({ lean: async () => [] }) });
        const data = await getKnowledge(params, true);
        expect(data.recipes).toEqual([recipe]);
        expect(data.departments).toEqual([{ id: "dept", name: "Kitchen" }]);
        expect(mocks.departments).toHaveBeenCalledWith({
            organizationId: "org",
            _id: { $in: ["dept"] },
        });
        expect(mocks.recipes).toHaveBeenCalledWith({
            organizationId: "org",
            locationIds: "location",
            videoUrl: { $ne: "" },
        });
    });
});
