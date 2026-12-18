import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    getOwnerData,
    saveOrganization,
    updateOrganizationDetails,
    deactivateOrganization,
    deleteOrganization,
    createManagedUser,
    updateManagedUser,
    deleteManagedUser,
    sendManagedInvitation,
} from "./ownerData";
const m = vi.hoisted(() => ({
    auth: vi.fn(),
    orgFind: vi.fn(),
    orgExists: vi.fn(),
    orgById: vi.fn(),
    orgCreate: vi.fn(),
    orgUpdate: vi.fn(),
    saveLogo: vi.fn(),
    orgDelete: vi.fn(),
    locationFind: vi.fn(),
    locationCount: vi.fn(),
    userFind: vi.fn(),
    userFindOne: vi.fn(),
    userUpdate: vi.fn(),
    userCreate: vi.fn(),
    userInvite: vi.fn(),
    userInit: vi.fn(),
    sessions: vi.fn(),
    email: vi.fn(),
    collections: vi.fn(),
    dependency: vi.fn(),
    departmentFind: vi.fn(),
    departmentUpdate: vi.fn(),
    userExists: vi.fn(),
}));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: m.auth }));
vi.mock("./organizationLogos", () => ({ saveOrganizationLogo: m.saveLogo }));
vi.mock("@/features/auth/model/Session", () => ({
    Session: { deleteMany: m.sessions },
}));
vi.mock("@/features/organizations/model/Organization", () => ({
    default: {
        find: m.orgFind,
        exists: m.orgExists,
        findById: m.orgById,
        create: m.orgCreate,
        updateOne: m.orgUpdate,
        deleteOne: m.orgDelete,
        collection: { name: "organizations" },
    },
}));
vi.mock("@/features/locations/model/Location", () => ({
    default: { find: m.locationFind, countDocuments: m.locationCount },
}));
vi.mock("@/features/users/model/User", () => ({
    User: {
        find: m.userFind,
        findOne: m.userFindOne,
        updateOne: m.userUpdate,
        create: m.userCreate,
        findOneAndUpdate: m.userInvite,
        init: m.userInit,
        exists: m.userExists,
    },
}));
vi.mock("@/features/departments/model/Department", () => ({
    Department: {
        findOne: m.departmentFind,
        updateOne: m.departmentUpdate,
    },
}));
vi.mock("@/features/groups/model/EmployeeGroup", () => ({ EmployeeGroup: {} }));
vi.mock("@/lib/email/sendEmail", () => ({ sendEmail: m.email }));
vi.mock("mongoose", () => ({
    default: {
        Types: {
            ObjectId: class {
                constructor(public value: string) {}
            },
        },
        connection: {
            transaction: async (
                write: (session: unknown) => Promise<unknown>,
            ) => write(undefined),
            db: {
                listCollections: () => ({ toArray: m.collections }),
                collection: () => ({ findOne: m.dependency }),
            },
        },
    },
}));
const id = "a".repeat(24),
    orgId = "b".repeat(24),
    locId = "c".repeat(24);
