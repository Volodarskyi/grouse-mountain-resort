import { Schema, model, models } from "mongoose";

const schema = new Schema(
    {
        tokenHash: { type: String, required: true, unique: true },
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        authVersion: { type: Number, required: true },
        expiresAt: { type: Date, required: true, expires: 0 },
    },
    { timestamps: true },
);

export const Session = models.Session || model("Session", schema);
