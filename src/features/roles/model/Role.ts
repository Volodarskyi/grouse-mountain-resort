import { model, models, Schema, type InferSchemaType } from "mongoose";

const titleSchema = new Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 150 },
        description: { type: String, default: "", trim: true, maxlength: 2000 },
    },
    { timestamps: true },
);

export type RoleDocument = InferSchemaType<typeof titleSchema>;
export const Role = models.Role || model("Role", titleSchema);
