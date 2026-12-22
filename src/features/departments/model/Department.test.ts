import { afterEach, expect, it, vi } from "vitest";

afterEach(async () => {
    const mongoose = await import("mongoose");
    if (mongoose.models.Department) mongoose.deleteModel("Department");
    vi.resetModules();
});

it("replaces a cached pre-hierarchy model instead of discarding the saved parent", async () => {
    vi.resetModules();
    const mongoose = await import("mongoose");
    if (mongoose.models.Department) mongoose.deleteModel("Department");
    mongoose.model(
        "Department",
        new mongoose.Schema({
            name: String,
            organizationId: mongoose.Schema.Types.ObjectId,
        }),
    );
    const { Department } = await import("./Department");
    const organizationId = new mongoose.Types.ObjectId();
    const parentId = new mongoose.Types.ObjectId();
    const document = new Department({
        name: "Kitchen",
        organizationId,
        parentId,
        catalogId: "kitchen",
    });
    await document.validate();
    expect(document.toObject().parentId.toString()).toBe(parentId.toString());
    expect(document.toObject().catalogId).toBe("kitchen");
    expect(document.parentId.toString()).toBe(parentId.toString());
});
