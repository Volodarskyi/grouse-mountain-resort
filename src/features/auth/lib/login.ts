import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "@/features/users/model/User";
import { connectToMongoDB } from "@/lib/mongodb";
import { LoginAttempt } from "../model/LoginAttempt";
import { InvitationError } from "./invitationHttp";
import { hashSessionToken } from "./session";

export const loginSchema = z
    .object({
        email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
        password: z
            .string()
            .min(1)
            .max(72)
            .refine((value) => new TextEncoder().encode(value).length <= 72),
    })
    .strict();

export async function login(input: z.infer<typeof loginSchema>) {
    await connectToMongoDB();
    const window = 15 * 60 * 1000;
    const bucket = Math.floor(Date.now() / window);
    try {
        await LoginAttempt.findOneAndUpdate(
            {
                _id: `${hashSessionToken(input.email)}:${bucket}`,
                count: { $lt: 5 },
            },
            {
                $inc: { count: 1 },
                $setOnInsert: { expiresAt: new Date((bucket + 2) * window) },
            },
            { upsert: true },
        );
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000
        )
            throw new InvitationError("loginRateLimit", 429);
        throw error;
    }
    const user = await User.findOne({ email: input.email, status: "active" })
        .select("+password")
        .lean();
    // Use an equal-cost comparison for unknown accounts without exposing whether an email exists.
    const hash =
        user?.password ??
        "$2b$12$dQfUZJjaQ0efMCPb0hkome2J3XDMpizj28fcFGnRF/BWMW3MRzqj6";
    const matches = await bcrypt.compare(input.password, hash);
    if (!user || !matches) throw new InvitationError("credentials", 401);
    return user._id.toString() as string;
}
