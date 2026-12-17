import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as createRecipe } from "@/app/api/org/[organizationSlug]/location/[locationSlug]/recipes/route";
import { POST as createMenuItem } from "@/app/api/menu-items/route";
import {
    GET as getDevTransfer,
    POST as importDevTransfer,
} from "@/app/api/dev/menu-transfer/route";
import { GET as getUsers, POST as createUser } from "@/app/api/users/route";
import { GET as getOrders } from "@/app/api/org/[organizationSlug]/location/[locationSlug]/orders/route";
import { InvitationError } from "./invitationHttp";
const m = vi.hoisted(() => ({ admin: vi.fn(), location: vi.fn() }));
vi.mock("./session", () => ({
    requireSuperAdmin: m.admin,
    getCurrentUser: vi.fn(),
}));
vi.mock("./tenantAccess", () => ({ requireLocationAccess: m.location }));
afterEach(() => vi.resetAllMocks());
const context = {
    params: Promise.resolve({
        organizationSlug: "resort",
        locationSlug: "cafe",
    }),
};
function request() {
    return new Request("https://app.example.com/api", {
        method: "POST",
        headers: {
            origin: "https://app.example.com",
            "content-type": "application/json",
        },
        body: "{}",
    });
}
describe("formerly public API routes", () => {
    it("refuses anonymous management, dev tools and user-directory requests before business logic", async () => {
        m.admin.mockRejectedValue(new InvitationError("unauthenticated", 401));
        for (const action of [
            () => createRecipe(request(), context),
            () => createMenuItem(request()),
            () => getDevTransfer(request()),
            () => importDevTransfer(request()),
            () => getUsers(),
            () => createUser(request()),
        ])
            expect((await action()).status).toBe(401);
    });
    it("enforces assigned location access on order reads", async () => {
        m.location.mockRejectedValue(new InvitationError("forbidden", 403));
        expect((await getOrders(request(), context)).status).toBe(403);
        expect(m.location).toHaveBeenCalledWith("resort", "cafe");
    });
});
