import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import {
    getCurrentUser,
    createSession,
    destroySession,
    requireSuperAdmin,
    hashSessionToken,
    SESSION_COOKIE,
} from "./session";
const mocks = vi.hoisted(() => ({
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
    connect: vi.fn(),
    sessionFind: vi.fn(),
    sessionCreate: vi.fn(),
    sessionDelete: vi.fn(),
    userFind: vi.fn(),
}));
vi.mock("next/headers", () => ({
    cookies: async () => ({
        get: mocks.get,
        set: mocks.set,
        delete: mocks.remove,
    }),
}));
vi.mock("@/lib/mongodb", () => ({ connectToMongoDB: mocks.connect }));
vi.mock("../model/Session", () => ({
    Session: {
        findOne: mocks.sessionFind,
        create: mocks.sessionCreate,
        deleteOne: mocks.sessionDelete,
    },
}));
vi.mock("@/features/users/model/User", () => ({
    User: { findOne: mocks.userFind },
}));
const token = "a".repeat(64);
function session(value: unknown) {
    mocks.sessionFind.mockReturnValue({
        lean: vi.fn().mockResolvedValue(value),
    });
}
function user(value: unknown) {
    mocks.userFind.mockReturnValue({
        select: vi
            .fn()
            .mockReturnValue({ lean: vi.fn().mockResolvedValue(value) }),
    });
}
const activeUser = {
    _id: "user-id",
    email: "owner@example.com",
    firstName: "Alex",
    secondName: "Taylor",
    role: "owner",
    accessLevel: "super_admin",
    authVersion: 0,
    locations: [],
};
beforeEach(() => {
    vi.resetAllMocks();
    mocks.get.mockReturnValue({ value: token });
    session({ userId: "user-id", authVersion: 0 });
    user(activeUser);
});
afterEach(() => vi.unstubAllEnvs());
describe("server sessions", () => {
    it("rejects missing and malformed cookies before querying MongoDB", async () => {
        mocks.get.mockReturnValue(undefined);
        expect(await getCurrentUser()).toBeNull();
        mocks.get.mockReturnValue({ value: "fake-user-id" });
        expect(await getCurrentUser()).toBeNull();
        expect(mocks.connect).not.toHaveBeenCalled();
    });
    it("requires an unexpired stored token and returns only trusted current user fields", async () => {
        expect(await getCurrentUser()).toEqual({
            id: "user-id",
            email: activeUser.email,
            firstName: "Alex",
            secondName: "Taylor",
            accessLevel: "super_admin",
            organizationId: "",
            locations: [],
        });
        expect(mocks.sessionFind).toHaveBeenCalledWith({
            tokenHash: hashSessionToken(token),
            expiresAt: { $gt: expect.any(Date) },
        });
        expect(mocks.userFind).toHaveBeenCalledWith({
            _id: "user-id",
            status: "active",
        });
    });
    it("rejects expired/revoked sessions, inactive users and changed authorization versions", async () => {
        session(null);
        expect(await getCurrentUser()).toBeNull();
        session({ userId: "user-id", authVersion: 0 });
        user(null);
        expect(await getCurrentUser()).toBeNull();
        user({ ...activeUser, authVersion: 1 });
        expect(await getCurrentUser()).toBeNull();
    });
    it("checks accessLevel rather than the job-title role", async () => {
        user({
            ...activeUser,
            accessLevel: "employee",
            organizationId: "org-id",
            locations: ["location-id"],
        });
        await expect(requireSuperAdmin()).rejects.toMatchObject({
            code: "forbidden",
            status: 403,
        });
        mocks.get.mockReturnValue(undefined);
        await expect(requireSuperAdmin()).rejects.toMatchObject({
            code: "unauthenticated",
            status: 401,
        });
    });
    it("rotates existing sessions and stores only a hash with secure HttpOnly cookie options", async () => {
        vi.stubEnv("NODE_ENV", "production");
        await createSession("user-id");
        const [name, raw, options] = mocks.set.mock.calls[0];
        expect(name).toBe(SESSION_COOKIE);
        expect(raw).toMatch(/^[a-f0-9]{64}$/);
        expect(raw).not.toBe(token);
        expect(options).toMatchObject({
            httpOnly: true,
            secure: true,
            sameSite: "lax",
            path: "/",
            maxAge: 604800,
        });
        expect(mocks.sessionCreate).toHaveBeenCalledWith({
            tokenHash: hashSessionToken(raw),
            userId: "user-id",
            authVersion: 0,
            expiresAt: expect.any(Date),
        });
        expect(mocks.sessionDelete).toHaveBeenCalledWith({
            tokenHash: hashSessionToken(token),
        });
        expect(JSON.stringify(mocks.sessionCreate.mock.calls)).not.toContain(
            raw,
        );
    });
    it("does not create sessions for inactive accounts", async () => {
        user(null);
        await expect(createSession("user-id")).rejects.toMatchObject({
            status: 401,
        });
        expect(mocks.sessionCreate).not.toHaveBeenCalled();
        expect(mocks.set).not.toHaveBeenCalled();
    });
    it("removes the stored session and cookie on logout", async () => {
        await destroySession();
        expect(mocks.sessionDelete).toHaveBeenCalledWith({
            tokenHash: hashSessionToken(token),
        });
        expect(mocks.remove).toHaveBeenCalledWith(SESSION_COOKIE);
    });
});
