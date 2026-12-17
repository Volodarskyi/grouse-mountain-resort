import { Schema, model, models } from "mongoose";

const schema = new Schema({
    _id: { type: String, required: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, expires: 0 },
});
export const LoginAttempt =
    models.LoginAttempt || model("LoginAttempt", schema);
