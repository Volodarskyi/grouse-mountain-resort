import { model, models, Schema, type InferSchemaType } from "mongoose";

const locationTypeSchema = new Schema(
    {
        iconSvg: { type: String, default: "", maxlength: 262144 },
        name: { type: String, required: true, trim: true, maxlength: 150 },
        description: { type: String, default: "", trim: true, maxlength: 2000 },
    },
    { timestamps: true },
);

export type LocationTypeDocument = InferSchemaType<typeof locationTypeSchema>;
export const LocationType =
    models.LocationType || model("LocationType", locationTypeSchema);
