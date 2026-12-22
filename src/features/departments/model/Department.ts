import { deleteModel, model, models, Schema } from "mongoose";

const schema = new Schema(
    {
        organizationId: {
            type: Schema.Types.ObjectId,
            ref: "Organization",
            required: true,
        },
        name: { type: String, required: true, trim: true, maxlength: 150 },
        catalogId: { type: String, ref: "DepartmentCatalog" },
        parentId: { type: Schema.Types.ObjectId, ref: "Department" },
        groupId: { type: Schema.Types.ObjectId, ref: "EmployeeGroup" },
        hierarchyVersion: { type: Number, default: 0, select: false },
    },
    { timestamps: true },
);

schema.index({ organizationId: 1, name: 1 });
// Next.js can retain the pre-hierarchy model across development hot reloads.
// Recompile that model so strict writes do not silently discard parentId.
if (
    models.Department &&
    ["catalogId", "parentId", "groupId"].some(
        (path) => !models.Department.schema.path(path),
    )
) {
    deleteModel("Department");
}
export const Department = models.Department || model("Department", schema);
