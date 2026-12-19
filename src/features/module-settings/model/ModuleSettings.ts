import { model, models, Schema } from "mongoose";

const submoduleSchema = new Schema(
    {
        slug: { type: String, required: true },
        name: { type: String, required: true, maxlength: 150 },
        description: { type: String, default: "", maxlength: 2000 },
    },
    { _id: false },
);
const translationSchema = new Schema(
    {
        name: { type: String, required: true, maxlength: 150 },
        description: { type: String, default: "", maxlength: 2000 },
        submodules: { type: [submoduleSchema], default: [] },
    },
    { _id: false },
);
const schema = new Schema(
    {
        slug: { type: String, required: true, unique: true },
        translations: { en: translationSchema, fr: translationSchema },
        allLocationTypes: { type: Boolean, default: true },
        locationTypeIds: { type: [String], default: [] },
        allDepartments: { type: Boolean, default: false },
        departmentIds: { type: [String], default: [] },
    },
    { timestamps: true },
);

export const ModuleSettings =
    models.ModuleSettings || model("ModuleSettings", schema);
