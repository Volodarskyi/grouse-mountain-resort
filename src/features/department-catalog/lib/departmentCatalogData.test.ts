import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    getDepartmentCatalog,
    saveDepartmentCatalog,
    deleteDepartmentCatalog,
} from "./departmentCatalogData";

const m = vi.hoisted(() => ({
    auth: vi.fn(),
    connect: vi.fn(),
    find: vi.fn(),
    parent: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    used: vi.fn(),
    remove: vi.fn(),
}));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: m.auth }));
vi.mock("@/lib/mongodb", () => ({ connectToMongoDB: m.connect }));
vi.mock("../model/DepartmentCatalog", () => ({
    DepartmentCatalog: {
        find: m.find,
        findById: m.parent,
        create: m.create,
        findByIdAndUpdate: m.update,
        exists: m.used,
        deleteOne: m.remove,
    },
}));
beforeEach(() => vi.resetAllMocks());
const input = {
    id: "kitchen",
    parentId: "food_and_beverage",
    name: "Kitchen",
    description: "Cooking",
};
const lean = (value: unknown) => ({ lean: vi.fn().mockResolvedValue(value) });

describe("department catalog persistence", () => {
    it("returns only catalog fields", async () => {
        m.find.mockReturnValue({
            sort: vi
                .fn()
                .mockReturnValue(
                    lean([{ _id: "bar", name: "Bar", createdAt: new Date() }]),
                ),
        });
        expect(await getDepartmentCatalog()).toEqual([
            { id: "bar", parentId: "", name: "Bar", description: "" },
        ]);
    });
    it("creates a child with a string ID and existing parent", async () => {
        m.parent.mockReturnValue(
            lean({ _id: "food_and_beverage", parentId: "" }),
        );
        m.create.mockResolvedValue({
            toObject: () => ({ _id: "kitchen", ...input }),
        });
        expect(await saveDepartmentCatalog(input)).toEqual(input);
        expect(m.create).toHaveBeenCalledWith({
            _id: "kitchen",
            parentId: "food_and_beverage",
            name: "Kitchen",
            description: "Cooking",
        });
    });
    it("rejects missing parents and indirect cycles before writing", async () => {
        m.parent.mockReturnValueOnce(lean(null));
        await expect(saveDepartmentCatalog(input)).rejects.toMatchObject({
            code: "departmentCatalogParent",
        });
        m.parent
            .mockReturnValueOnce(lean({ parentId: "service" }))
            .mockReturnValueOnce(lean({ parentId: "kitchen" }));
        await expect(
            saveDepartmentCatalog(input, "kitchen"),
        ).rejects.toMatchObject({ code: "departmentCatalogCycle" });
        expect(m.create).not.toHaveBeenCalled();
        expect(m.update).not.toHaveBeenCalled();
    });
    it("keeps ID stable on edits and reports missing records", async () => {
        await expect(saveDepartmentCatalog(input, "bar")).rejects.toMatchObject(
            { code: "invalid" },
        );
        expect(m.connect).not.toHaveBeenCalled();
        m.update.mockReturnValueOnce(
            lean({ _id: "kitchen", name: "New kitchen", parentId: "" }),
        );
        expect(
            await saveDepartmentCatalog(
                { id: "kitchen", name: "New kitchen" },
                "kitchen",
            ),
        ).toMatchObject({ id: "kitchen", name: "New kitchen" });
        m.update.mockReturnValueOnce(lean(null));
        await expect(
            saveDepartmentCatalog(
                { id: "kitchen", name: "Kitchen" },
                "kitchen",
            ),
        ).rejects.toMatchObject({ code: "notFound" });
    });
    it("preserves children when deleting a parent", async () => {
        m.used.mockResolvedValueOnce({ _id: "kitchen" });
        await expect(
            deleteDepartmentCatalog("food_and_beverage"),
        ).rejects.toMatchObject({ code: "departmentCatalogInUse" });
        expect(m.remove).not.toHaveBeenCalled();
        m.used.mockResolvedValue(null);
        m.remove
            .mockResolvedValueOnce({ deletedCount: 1 })
            .mockResolvedValueOnce({ deletedCount: 0 });
        await deleteDepartmentCatalog("kitchen");
        await expect(deleteDepartmentCatalog("kitchen")).rejects.toMatchObject({
            code: "notFound",
        });
    });
    it("requires super admin access before database operations", async () => {
        m.auth.mockRejectedValue(new Error("forbidden"));
        for (const operation of [
            () => getDepartmentCatalog(),
            () => saveDepartmentCatalog(input),
            () => deleteDepartmentCatalog("kitchen"),
        ]) {
            await expect(operation()).rejects.toThrow("forbidden");
        }
        expect(m.connect).not.toHaveBeenCalled();
    });
});
