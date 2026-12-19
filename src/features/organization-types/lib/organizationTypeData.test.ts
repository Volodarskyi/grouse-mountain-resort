import { beforeEach, describe, expect, it, vi } from "vitest";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import {
    deleteOrganizationType,
    getOrganizationTypes,
    saveOrganizationType,
} from "./organizationTypeData";

const m = vi.hoisted(() => ({
    auth: vi.fn(),
    connect: vi.fn(),
    find: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    used: vi.fn(),
}));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: m.auth }));
vi.mock("@/lib/mongodb", () => ({ connectToMongoDB: m.connect }));
vi.mock("../model/OrganizationType", () => ({
    OrganizationType: {
        find: m.find,
        create: m.create,
        findByIdAndUpdate: m.update,
        deleteOne: m.delete,
    },
}));
vi.mock("@/features/organizations/model/Organization", () => ({
    default: { exists: m.used },
}));

const id = "a".repeat(24);
beforeEach(() => vi.resetAllMocks());

describe("organization type persistence", () => {
    it("returns an explicit DTO with a stable ID", async () => {
        const lean = vi
            .fn()
            .mockResolvedValue([
                { _id: id, name: "Resort", createdAt: new Date() },
            ]);
        m.find.mockReturnValue({ sort: vi.fn().mockReturnValue({ lean }) });
        expect(await getOrganizationTypes()).toEqual([
            { id, name: "Resort", description: "" },
        ]);
    });

    it("creates a type and renames it without changing its ID", async () => {
        m.create.mockResolvedValue({
            toObject: () => ({ _id: id, name: "Resort", description: "Hotel" }),
        });
        expect(
            await saveOrganizationType({
                name: " Resort ",
                description: " Hotel ",
            }),
        ).toEqual({ id, name: "Resort", description: "Hotel" });
        expect(m.create).toHaveBeenCalledWith({
            name: "Resort",
            description: "Hotel",
        });
        m.update.mockReturnValue({
            lean: vi
                .fn()
                .mockResolvedValue({ _id: id, name: "Hotel", description: "" }),
        });
        expect(await saveOrganizationType({ name: "Hotel" }, id)).toEqual({
            id,
            name: "Hotel",
            description: "",
        });
        expect(m.update).toHaveBeenCalledWith(
            id,
            { $set: { name: "Hotel", description: "" } },
            { new: true, runValidators: true },
        );
    });

    it("rejects invalid IDs before accessing the database", async () => {
        await expect(
            saveOrganizationType({ name: "Resort" }, "bad-id"),
        ).rejects.toThrow();
        await expect(deleteOrganizationType("bad-id")).rejects.toThrow();
        expect(m.connect).not.toHaveBeenCalled();
    });

    it("reports an update of a missing type", async () => {
        m.update.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
        await expect(
            saveOrganizationType({ name: "Resort" }, id),
        ).rejects.toMatchObject({ code: "notFound", status: 404 });
    });

    it("keeps types referenced by organizations, including inactive organizations", async () => {
        m.used.mockResolvedValue({ _id: "b".repeat(24) });
        await expect(deleteOrganizationType(id)).rejects.toMatchObject({
            code: "organizationTypeInUse",
            status: 409,
        });
        expect(m.used).toHaveBeenCalledWith({ organizationTypeId: id });
        expect(m.delete).not.toHaveBeenCalled();
    });

    it("deletes an unused type and reports a missing one", async () => {
        m.used.mockResolvedValue(null);
        m.delete
            .mockResolvedValueOnce({ deletedCount: 1 })
            .mockResolvedValueOnce({ deletedCount: 0 });
        await deleteOrganizationType(id);
        expect(m.delete).toHaveBeenCalledWith({ _id: id });
        await expect(deleteOrganizationType(id)).rejects.toMatchObject({
            code: "notFound",
            status: 404,
        });
    });

    it("checks administrative access for every database operation", async () => {
        m.auth.mockRejectedValue(new InvitationError("forbidden", 403));
        for (const operation of [
            () => getOrganizationTypes(),
            () => saveOrganizationType({ name: "Resort" }),
            () => deleteOrganizationType(id),
        ])
            await expect(operation()).rejects.toMatchObject({ status: 403 });
        expect(m.connect).not.toHaveBeenCalled();
    });
});
