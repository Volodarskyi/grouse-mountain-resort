import { model, models, Schema, type InferSchemaType } from "mongoose";

const organizationTypeSchema = new Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 150 },
        description: { type: String, default: "", trim: true, maxlength: 2000 },
    },
    { timestamps: true },
);

export type OrganizationTypeDocument = InferSchemaType<
    typeof organizationTypeSchema
>;
export const OrganizationType =
    models.OrganizationType ||
    model("OrganizationType", organizationTypeSchema);
