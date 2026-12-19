import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/owner/location-types/route";
import { GET as GET_ICON } from "@/app/api/owner/location-types/[id]/icon/route";
import { PATCH, DELETE } from "@/app/api/owner/location-types/[id]/route";
import { InvitationError } from "@/features/auth/lib/invitationHttp";

const m = vi.hoisted(() => ({
    auth: vi.fn(),
    list: vi.fn(),
    icon: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
}));
vi.mock("@/features/auth/lib/session", () => ({ requireSuperAdmin: m.auth }));
vi.mock("./locationTypeData", () => ({
    getLocationTypes: m.list,
    getLocationTypeIcon: m.icon,
    saveLocationType: m.save,
    deleteLocationType: m.delete,
}));

const id = "a".repeat(24);
const context = { params: Promise.resolve({ id }) };
const input = { name: "Resort", description: "Hotel and restaurant" };
function request(origin = "https://app.example.com") {
    return new Request("https://app.example.com/api/owner/location-types", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify(input),
    });
}
beforeEach(() => vi.resetAllMocks());

describe("location type API", () => {
    it("returns types and saved rows with no-store headers", async () => {
        const row = { id, ...input };
        m.list.mockResolvedValue([row]);
        m.save.mockResolvedValue(row);
        const list = await GET();
        expect(await list.json()).toEqual([row]);
        expect(list.headers.get("Cache-Control")).toBe("no-store");
        const created = await POST(request());
        expect(created.status).toBe(201);
        expect(await created.json()).toEqual(row);
        const updated = await PATCH(request(), context);
        expect(updated.status).toBe(200);
        expect(m.save).toHaveBeenLastCalledWith(input, id);
        expect((await DELETE(request(), context)).status).toBe(200);
        expect(m.delete).toHaveBeenCalledWith(id);
    });

    it("rejects writes from other origins", async () => {
        for (const operation of [
            () => POST(request("https://other.example.com")),
            () => PATCH(request("https://other.example.com"), context),
            () => DELETE(request("https://other.example.com"), context),
        ])
            expect((await operation()).status).toBe(403);
        expect(m.save).not.toHaveBeenCalled();
        expect(m.delete).not.toHaveBeenCalled();
    });

    it("requires existing super admin authorization for writes", async () => {
        m.auth.mockRejectedValue(new InvitationError("forbidden", 403));
        for (const operation of [
            () => POST(request()),
            () => PATCH(request(), context),
            () => DELETE(request(), context),
        ])
            expect((await operation()).status).toBe(403);
        expect(m.save).not.toHaveBeenCalled();
        expect(m.delete).not.toHaveBeenCalled();
    });

    it("preserves missing-record and unauthenticated read errors", async () => {
        m.delete.mockRejectedValue(new InvitationError("notFound", 404));
        const response = await DELETE(request(), context);
        expect(response.status).toBe(404);
        expect(await response.json()).toEqual({
            error: "notFound",
        });
        m.list.mockRejectedValue(new InvitationError("unauthenticated", 401));
        expect((await GET()).status).toBe(401);
    });
});

it("serves uploaded SVG with image headers and preserves authorization failures", async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
    m.icon.mockResolvedValue(svg);
    const response = await GET_ICON(request(), context);
    expect(await response.text()).toBe(svg);
    expect(response.headers.get("Content-Type")).toContain("image/svg+xml");
    expect(response.headers.get("Content-Security-Policy")).toContain(
        "sandbox",
    );
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(m.icon).toHaveBeenCalledWith(id);
    m.icon.mockRejectedValue(new InvitationError("unauthenticated", 401));
    expect((await GET_ICON(request(), context)).status).toBe(401);
});
