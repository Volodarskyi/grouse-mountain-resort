import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { User } from "@/features/users/model/User";
import { connectToMongoDB } from "@/lib/mongodb";
import { Session } from "../model/Session";
import { InvitationError } from "./invitationHttp";

export const SESSION_COOKIE = "gmr_session";
const LIFETIME = 7 * 24 * 60 * 60;
export type AuthUser = {
    id: string;
    email: string;
    firstName: string;
    secondName: string;
    accessLevel: "super_admin" | "employee";
    organizationId: string;
    locations: string[];
};
export function hashSessionToken(value: string) {
    return createHash("sha256").update(value).digest("hex");
}

export async function getCurrentUser(): Promise<AuthUser | null> {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
    await connectToMongoDB();
    const session = await Session.findOne({
        tokenHash: hashSessionToken(token),
        expiresAt: { $gt: new Date() },
    }).lean();
    if (!session) return null;
    const user = await User.findOne({ _id: session.userId, status: "active" })
        .select("+authVersion")
        .lean();
    if (!user || (user.authVersion ?? 0) !== session.authVersion) return null;
    return {
        id: user._id.toString(),
        email: user.email,
        firstName: user.firstName,
        secondName: user.secondName,
        accessLevel:
            user.accessLevel === "super_admin" ? "super_admin" : "employee",
        organizationId: user.organizationId?.toString() ?? "",
        locations: (user.locations ?? []).map((id: { toString(): string }) =>
            id.toString(),
        ),
    };
}

export async function requireSuperAdmin() {
    const user = await getCurrentUser();
    if (!user) throw new InvitationError("unauthenticated", 401);
    if (user.accessLevel !== "super_admin")
        throw new InvitationError("forbidden", 403);
    return user;
}

export async function createSession(userId: string) {
    await connectToMongoDB();
    const user = await User.findOne({ _id: userId, status: "active" })
        .select("+authVersion")
        .lean();
    if (!user) throw new InvitationError("credentials", 401);
    const store = await cookies();
    const previous = store.get(SESSION_COOKIE)?.value;
    if (previous && /^[a-f0-9]{64}$/.test(previous))
        await Session.deleteOne({ tokenHash: hashSessionToken(previous) });
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + LIFETIME * 1000);
    await Session.create({
        tokenHash: hashSessionToken(token),
        userId: user._id,
        authVersion: user.authVersion ?? 0,
        expiresAt,
    });
    store.set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV !== "development",
        sameSite: "lax",
        path: "/",
        maxAge: LIFETIME,
        expires: expiresAt,
    });
}

export async function destroySession() {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (token && /^[a-f0-9]{64}$/.test(token)) {
        await connectToMongoDB();
        await Session.deleteOne({ tokenHash: hashSessionToken(token) });
    }
    store.delete(SESSION_COOKIE);
}
