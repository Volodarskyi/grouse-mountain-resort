import { model, models, Schema, type InferSchemaType } from "mongoose";

export const userStatuses = [
    "new",
    "pending",
    "active",
    "updated",
    "fired",
] as const;

const userSkillSchema = new Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        rank: {
            type: Number,
            required: true,
            min: 0,
            max: 10,
        },
    },
    {
        _id: false,
    },
);

const userSchema = new Schema(
    {
        firstName: {
            type: String,
            required: true,
            trim: true,
        },
        secondName: {
            type: String,
            required: true,
            trim: true,
        },
        phone: {
            type: String,
            trim: true,
            default: "",
        },
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            unique: true,
        },
        password: {
            type: String,
            required: function (this: {
                bootstrapOwnerKey?: string;
                status?: string;
                invitationHash?: string;
            }) {
                return (
                    this.status !== "pending" ||
                    (!this.invitationHash && this.bootstrapOwnerKey !== "owner")
                );
            },
            select: false,
        },
        // Only the keyed bootstrap service can assign these fields.
        accessLevel: { type: String, enum: ["super_admin", "employee"] },
        authVersion: { type: Number, default: 0, select: false },
        deletedAt: { type: Date, select: false },
        bootstrapOwnerKey: { type: String, enum: ["owner"], select: false },
        invitationHash: { type: String, select: false },
        invitationExpiresAt: { type: Date, select: false },
        invitationSentAt: { type: Date, select: false },
        jobTitle: {
            type: String,
            trim: true,
        },
        jobTitleId: { type: Schema.Types.ObjectId, ref: "JobTitle" },
        staffAdminRole: {
            type: String,
            enum: ["", "organization_admin", "department_admin", "group_admin"],
            default: "",
        },
        staffAdminScopeId: { type: Schema.Types.ObjectId },
        organizationId: {
            type: Schema.Types.ObjectId,
            ref: "Organization",
        },
        locationIds: {
            type: [{ type: Schema.Types.ObjectId, ref: "Location" }],
            default: undefined,
        },
        groupIds: [{ type: Schema.Types.ObjectId, ref: "EmployeeGroup" }],
        managerId: { type: Schema.Types.ObjectId, ref: "User" },
        departmentId: {
            type: Schema.Types.ObjectId,
            ref: "Department",
        },
        skills: {
            type: [userSkillSchema],
            default: [],
        },
        status: {
            type: String,
            enum: userStatuses,
            default: "new",
        },
    },
    {
        timestamps: true,
    },
);

userSchema.index(
    { bootstrapOwnerKey: 1 },
    {
        unique: true,
        partialFilterExpression: { bootstrapOwnerKey: { $type: "string" } },
    },
);

userSchema.index({ organizationId: 1, departmentId: 1, managerId: 1 });

export type UserStatus = (typeof userStatuses)[number];
export type UserDocument = InferSchemaType<typeof userSchema>;

export const User = models.User || model("User", userSchema);
