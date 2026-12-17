import { beforeEach, describe, expect, it, vi } from "vitest";
import { login, loginSchema } from "./login";
const mocks = vi.hoisted(() => ({
    attempt: vi.fn(),
    find: vi.fn(),
    compare: vi.fn(),
}));
vi.mock("bcryptjs", () => ({ default: { compare: mocks.compare } }));
vi.mock("@/lib/mongodb", () => ({ connectToMongoDB: vi.fn() }));
vi.mock("../model/LoginAttempt", () => ({
    LoginAttempt: { findOneAndUpdate: mocks.attempt },
}));
vi.mock("@/features/users/model/User", () => ({
    User: { findOne: mocks.find },
}));
function account(value: unknown) {
    mocks.find.mockReturnValue({
        select: vi
            .fn()
            .mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }),
    });
}
const input = { email: "owner@example.com", password: "strong password" };
beforeEach(() => {
    vi.resetAllMocks();
    account({ _id: "owner-id", password: "stored-hash" });
    mocks.compare.mockResolvedValue(true);
});
describe("password login", () => {
    it("normalizes email and rejects client-provided roles, status and oversized bcrypt passwords", () => {
        expect(
            loginSchema.parse({ ...input, email: " OWNER@example.com " }).email,
        ).toBe(input.email);
        expect(
            loginSchema.safeParse({ ...input, accessLevel: "super_admin" })
                .success,
        ).toBe(false);
        expect(
            loginSchema.safeParse({ ...input, password: "é".repeat(37) })
                .success,
        ).toBe(false);
    });
    it("compares against the stored hash and only considers active accounts", async () => {
        expect(await login(input)).toBe("owner-id");
        expect(mocks.find).toHaveBeenCalledWith({
            email: input.email,
            status: "active",
        });
        expect(mocks.compare).toHaveBeenCalledWith(
            input.password,
            "stored-hash",
        );
    });
    it("uses the same generic error for missing accounts and incorrect passwords", async () => {
        mocks.compare.mockResolvedValue(false);
        await expect(login(input)).rejects.toMatchObject({
            code: "credentials",
            status: 401,
        });
        account(null);
        await expect(login(input)).rejects.toMatchObject({
            code: "credentials",
            status: 401,
        });
        expect(mocks.compare.mock.calls[1][1]).toMatch(/^\$2b\$12\$/);
    });
    it("enforces a database-backed five-attempt window before password comparison", async () => {
        mocks.attempt.mockRejectedValue({ code: 11000 });
        await expect(login(input)).rejects.toMatchObject({
            code: "loginRateLimit",
            status: 429,
        });
        expect(mocks.compare).not.toHaveBeenCalled();
        expect(mocks.attempt).toHaveBeenCalledWith(
            expect.objectContaining({
                _id: expect.not.stringContaining(input.email),
                count: { $lt: 5 },
            }),
            expect.objectContaining({ $inc: { count: 1 } }),
            { upsert: true },
        );
    });
});
