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
    deleteOrg: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
    invite: vi.fn(),
}));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: m.auth }));
vi.mock("./ownerData", () => ({
    saveOrganization: m.saveOrg,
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
