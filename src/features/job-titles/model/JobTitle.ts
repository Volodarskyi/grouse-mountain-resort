import { model, models, Schema, type InferSchemaType } from "mongoose";

const jobTitleSchema = new Schema(
    {
        jobTitle: { type: String, required: true, trim: true, maxlength: 150 },
        description: { type: String, default: "", trim: true, maxlength: 2000 },
    },
    { timestamps: true },
);

export type JobTitleDocument = InferSchemaType<typeof jobTitleSchema>;
export const JobTitle = models.JobTitle || model("JobTitle", jobTitleSchema);
