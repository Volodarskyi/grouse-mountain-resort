import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as createOrganization } from "@/app/api/owner/organizations/route";
import {
    PATCH as editOrganization,
    DELETE as deleteOrganization,
} from "@/app/api/owner/organizations/[id]/route";
import { POST as createUser } from "@/app/api/owner/users/route";
import {
    PATCH as editUser,
    DELETE as deleteUser,
} from "@/app/api/owner/users/[id]/route";
import { POST as resendInvitation } from "@/app/api/owner/users/[id]/invitation/route";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
const m = vi.hoisted(() => ({
    auth: vi.fn(),
    saveOrg: vi.fn(),
    updateOrg: vi.fn(),
    deactivateOrg: vi.fn(),
    deleteOrg: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
    invite: vi.fn(),
    saveLogo: vi.fn(),
}));
vi.mock("./organizationLogos", () => ({
    maxOrganizationLogoBytes: 5 * 1024 * 1024,
    saveOrganizationLogo: m.saveLogo,
}));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: m.auth }));
vi.mock("./ownerData", () => ({
    saveOrganization: m.saveOrg,
    updateOrganizationDetails: m.updateOrg,
    deactivateOrganization: m.deactivateOrg,
    deleteOrganization: m.deleteOrg,
    createManagedUser: m.createUser,
    updateManagedUser: m.updateUser,
    deleteManagedUser: m.deleteUser,
    sendManagedInvitation: m.invite,
}));
const id = "a".repeat(24),
    ctx = { params: Promise.resolve({ id }) };
