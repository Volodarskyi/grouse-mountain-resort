import { beforeEach, describe, expect, it, vi } from "vitest";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { deleteJobTitle, getJobTitles, saveJobTitle } from "./jobTitleData";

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
vi.mock("../model/JobTitle", () => ({
    JobTitle: {
        find: m.find,
        create: m.create,
        findByIdAndUpdate: m.update,
        deleteOne: m.delete,
    },
}));

const id = "a".repeat(24);
beforeEach(() => vi.resetAllMocks());

describe("job title persistence", () => {
    it("returns an explicit DTO with a stable ID", async () => {
        const lean = vi
            .fn()
            .mockResolvedValue([
                { _id: id, jobTitle: "Chef", createdAt: new Date() },
            ]);
        m.find.mockReturnValue({ sort: vi.fn().mockReturnValue({ lean }) });
        expect(await getJobTitles()).toEqual([
            { id, jobTitle: "Chef", description: "" },
        ]);
    });

    it("creates a job title and renames it without changing its ID", async () => {
        m.create.mockResolvedValue({
            toObject: () => ({
                _id: id,
                jobTitle: "Chef",
                description: "Kitchen",
            }),
        });
        expect(
            await saveJobTitle({
                jobTitle: " Chef ",
                description: " Kitchen ",
            }),
        ).toEqual({ id, jobTitle: "Chef", description: "Kitchen" });
        expect(m.create).toHaveBeenCalledWith({
            jobTitle: "Chef",
            description: "Kitchen",
        });
        m.update.mockReturnValue({
            lean: vi
                .fn()
                .mockResolvedValue({
                    _id: id,
                    jobTitle: "Kitchen",
                    description: "",
                }),
        });
        expect(await saveJobTitle({ jobTitle: "Kitchen" }, id)).toEqual({
            id,
            jobTitle: "Kitchen",
            description: "",
        });
        expect(m.update).toHaveBeenCalledWith(
            id,
            { $set: { jobTitle: "Kitchen", description: "" } },
            { new: true, runValidators: true },
        );
    });

    it("rejects invalid IDs before accessing the database", async () => {
        await expect(
            saveJobTitle({ jobTitle: "Chef" }, "bad-id"),
        ).rejects.toThrow();
        await expect(deleteJobTitle("bad-id")).rejects.toThrow();
        expect(m.connect).not.toHaveBeenCalled();
    });

    it("reports an update of a missing job title", async () => {
        m.update.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
        await expect(
            saveJobTitle({ jobTitle: "Chef" }, id),
        ).rejects.toMatchObject({ code: "notFound", status: 404 });
    });

    it("deletes a job title and reports a missing one", async () => {
        m.delete
            .mockResolvedValueOnce({ deletedCount: 1 })
            .mockResolvedValueOnce({ deletedCount: 0 });
        await deleteJobTitle(id);
        expect(m.delete).toHaveBeenCalledWith({ _id: id });
        await expect(deleteJobTitle(id)).rejects.toMatchObject({
            code: "notFound",
            status: 404,
        });
    });

    it("checks administrative access for every database operation", async () => {
        m.auth.mockRejectedValue(new InvitationError("forbidden", 403));
        for (const operation of [
            () => getJobTitles(),
            () => saveJobTitle({ jobTitle: "Chef" }),
            () => deleteJobTitle(id),
        ])
            await expect(operation()).rejects.toMatchObject({ status: 403 });
        expect(m.connect).not.toHaveBeenCalled();
    });
});
