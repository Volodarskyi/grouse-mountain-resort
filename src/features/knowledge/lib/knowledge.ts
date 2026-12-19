import { requireLocationAccess } from "@/features/auth/lib/tenantAccess";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { User } from "@/features/users/model/User";
import { Department } from "@/features/departments/model/Department";
import Recipe from "@/features/recipes/model/Recipe";
import { getYoutubeEmbedUrl } from "@/features/recipes/lib/recipeUtils";
import { KnowledgeAssignment } from "../model/KnowledgeAssignment";
import type {
    KnowledgeData,
    KnowledgeParams,
    KnowledgeRow,
} from "../model/knowledgeTypes";
import { assignmentSchema, completionSchema } from "./knowledgeValidation";

async function context(params: KnowledgeParams) {
    return requireLocationAccess(params.organizationSlug, params.locationSlug);
}

function reportFilter(
    organizationId: unknown,
    locationId: unknown,
    managerId?: string,
) {
    return {
        organizationId,
        ...(managerId ? { managerId } : {}),
        status: "active",
        $or: [
            { locationIds: locationId },
            { locationIds: { $exists: false }, locations: locationId },
        ],
    };
}

function toRow(
    row: Record<string, unknown>,
    employeeName: string,
): KnowledgeRow {
    return {
        id: String(row._id),
        title: String(row.title),
        videoUrl: String(row.videoUrl),
        employeeId: String(row.employeeId),
        employeeName,
        completedAt: row.completedAt
            ? new Date(String(row.completedAt)).toISOString()
            : null,
    };
}

export async function getKnowledge(
    params: KnowledgeParams,
    management = false,
): Promise<KnowledgeData> {
    const { organization, location, user } = await context(params);
    const isSuperAdmin = user.accessLevel === "super_admin";
    const employees = await User.find(
        reportFilter(
            organization._id,
            location._id,
            isSuperAdmin ? undefined : user.id,
        ),
    )
        .select("firstName secondName departmentId")
        .sort({ firstName: 1, secondName: 1 })
        .lean();
    const choices = employees.map((employee) => ({
        id: String(employee._id),
        name: `${employee.firstName} ${employee.secondName}`,
        departmentId: String(employee.departmentId ?? ""),
    }));
    const departments = management
        ? await Department.find({
              organizationId: organization._id,
              _id: {
                  $in: choices
                      .map((employee) => employee.departmentId)
                      .filter(Boolean),
              },
          })
              .sort({ name: 1 })
              .lean()
        : [];
    const recipes = management
        ? await Recipe.find({
              organizationId: organization._id,
              locationIds: location._id,
              videoUrl: { $ne: "" },
          })
              .select("code name videoUrl")
              .sort({ name: 1 })
              .lean()
        : [];
    const rows = await KnowledgeAssignment.find({
        organizationId: organization._id,
        locationId: location._id,
        ...(isSuperAdmin
            ? {}
            : { $or: [{ employeeId: user.id }, { managerId: user.id }] }),
    })
        .sort({ createdAt: -1 })
        .lean();
    return {
        canManage:
            isSuperAdmin ||
            choices.length > 0 ||
            rows.some((row) => String(row.managerId) === user.id),
        employees: choices,
        departments: departments.map((department) => ({
            id: String(department._id),
            name: String(department.name),
        })),
        recipes: recipes
            .filter((recipe) => getYoutubeEmbedUrl(recipe.videoUrl ?? ""))
            .map((recipe) => ({
                code: String(recipe.code),
                name: String(recipe.name),
                videoUrl: String(recipe.videoUrl),
            })),
        own: rows
            .filter((row) => String(row.employeeId) === user.id)
            .map((row) => toRow(row, `${user.firstName} ${user.secondName}`)),
        assigned: rows
            .filter((row) => isSuperAdmin || String(row.managerId) === user.id)
            .map((row) =>
                toRow(
                    row,
                    choices.find(
                        (employee) => employee.id === String(row.employeeId),
                    )?.name ?? "",
                ),
            ),
    };
}

export async function assignKnowledge(params: KnowledgeParams, input: unknown) {
    const { organization, location, user } = await context(params);
    const value = assignmentSchema.parse(input);
    const employee = await User.findOne({
        ...reportFilter(
            organization._id,
            location._id,
            user.accessLevel === "super_admin" ? undefined : user.id,
        ),
        _id: value.employeeId,
    }).lean();
    if (!employee) throw new InvitationError("forbidden", 403);
    const recipe = await Recipe.findOne({
        organizationId: organization._id,
        locationIds: location._id,
        code: value.recipeCode,
    }).lean();
    if (!recipe || !getYoutubeEmbedUrl(recipe.videoUrl ?? ""))
        throw new InvitationError("invalid", 400);
    const row = await KnowledgeAssignment.create({
        ...value,
        title: recipe.name,
        videoUrl: recipe.videoUrl,
        organizationId: organization._id,
        locationId: location._id,
        managerId: user.id,
    });
    return toRow(
        row.toObject(),
        `${employee.firstName} ${employee.secondName}`,
    );
}

export async function completeKnowledge(
    params: KnowledgeParams,
    input: unknown,
) {
    const { organization, location, user } = await context(params);
    const { id } = completionSchema.parse(input);
    // Repeated requests keep the first completion timestamp.
    await KnowledgeAssignment.updateOne(
        {
            _id: id,
            organizationId: organization._id,
            locationId: location._id,
            employeeId: user.id,
            completedAt: null,
        },
        { $set: { completedAt: new Date() } },
    );
    const row = await KnowledgeAssignment.findOne({
        _id: id,
        organizationId: organization._id,
        locationId: location._id,
        employeeId: user.id,
    }).lean();
    if (!row) throw new InvitationError("notFound", 404);
    return toRow(row, `${user.firstName} ${user.secondName}`);
}
