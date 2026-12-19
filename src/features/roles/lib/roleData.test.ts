import { beforeEach, describe, expect, it, vi } from "vitest";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { deleteRole, getRoles, saveRole } from "./roleData";

const m = vi.hoisted(() => ({
    auth: vi.fn(),
    connect: vi.fn(),
    find: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
}));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: m.auth }));
vi.mock("@/lib/mongodb", () => ({ connectToMongoDB: m.connect }));
vi.mock("../model/Role", () => ({
    Role: {
        find: m.find,
        create: m.create,
        findByIdAndUpdate: m.update,
        deleteOne: m.delete,
    },
}));

const id = "a".repeat(24);
beforeEach(() => vi.resetAllMocks());

describe("role persistence", () => {
    it("returns an explicit DTO with a stable ID", async () => {
        const lean = vi
            .fn()
            .mockResolvedValue([
                { _id: id, title: "Chef", createdAt: new Date() },
            ]);
        m.find.mockReturnValue({ sort: vi.fn().mockReturnValue({ lean }) });
        expect(await getRoles()).toEqual([
            { id, title: "Chef", description: "" },
        ]);
    });

    it("creates a role and renames it without changing its ID", async () => {
        m.create.mockResolvedValue({
            toObject: () => ({
                _id: id,
                title: "Chef",
                description: "Kitchen",
            }),
        });
        expect(
            await saveRole({
                title: " Chef ",
                description: " Kitchen ",
            }),
        ).toEqual({ id, title: "Chef", description: "Kitchen" });
        expect(m.create).toHaveBeenCalledWith({
            title: "Chef",
            description: "Kitchen",
        });
        m.update.mockReturnValue({
            lean: vi
                .fn()
                .mockResolvedValue({
                    _id: id,
                    title: "Kitchen",
                    description: "",
                }),
        });
        expect(await saveRole({ title: "Kitchen" }, id)).toEqual({
            id,
            title: "Kitchen",
            description: "",
        });
        expect(m.update).toHaveBeenCalledWith(
            id,
            { $set: { title: "Kitchen", description: "" } },
            { new: true, runValidators: true },
        );
    });

    it("rejects invalid IDs before accessing the database", async () => {
        await expect(
            saveRole({ title: "Chef" }, "bad-id"),
        ).rejects.toThrow();
        await expect(deleteRole("bad-id")).rejects.toThrow();
        expect(m.connect).not.toHaveBeenCalled();
    });

    it("reports an update of a missing role", async () => {
        m.update.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
        await expect(
            saveRole({ title: "Chef" }, id),
        ).rejects.toMatchObject({ code: "notFound", status: 404 });
    });

    it("deletes a role and reports a missing one", async () => {
        m.delete
            .mockResolvedValueOnce({ deletedCount: 1 })
            .mockResolvedValueOnce({ deletedCount: 0 });
        await deleteRole(id);
        expect(m.delete).toHaveBeenCalledWith({ _id: id });
        await expect(deleteRole(id)).rejects.toMatchObject({
            code: "notFound",
            status: 404,
        });
    });

    it("checks administrative access for every database operation", async () => {
        m.auth.mockRejectedValue(new InvitationError("forbidden", 403));
        for (const operation of [
            () => getRoles(),
            () => saveRole({ title: "Chef" }),
            () => deleteRole(id),
        ])
            await expect(operation()).rejects.toMatchObject({ status: 403 });
        expect(m.connect).not.toHaveBeenCalled();
    });
});
