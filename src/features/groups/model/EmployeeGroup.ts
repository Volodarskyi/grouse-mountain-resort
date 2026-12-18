import { model, models, Schema } from "mongoose";

const schema = new Schema(
    {
        organizationId: {
            type: Schema.Types.ObjectId,
            ref: "Organization",
            required: true,
        },
        name: { type: String, required: true, trim: true, maxlength: 150 },
    },
    { timestamps: true },
);

schema.index({ organizationId: 1, name: 1 });
export const EmployeeGroup =
    models.EmployeeGroup || model("EmployeeGroup", schema);
