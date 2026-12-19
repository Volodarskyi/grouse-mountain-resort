import { model, models, Schema } from "mongoose";

const schema = new Schema(
    {
        _id: { type: String, required: true },
        parentId: { type: String, default: "" },
        name: { type: String, required: true, trim: true, maxlength: 150 },
        description: { type: String, default: "", trim: true, maxlength: 2000 },
    },
    { timestamps: true },
);

export const DepartmentCatalog =
    models.DepartmentCatalog || model("DepartmentCatalog", schema);