const profile = {
    email: "employee@example.com",
    firstName: "Alex",
    secondName: "Taylor",
    jobTitle: "Chef",
    accessLevel: "employee" as const,
    organizationId: orgId,
    locationIds: [locId],
    departmentId: "e".repeat(24),
    managerId: "",
    groupIds: [],
};
const row = { _id: id, ...profile, status: "active", updatedAt: new Date() };
function user(value: unknown) {
    m.userFindOne.mockReturnValue({
        select: vi
            .fn()
            .mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }),
    });
}
beforeEach(() => {
    vi.resetAllMocks();
    m.auth.mockResolvedValue({
        id: "d".repeat(24),
        accessLevel: "super_admin",
    });
    m.orgExists.mockResolvedValue({ _id: orgId });
    m.locationCount.mockResolvedValue(1);
    m.userCreate.mockResolvedValue([{ _id: id }]);
    m.userUpdate.mockResolvedValue({ matchedCount: 1 });
    m.departmentFind.mockReturnValue({
        lean: vi.fn().mockResolvedValue({
            _id: profile.departmentId,
            organizationId: orgId,
        }),
    });
    m.departmentUpdate.mockResolvedValue({ matchedCount: 1 });
    m.userExists.mockImplementation((filter) => {
        const value = filter.bootstrapOwnerKey ? { _id: id } : null;
        return Object.assign(Promise.resolve(value), {
            session: vi.fn().mockResolvedValue(value),
        });
    });
    user(row);
});
describe("owner data operations", () => {
    it("deactivates the organization without changing or deleting related data", async () => {
        m.orgUpdate.mockResolvedValue({ matchedCount: 1 });
        await deactivateOrganization(id);
        expect(m.orgUpdate).toHaveBeenCalledWith(
            { _id: id },
            { $set: { status: "inactive" } },
        );
        expect(m.orgDelete).not.toHaveBeenCalled();
        expect(m.userUpdate).not.toHaveBeenCalled();
    });
    it("reports a missing organization during deactivation", async () => {
        m.orgUpdate.mockResolvedValue({ matchedCount: 0 });
        await expect(deactivateOrganization(id)).rejects.toMatchObject({
            code: "notFound",
            status: 404,
        });
    });
    it("edits name without changing the existing slug, status or logo", async () => {
        m.orgById.mockReturnValue({
            lean: vi.fn().mockResolvedValue({
                _id: id,
                name: "Resort",
                slug: "stable-resort",
                status: "inactive",
                logoUrl: "/assets/logo.png",
            }),
        });
        await updateOrganizationDetails(id, {
            name: " Renamed Resort ",
            logo: null,
        });
        expect(m.orgUpdate).toHaveBeenCalledWith(
            { _id: id },
            { $set: { name: "Renamed Resort" } },
        );
        expect(m.saveLogo).not.toHaveBeenCalled();
    });
    it("saves a replacement logo in the existing organization's namespace", async () => {
        m.orgById.mockReturnValue({
            lean: vi.fn().mockResolvedValue({
                _id: id,
                slug: "stable-resort",
                status: "inactive",
            }),
        });
        const logo = new File(["logo"], "logo.png", { type: "image/png" });
        m.saveLogo.mockResolvedValue(
            "https://storage.example.com/new-logo.png",
        );
        await updateOrganizationDetails(id, { name: "Updated", logo });
        expect(m.saveLogo).toHaveBeenCalledWith(logo, "stable-resort");
        expect(m.orgUpdate).toHaveBeenCalledWith(
            { _id: id },
            {
                $set: {
                    name: "Updated",
                    logoUrl: "https://storage.example.com/new-logo.png",
                },
            },
        );
    });
    it("does not upload a logo when editing a missing organization", async () => {
        m.orgById.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
        await expect(
            updateOrganizationDetails(id, {
                name: "Updated",
                logo: new File(["logo"], "logo.png"),
            }),
        ).rejects.toMatchObject({ code: "notFound" });
        expect(m.saveLogo).not.toHaveBeenCalled();
    });
    it("returns only directory fields, excluding credentials and invitation secrets", async () => {
        m.orgFind.mockReturnValue({
            sort: vi
                .fn()
                .mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
        });
        m.locationFind.mockReturnValue({
            sort: vi
                .fn()
                .mockReturnValue({ lean: vi.fn().mockResolvedValue([]) }),
        });
        m.userFind.mockReturnValue({
            select: vi.fn().mockReturnValue({
                sort: vi.fn().mockReturnValue({
                    lean: vi.fn().mockResolvedValue([
                        {
                            ...row,
                            password: "private-password",
                            invitationHash: "private-token",
                            authVersion: 4,
                            bootstrapOwnerKey: "owner",
                        },
                    ]),
                }),
            }),
        });
        const data = await getOwnerData();
        expect(data.users[0]).toMatchObject({
            id,
            isOwner: true,
            jobTitle: "Chef",
        });
        expect(data.users[0]).not.toHaveProperty("password");
        expect(data.users[0]).not.toHaveProperty("invitationHash");
        expect(data.users[0]).not.toHaveProperty("bootstrapOwnerKey");
        expect(data.users[0]).not.toHaveProperty("authVersion");
    });
    it("checks super admin before reading or mutating any records", async () => {
        m.auth.mockRejectedValue(new Error("forbidden"));
        for (const operation of [
            () => getOwnerData(),
            () =>
                saveOrganization({
                    name: "Resort",
                    slug: "resort",
                    status: "active",
                }),
            () => deleteOrganization(id),
            () => createManagedUser(profile),
            () => updateManagedUser(id, { profile, status: "active" }),
            () => deleteManagedUser(id),
            () => sendManagedInvitation(id, "https://app.example.com", "en"),
        ])
            await expect(operation()).rejects.toThrow("forbidden");
        expect(m.userCreate).not.toHaveBeenCalled();
        expect(m.userUpdate).not.toHaveBeenCalled();
        expect(m.email).not.toHaveBeenCalled();
    });
    it("rejects locations outside the selected organization before user creation", async () => {
        m.locationCount.mockResolvedValue(0);
        await expect(createManagedUser(profile)).rejects.toMatchObject({
            code: "scope",
            status: 400,
        });
        expect(m.locationCount).toHaveBeenCalledWith({
            _id: { $in: [locId] },
            organizationId: orgId,
            status: "active",
        });
        expect(m.userCreate).not.toHaveBeenCalled();
    });
    it("creates pending accounts without setting a password or owner marker", async () => {
        expect(await createManagedUser(profile)).toBe(id);
        expect(m.userCreate).toHaveBeenCalledWith(
            [
                expect.objectContaining({
                    ...profile,
                    managerId: undefined,
                    status: "pending",
                    invitationHash: expect.stringMatching(/^[a-f0-9]{64}$/),
                }),
            ],
            {},
        );
        expect(m.userCreate.mock.calls[0][0][0]).not.toHaveProperty("password");
        expect(m.userCreate.mock.calls[0][0][0]).not.toHaveProperty(
            "bootstrapOwnerKey",
        );
    });
    it("protects the bootstrap owner and current admin from deletion or loss of access", async () => {
        user({ ...row, bootstrapOwnerKey: "owner" });
        await expect(deleteManagedUser(id)).rejects.toMatchObject({
            code: "ownerProtected",
        });
        await expect(
            updateManagedUser(id, { profile, status: "active" }),
        ).rejects.toMatchObject({ code: "ownerProtected" });
        m.auth.mockResolvedValue({ id });
        user(row);
        await expect(deleteManagedUser(id)).rejects.toMatchObject({
            code: "selfProtected",
        });
        expect(m.userUpdate).not.toHaveBeenCalled();
    });
    it("preserves the reporting tree when a manager has subordinates", async () => {
        m.userExists.mockImplementation(() =>
            Object.assign(Promise.resolve({ _id: id }), {
                session: vi.fn().mockResolvedValue({ _id: "child" }),
            }),
        );
        await expect(deleteManagedUser(id)).rejects.toMatchObject({
            code: "hasSubordinates",
        });
        await expect(
            updateManagedUser(id, {
                profile: { ...profile, departmentId: "f".repeat(24) },
                status: "active",
            }),
        ).rejects.toMatchObject({ code: "hasSubordinates" });
        expect(m.userUpdate).not.toHaveBeenCalled();
    });
    it("requires a department for a new managed employee", async () => {
        await expect(
            createManagedUser({ ...profile, departmentId: "" }),
        ).rejects.toMatchObject({ code: "scope" });
        expect(m.userCreate).not.toHaveBeenCalled();
    });
    it("prevents activating pending users without setting their own password", async () => {
        user({ ...row, status: "pending" });
        await expect(
            updateManagedUser(id, { profile, status: "active" }),
        ).rejects.toMatchObject({ code: "pendingActivation" });
        expect(m.userUpdate).not.toHaveBeenCalled();
    });
    it("invalidates invitations when a pending email changes and revokes sessions after edits", async () => {
        user({ ...row, status: "pending" });
        await updateManagedUser(id, {
            profile: { ...profile, email: "new@example.com" },
            status: "pending",
        });
        expect(m.userUpdate).toHaveBeenCalledWith(
            expect.objectContaining({ _id: id, updatedAt: row.updatedAt }),
            expect.objectContaining({
                $set: expect.objectContaining({
                    invitationHash: expect.any(String),
                    email: "new@example.com",
                }),
                $unset: { invitationExpiresAt: "", invitationSentAt: "" },
                $inc: { authVersion: 1 },
            }),
            { runValidators: true },
        );
        expect(m.sessions).toHaveBeenCalledWith({ userId: id });
    });
    it("disables deleted users while preserving references and removing invitations and sessions", async () => {
        await deleteManagedUser(id);
        expect(m.userUpdate).toHaveBeenCalledWith(
            {
                _id: id,
                updatedAt: row.updatedAt,
                deletedAt: { $exists: false },
            },
            expect.objectContaining({
                $set: { status: "fired", deletedAt: expect.any(Date) },
                $inc: { authVersion: 1 },
                $unset: expect.objectContaining({ invitationHash: "" }),
            }),
            {},
        );
        expect(m.sessions).toHaveBeenCalledWith({ userId: id });
    });
    it("refuses deletion of organizations with linked data", async () => {
        m.collections.mockResolvedValue([
            { name: "organizations" },
            { name: "orders" },
        ]);
        m.dependency.mockResolvedValue({ _id: "order-id" });
        await expect(deleteOrganization(id)).rejects.toMatchObject({
            code: "organizationInUse",
            status: 409,
        });
        expect(m.orgDelete).not.toHaveBeenCalled();
    });
    it("deletes empty organizations and keeps existing workspace slugs stable", async () => {
        m.collections.mockResolvedValue([
            { name: "organizations" },
            { name: "users" },
        ]);
        m.dependency.mockResolvedValue(null);
        m.orgDelete.mockResolvedValue({ deletedCount: 1 });
        await deleteOrganization(id);
        expect(m.orgDelete).toHaveBeenCalledWith({ _id: id });
        m.orgById.mockReturnValue({
            lean: vi.fn().mockResolvedValue({ slug: "existing" }),
        });
        await expect(
            saveOrganization(
                { name: "Renamed", slug: "new-slug", status: "active" },
                id,
            ),
        ).rejects.toMatchObject({ code: "slugLocked" });
    });
    it("sends invitations only to pending users with a database cooldown and no recipient allowlist", async () => {
        m.userInvite.mockResolvedValue(row);
        await sendManagedInvitation(id, "https://app.example.com", "en");
        expect(m.userInvite).toHaveBeenCalledWith(
            expect.objectContaining({
                _id: id,
                status: "pending",
                deletedAt: { $exists: false },
                $or: expect.any(Array),
            }),
            expect.objectContaining({
                $set: expect.objectContaining({
                    invitationHash: expect.any(String),
                    invitationExpiresAt: expect.any(Date),
                }),
            }),
            { returnDocument: "after" },
        );
        expect(m.email).toHaveBeenCalledWith(
            expect.objectContaining({
                to: profile.email,
                text: expect.stringContaining(
                    "https://app.example.com/accept-invitation?lang=en#",
                ),
            }),
        );
        m.userInvite.mockResolvedValue(null);
        await expect(
            sendManagedInvitation(id, "https://app.example.com", "en"),
        ).rejects.toMatchObject({ code: "invitationUnavailable" });
    });
});
