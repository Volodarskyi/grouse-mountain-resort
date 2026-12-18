import { beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import {
    inviteOwner,
    previewOwnerInvitation,
    acceptOwnerInvitation,
    hashInvitationToken,
} from "./ownerInvitation";
import { sendEmail } from "@/lib/email/sendEmail";

vi.mock("@/lib/mongodb", () => ({ connectToMongoDB: vi.fn() }));
vi.mock("@/lib/email/sendEmail", () => ({ sendEmail: vi.fn() }));
const userMock = vi.hoisted(() => ({
    init: vi.fn(),
    findOneAndUpdate: vi.fn(),
    findOne: vi.fn(),
}));
vi.mock("@/features/users/model/User", () => ({ User: userMock }));

const input = {
    email: "owner@example.com",
    firstName: "Alex",
    secondName: "Taylor",
    jobTitle: "owner" as const,
    accessLevel: "super_admin" as const,
    locale: "en" as const,
};
const profile = {
    email: input.email,
    firstName: input.firstName,
    secondName: input.secondName,
    jobTitle: "owner",
    accessLevel: "super_admin",
};

beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(sendEmail).mockResolvedValue({ messageId: "id" });
    vi.mocked(userMock.findOneAndUpdate).mockResolvedValue({
        ...profile,
        _id: "owner-id",
    });
});

describe("owner invitation service", () => {
    it("stores only a hash, sets authority server-side and sends a 48-hour one-time link", async () => {
        const before = Date.now();
        await inviteOwner(input, "https://app.example.com");
        expect(userMock.init).toHaveBeenCalled();
        const [, update, options] = vi.mocked(userMock.findOneAndUpdate).mock
            .calls[0];
        const stored = (update as { $set: Record<string, unknown> }).$set;
        const email = vi.mocked(sendEmail).mock.calls[0][0];
        const token = email.text.match(/#([a-f0-9]{64})/)![1];
        expect(stored.invitationHash).toBe(hashInvitationToken(token));
        expect(stored.invitationHash).not.toBe(token);
        expect(stored).toMatchObject({
            bootstrapOwnerKey: "owner",
            jobTitle: "owner",
            accessLevel: "super_admin",
            status: "pending",
        });
        expect(
            (stored.invitationExpiresAt as Date).getTime(),
        ).toBeGreaterThanOrEqual(before + 48 * 60 * 60 * 1000);
        expect(options).toMatchObject({ upsert: true, runValidators: true });
        expect(email.to).toBe(input.email);
        expect(email.text).toContain(
            "https://app.example.com/accept-invitation?lang=en#",
        );
        expect(JSON.stringify(stored)).not.toContain(token);
    });
    it("issues a different token on resend and requires the original pending email and cooldown", async () => {
        await inviteOwner(input, "https://app.example.com");
        await inviteOwner(input, "https://app.example.com");
        const calls = vi.mocked(userMock.findOneAndUpdate).mock.calls;
        expect(calls[0][0]).toMatchObject({
            bootstrapOwnerKey: "owner",
            email: input.email,
            status: "pending",
            $or: expect.any(Array),
        });
        expect(calls[0][1]).not.toEqual(calls[1][1]);
    });
    it("refuses a second owner or a different email and enforces the database cooldown", async () => {
        vi.mocked(userMock.findOneAndUpdate).mockRejectedValue({ code: 11000 });
        vi.mocked(userMock.findOne).mockReturnValue({
            lean: vi
                .fn()
                .mockResolvedValue({ status: "active", email: input.email }),
        });
        await expect(
            inviteOwner(input, "https://app.example.com"),
        ).rejects.toMatchObject({ code: "ownerExists", status: 409 });
        vi.mocked(userMock.findOne).mockReturnValue({
            lean: vi.fn().mockResolvedValue({
                status: "pending",
                email: "other@example.com",
            }),
        });
        await expect(
            inviteOwner(input, "https://app.example.com"),
        ).rejects.toMatchObject({ code: "ownerExists" });
        vi.mocked(userMock.findOne).mockReturnValue({
            lean: vi
                .fn()
                .mockResolvedValue({ status: "pending", email: input.email }),
        });
        await expect(
            inviteOwner(input, "https://app.example.com"),
        ).rejects.toMatchObject({ code: "rateLimit", status: 429 });
        expect(sendEmail).not.toHaveBeenCalled();
    });
    it("returns a safe SMTP failure and leaves the pending invitation available for retry", async () => {
        vi.mocked(sendEmail).mockRejectedValue(new Error("SMTP secret"));
        await expect(
            inviteOwner(input, "https://app.example.com"),
        ).rejects.toMatchObject({ message: "sendFailed", status: 502 });
        expect(userMock.findOneAndUpdate).toHaveBeenCalledTimes(1);
    });
    it("exposes only immutable profile fields and checks expiry, token and pending state", async () => {
        const lean = vi.fn().mockResolvedValue({
            ...profile,
            password: "private",
            invitationHash: "private",
        });
        vi.mocked(userMock.findOne).mockReturnValue({
            select: vi.fn().mockReturnValue({ lean }),
        });
        expect(await previewOwnerInvitation("a".repeat(64))).toEqual(profile);
        expect(userMock.findOne).toHaveBeenCalledWith(
            expect.objectContaining({
                status: "pending",
                invitationHash: hashInvitationToken("a".repeat(64)),
                invitationExpiresAt: { $gt: expect.any(Date) },
            }),
        );
        lean.mockResolvedValue(null);
        await expect(
            previewOwnerInvitation("a".repeat(64)),
        ).rejects.toMatchObject({ code: "expired", status: 410 });
    });
    it("hashes the password and atomically activates and consumes the invitation", async () => {
        vi.mocked(userMock.findOne).mockReturnValue({
            select: vi
                .fn()
                .mockReturnValue({ lean: vi.fn().mockResolvedValue(profile) }),
        });
        const token = "a".repeat(64);
        await acceptOwnerInvitation(token, "a strong password");
        const [filter, update] = vi.mocked(userMock.findOneAndUpdate).mock
            .calls[0];
        expect(filter).toMatchObject({
            invitationHash: hashInvitationToken(token),
            status: "pending",
            invitationExpiresAt: { $gt: expect.any(Date) },
        });
        const data = update as {
            $set: { password: string; status: string };
            $unset: Record<string, string>;
        };
        expect(data.$set.status).toBe("active");
        expect(
            await bcrypt.compare("a strong password", data.$set.password),
        ).toBe(true);
        expect(data.$unset).toEqual({
            invitationHash: "",
            invitationExpiresAt: "",
            invitationSentAt: "",
        });
        expect(data.$set).not.toHaveProperty("role");
        expect(data.$set).not.toHaveProperty("accessLevel");
        expect(data.$set).not.toHaveProperty("jobTitle");
        expect(data.$set).not.toHaveProperty("firstName");
        expect(data.$set).not.toHaveProperty("secondName");
    });
    it("refuses a token consumed or replaced while the password was hashing", async () => {
        vi.mocked(userMock.findOne).mockReturnValue({
            select: vi
                .fn()
                .mockReturnValue({ lean: vi.fn().mockResolvedValue(profile) }),
        });
        vi.mocked(userMock.findOneAndUpdate).mockResolvedValue(null);
        await expect(
            acceptOwnerInvitation("a".repeat(64), "a strong password"),
        ).rejects.toMatchObject({ code: "expired", status: 410 });
    });
});
