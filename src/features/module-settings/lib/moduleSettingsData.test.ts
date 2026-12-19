import { beforeEach, expect, it, vi } from "vitest";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { getModuleSettings, saveModuleSettings } from "./moduleSettingsData";
import { resolveModuleCatalog } from "./moduleCatalog";

const mocks = vi.hoisted(() => ({
    auth: vi.fn(),
    connect: vi.fn(),
    locations: vi.fn(),
    departments: vi.fn(),
    find: vi.fn(),
    update: vi.fn(),
    lean: vi.fn(),
}));
vi.mock("@/features/auth/lib/session", () => ({
    requireSuperAdmin: mocks.auth,
}));
vi.mock("@/lib/mongodb", () => ({ connectToMongoDB: mocks.connect }));
vi.mock("@/features/location-types/lib/locationTypeData", () => ({
    getLocationTypes: mocks.locations,
}));
vi.mock("@/features/department-catalog/lib/departmentCatalogData", () => ({
    getDepartmentCatalog: mocks.departments,
}));
vi.mock("../model/ModuleSettings", () => ({
    ModuleSettings: { find: mocks.find, findOneAndUpdate: mocks.update },
}));
beforeEach(() => {
    vi.resetAllMocks();
    mocks.locations.mockResolvedValue([{ id: "a".repeat(24) }]);
    mocks.departments.mockResolvedValue([{ id: "kitchen" }]);
    mocks.find.mockReturnValue({ lean: mocks.lean });
    mocks.update.mockReturnValue({ lean: mocks.lean });
});
const { slug: _slug, icon: _icon, ...defaults } = resolveModuleCatalog("en")[0];
const input = { ...defaults, locale: "en" };

it("requires existing owner authorization for reading and writing", async () => {
    mocks.auth.mockRejectedValue(new InvitationError("unauthorized", 403));
    await expect(getModuleSettings("en")).rejects.toMatchObject({
        status: 403,
    });
    await expect(saveModuleSettings("skills", input)).rejects.toMatchObject({
        status: 403,
    });
    expect(mocks.find).not.toHaveBeenCalled();
    expect(mocks.update).not.toHaveBeenCalled();
});
it("rejects catalog selections that do not exist before writing", async () => {
    await expect(
        saveModuleSettings("skills", {
            ...input,
            locationTypeIds: ["b".repeat(24)],
        }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
        saveModuleSettings("skills", { ...input, departmentIds: ["missing"] }),
    ).rejects.toMatchObject({ status: 400 });
    expect(mocks.update).not.toHaveBeenCalled();
});
it("updates only the selected translation and persists availability with the module", async () => {
    mocks.lean.mockResolvedValue({
        slug: "skills",
        allLocationTypes: false,
        locationTypeIds: ["a".repeat(24)],
        allDepartments: true,
        departmentIds: [],
        translations: {
            en: {
                name: "New skills",
                description: "Saved",
                submodules: defaults.submodules,
            },
        },
    });
    const saved = await saveModuleSettings("skills", {
        ...input,
        name: "New skills",
        description: "Saved",
        allLocationTypes: false,
        locationTypeIds: ["a".repeat(24)],
        allDepartments: true,
    });
    const update = mocks.update.mock.calls[0][1].$set;
    expect(update["translations.en"].name).toBe("New skills");
    expect(update["translations.fr"]).toBeUndefined();
    expect(update.allDepartments).toBe(true);
    expect(saved.name).toBe("New skills");
    expect(saved.locationTypeIds).toEqual(["a".repeat(24)]);
});
