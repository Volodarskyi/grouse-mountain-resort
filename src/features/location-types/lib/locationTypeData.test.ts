import { beforeEach, describe, expect, it, vi } from "vitest";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import {
    deleteLocationType,
    getLocationTypes,
    getLocationTypeIcon,
    saveLocationType,
} from "./locationTypeData";

const m = vi.hoisted(() => ({
    auth: vi.fn(),
    connect: vi.fn(),
    find: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findById: vi.fn(),
}));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: m.auth }));
vi.mock("@/lib/mongodb", () => ({ connectToMongoDB: m.connect }));
vi.mock("../model/LocationType", () => ({
    LocationType: {
        find: m.find,
        findById: m.findById,
        create: m.create,
        findByIdAndUpdate: m.update,
        deleteOne: m.delete,
    },
}));

const id = "a".repeat(24);
beforeEach(() => vi.resetAllMocks());

describe("location type persistence", () => {
    it("returns an explicit DTO with a stable ID", async () => {
        const lean = vi
            .fn()
            .mockResolvedValue([
                { _id: id, name: "Resort", createdAt: new Date() },
            ]);
        m.find.mockReturnValue({ sort: vi.fn().mockReturnValue({ lean }) });
        expect(await getLocationTypes()).toEqual([
            { id, name: "Resort", description: "", iconUrl: "" },
        ]);
    });

    it("creates a type and renames it without changing its ID", async () => {
        m.create.mockResolvedValue({
            toObject: () => ({
                _id: id,
                name: "Resort",
                description: "Hotel",
                iconUrl: "",
            }),
        });
        expect(
            await saveLocationType({
                name: " Resort ",
                description: " Hotel ",
            }),
        ).toEqual({ id, name: "Resort", description: "Hotel", iconUrl: "" });
        expect(m.create).toHaveBeenCalledWith({
            name: "Resort",
            description: "Hotel",
        });
        m.update.mockReturnValue({
            lean: vi.fn().mockResolvedValue({
                _id: id,
                name: "Hotel",
                description: "",
                iconUrl: "",
            }),
        });
        expect(await saveLocationType({ name: "Hotel" }, id)).toEqual({
            id,
            name: "Hotel",
            description: "",
            iconUrl: "",
        });
        expect(m.update).toHaveBeenCalledWith(
            id,
            { $set: { name: "Hotel", description: "" } },
            { new: true, runValidators: true },
        );
    });

    it("rejects invalid IDs before accessing the database", async () => {
        await expect(
            saveLocationType({ name: "Resort" }, "bad-id"),
        ).rejects.toThrow();
        await expect(deleteLocationType("bad-id")).rejects.toThrow();
        expect(m.connect).not.toHaveBeenCalled();
    });

    it("reports an update of a missing type", async () => {
        m.update.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
        await expect(
            saveLocationType({ name: "Resort" }, id),
        ).rejects.toMatchObject({ code: "notFound", status: 404 });
    });

    it("deletes an unused type and reports a missing one", async () => {
        m.delete
            .mockResolvedValueOnce({ deletedCount: 1 })
            .mockResolvedValueOnce({ deletedCount: 0 });
        await deleteLocationType(id);
        expect(m.delete).toHaveBeenCalledWith({ _id: id });
        await expect(deleteLocationType(id)).rejects.toMatchObject({
            code: "notFound",
            status: 404,
        });
    });

    it("checks administrative access for every database operation", async () => {
        m.auth.mockRejectedValue(new InvitationError("forbidden", 403));
        for (const operation of [
            () => getLocationTypes(),
            () => saveLocationType({ name: "Resort" }),
            () => deleteLocationType(id),
        ])
            await expect(operation()).rejects.toMatchObject({ status: 403 });
        expect(m.connect).not.toHaveBeenCalled();
    });
});

describe("location type icon persistence", () => {
    const svg =
        '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h1v1z"/></svg>';
    it("saves SVG content and exposes only its image URL", async () => {
        m.create.mockResolvedValue({
            toObject: () => ({
                _id: id,
                name: "Cafe",
                iconSvg: svg,
                updatedAt: new Date(1234),
            }),
        });
        const row = await saveLocationType({ name: "Cafe", iconSvg: svg });
        expect(m.create).toHaveBeenCalledWith({
            name: "Cafe",
            description: "",
            iconSvg: svg,
        });
        expect(row.iconUrl).toBe(`/api/owner/location-types/${id}/icon?v=1234`);
        expect(row).not.toHaveProperty("iconSvg");
    });
    it("reads stored SVG and reports absent icons", async () => {
        const lean = vi
            .fn()
            .mockResolvedValueOnce({ iconSvg: svg })
            .mockResolvedValueOnce(null);
        m.findById.mockReturnValue({
            select: vi.fn().mockReturnValue({ lean }),
        });
        expect(await getLocationTypeIcon(id)).toBe(svg);
        await expect(getLocationTypeIcon(id)).rejects.toMatchObject({
            status: 404,
        });
    });
    it("requires authentication before reading SVG", async () => {
        m.auth.mockRejectedValue(new InvitationError("unauthenticated", 401));
        await expect(getLocationTypeIcon(id)).rejects.toMatchObject({
            status: 401,
        });
        expect(m.connect).not.toHaveBeenCalled();
    });
});

it("preserves an omitted icon on edit and explicitly clears a removed icon", async () => {
    m.update.mockReturnValue({
        lean: vi
            .fn()
            .mockResolvedValue({ _id: id, name: "Cafe", description: "" }),
    });
    await saveLocationType({ name: "Cafe" }, id);
    expect(m.update.mock.calls[0][1].$set).not.toHaveProperty("iconSvg");
    await saveLocationType({ name: "Cafe", iconSvg: "" }, id);
    expect(m.update.mock.calls[1][1].$set.iconSvg).toBe("");
});
