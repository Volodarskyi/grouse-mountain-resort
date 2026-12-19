import { model, models, Schema } from "mongoose";

const schema = new Schema(
    {
        organizationId: {
            type: Schema.Types.ObjectId,
            required: true,
            ref: "Organization",
        },
        locationId: {
            type: Schema.Types.ObjectId,
            required: true,
            ref: "Location",
        },
        managerId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
        employeeId: {
            type: Schema.Types.ObjectId,
            required: true,
            ref: "User",
        },
        title: { type: String, required: true, trim: true, maxlength: 150 },
        videoUrl: { type: String, required: true },
        recipeCode: { type: String, trim: true },
        completedAt: { type: Date, default: null },
    },
    { timestamps: true },
);

schema.index({ organizationId: 1, locationId: 1, employeeId: 1 });
schema.index({ organizationId: 1, locationId: 1, managerId: 1 });

export const KnowledgeAssignment =
    models.KnowledgeAssignment || model("KnowledgeAssignment", schema);
