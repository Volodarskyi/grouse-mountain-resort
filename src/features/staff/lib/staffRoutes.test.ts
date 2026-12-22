import { beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/org/[organizationSlug]/staff/route";
const m = vi.hoisted(() => ({ get: vi.fn(), save: vi.fn(), invite: vi.fn() }));
vi.mock("./staffData", () => ({ getStaffData: m.get, saveStaff: m.save }));
vi.mock("./staffInvitation", () => ({ sendStaffInvitation: m.invite }));
const context = { params: Promise.resolve({ organizationSlug: "resort" }) };
const request = (body: unknown, origin = "https://app.test") =>
    new Request("https://app.test/api/org/resort/staff", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify(body),
    });
beforeEach(() => {
    vi.resetAllMocks();
    m.get.mockResolvedValue({ employees: [] });
});
it("returns uncached Staff data", async () => {
    const response = await GET(new Request("https://app.test"), context);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(m.get).toHaveBeenCalledWith("resort");
});
it("rejects cross-origin writes before calling persistence", async () => {
    expect(
        (
            await POST(
                request(
                    { kind: "department", catalogId: "kitchen" },
                    "https://other.test",
                ),
                context,
            )
        ).status,
    ).toBe(403);
    expect(m.save).not.toHaveBeenCalled();
});
it("rejects forged names and saves catalog IDs", async () => {
    expect(
        (await POST(request({ kind: "department", name: "Custom" }), context))
            .status,
    ).toBe(400);
    expect(m.save).not.toHaveBeenCalled();
    expect(
        (
            await POST(
                request({ kind: "department", catalogId: "kitchen" }),
                context,
            )
        ).status,
    ).toBe(200);
    expect(m.save).toHaveBeenCalledWith(
        "resort",
        expect.objectContaining({ catalogId: "kitchen" }),
    );
});
it("dispatches invitations through the scoped invitation service", async () => {
    const id = "a".repeat(24);
    expect(
        (await POST(request({ kind: "invite", id, locale: "fr" }), context))
            .status,
    ).toBe(200);
    expect(m.invite).toHaveBeenCalledWith(
        "resort",
        id,
        "https://app.test",
        "fr",
    );
    expect(m.save).not.toHaveBeenCalled();
});