const profile = {
    email: "employee@example.com",
    firstName: "Alex",
    secondName: "Taylor",
    jobTitle: "Chef",
    accessLevel: "employee",
    organizationId: "b".repeat(24),
    locationIds: [],
};
function request(body: unknown = {}, origin = "https://app.example.com") {
    return new Request("https://app.example.com/api/owner", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify(body),
    });
}
beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NODE_ENV", "production");
    m.createUser.mockResolvedValue(id);
});
afterEach(() => vi.unstubAllEnvs());
describe("owner API authorization", () => {
    it("deactivates without a key and changes only the status", async () => {
        const response = await editOrganization(
            request({ status: "inactive" }),
            ctx,
        );
        expect(response.status).toBe(200);
        expect(m.deactivateOrg).toHaveBeenCalledWith(id);
        expect(m.saveOrg).not.toHaveBeenCalled();
    });
    it.each(["development", "production"])(
        "requires the correct key for permanent deletion in %s",
        async (environment) => {
            vi.stubEnv("NODE_ENV", environment);
            vi.stubEnv("EMAIL_TEST_KEY", "test-deletion-key-".repeat(3));
            for (const key of [
                null,
                "wrong-key",
                "test-deletion-key-".repeat(3),
            ]) {
                const req = request();
                if (key) req.headers.set("x-email-test-key", key);
                const response = await deleteOrganization(req, ctx);
                expect(response.status).toBe(
                    key === process.env.EMAIL_TEST_KEY ? 200 : 403,
                );
                if (response.status === 403) {
                    expect(await response.json()).toEqual({
                        error: "invalidDeletionKey",
                    });
                    expect(m.deleteOrg).not.toHaveBeenCalled();
                }
            }
            expect(m.deleteOrg).toHaveBeenCalledOnce();
            expect(m.deleteOrg).toHaveBeenCalledWith(id);
        },
    );
    it("rejects permanent deletion when the server key is not configured", async () => {
        vi.stubEnv("EMAIL_TEST_KEY", "");
        const req = request();
        req.headers.set("x-email-test-key", "any-key");
        expect((await deleteOrganization(req, ctx)).status).toBe(403);
        expect(m.deleteOrg).not.toHaveBeenCalled();
    });
    it("updates organization details from the modal's multipart submission", async () => {
        const form = new FormData();
        form.set("name", " Renamed Resort ");
        form.set("logo", new File(["logo"], "logo.png", { type: "image/png" }));
        const response = await editOrganization(
            new Request(
                "https://app.example.com/api/owner/organizations/" + id,
                {
                    method: "PATCH",
                    headers: { origin: "https://app.example.com" },
                    body: form,
                },
            ),
            ctx,
        );
        expect(response.status).toBe(200);
        expect(m.updateOrg).toHaveBeenCalledWith(id, {
            name: "Renamed Resort",
            logo: expect.any(File),
        });
        expect(m.saveOrg).not.toHaveBeenCalled();
    });
    it("creates an active organization from a name and logo with an automatic slug", async () => {
        const form = new FormData();
        form.set("name", "  New Café  ");
        form.set(
            "logo",
            new File(["image"], "logo.png", { type: "image/png" }),
        );
        m.saveLogo.mockResolvedValue("https://storage.example.com/logo.png");
        const response = await createOrganization(
            new Request("https://app.example.com/api/owner/organizations", {
                method: "POST",
                headers: { origin: "https://app.example.com" },
                body: form,
            }),
        );
        expect(response.status).toBe(201);
        expect(m.saveOrg).toHaveBeenCalledWith({
            name: "New Café",
            slug: expect.stringMatching(/^new-cafe-[a-f0-9]{8}$/),
            status: "active",
            logoUrl: "https://storage.example.com/logo.png",
        });
    });
    it("allows creation without a logo and keeps JSON creation compatible", async () => {
        const form = new FormData();
        form.set("name", "Resort");
        expect(
            (
                await createOrganization(
                    new Request(
                        "https://app.example.com/api/owner/organizations",
                        {
                            method: "POST",
                            headers: { origin: "https://app.example.com" },
                            body: form,
                        },
                    ),
                )
            ).status,
        ).toBe(201);
        expect(m.saveLogo).not.toHaveBeenCalled();
        const organization = {
            name: "Existing client",
            slug: "existing-client",
            status: "active",
        };
        expect((await createOrganization(request(organization))).status).toBe(
            201,
        );
        expect(m.saveOrg).toHaveBeenLastCalledWith(organization);
    });
    it("refuses anonymous and employee requests for all management mutations", async () => {
        for (const status of [401, 403]) {
            m.auth.mockRejectedValue(
                new InvitationError(
                    status === 401 ? "unauthenticated" : "forbidden",
                    status,
                ),
            );
            for (const operation of [
                () => createOrganization(request()),
                () => editOrganization(request(), ctx),
                () => deleteOrganization(request(), ctx),
                () => createUser(request()),
                () => editUser(request(), ctx),
                () => deleteUser(request(), ctx),
                () => resendInvitation(request(), ctx),
            ])
                expect((await operation()).status).toBe(status);
        }
        expect(m.saveOrg).not.toHaveBeenCalled();
        expect(m.createUser).not.toHaveBeenCalled();
        expect(m.invite).not.toHaveBeenCalled();
    });
    it("rejects cross-origin mutations and password/owner flags in invitation creation", async () => {
        expect(
            (await createOrganization(request({}, "https://evil.example.com")))
                .status,
        ).toBe(403);
        expect(
            (
                await createUser(
                    request({
                        profile: { ...profile, password: "injected" },
                        locale: "en",
                    }),
                )
            ).status,
        ).toBe(400);
        expect(m.createUser).not.toHaveBeenCalled();
    });
    it("reports created accounts even when SMTP delivery fails so the sender can resend", async () => {
        m.invite.mockRejectedValue(new InvitationError("sendFailed", 502));
        const response = await createUser(request({ profile, locale: "fr" }));
        expect(response.status).toBe(201);
        expect(await response.json()).toEqual({
            created: true,
            invitationSent: false,
        });
        expect(m.invite).toHaveBeenCalledWith(
            id,
            "https://app.example.com",
            "fr",
        );
    });
    it("sends invitations and never returns credential or token data", async () => {
        const response = await createUser(request({ profile, locale: "en" }));
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(await response.json()).toEqual({
            created: true,
            invitationSent: true,
        });
    });
});
