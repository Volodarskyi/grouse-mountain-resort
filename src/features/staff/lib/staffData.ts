import mongoose, { type ClientSession } from "mongoose";
import { randomBytes } from "node:crypto";
import { getCurrentUser } from "@/features/auth/lib/session";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { hashInvitationToken } from "@/features/auth/lib/ownerInvitation";
import Organization from "@/features/organizations/model/Organization";
import Location from "@/features/locations/model/Location";
import { Department } from "@/features/departments/model/Department";
import { DepartmentCatalog } from "@/features/department-catalog/model/DepartmentCatalog";
import { JobTitle } from "@/features/job-titles/model/JobTitle";
import { EmployeeGroup } from "@/features/groups/model/EmployeeGroup";
import { User } from "@/features/users/model/User";
import { Session } from "@/features/auth/model/Session";
import { validateEmployeeScope } from "@/features/owner/lib/employeeHierarchy";
import { organizationSlugSchema } from "@/features/owner/lib/structureValidation";
import { userLocationIds, userJobTitle } from "@/features/users/lib/userFields";
import type {
    StaffActor,
    StaffData,
    StaffDepartment,
    StaffEmployee,
} from "../model/staffTypes";
import {
    canGrant,
    departmentWithin,
    managesDepartment,
    managesEmployee,
} from "./staffAccess";
import { staffCommandSchema } from "./staffValidation";
import { departmentHierarchy } from "./departmentHierarchy";

const str = (value: unknown) => (value ? String(value) : "");
const denied = () => {
    throw new InvitationError("forbidden", 403);
};
const invalid = () => {
    throw new InvitationError("scope", 400);
};

function departmentRow(row: Record<string, unknown>): StaffDepartment {
    return {
        id: str(row._id),
        name: str(row.name),
        catalogId: str(row.catalogId),
        parentId: str(row.parentId),
        groupId: str(row.groupId),
    };
}
function employeeRow(row: Record<string, unknown>): StaffEmployee {
    return {
        id: str(row._id),
        firstName: str(row.firstName),
        secondName: str(row.secondName),
        email: str(row.email),
        jobTitle: userJobTitle(row),
        jobTitleId: str(row.jobTitleId),
        departmentId: str(row.departmentId),
        managerId: str(row.managerId),
        groupIds: ((row.groupIds ?? []) as unknown[]).map(String),
        locationIds: userLocationIds(row),
        status: str(row.status),
        staffAdminRole: (row.staffAdminRole ||
            "") as StaffEmployee["staffAdminRole"],
        staffAdminScopeId: str(row.staffAdminScopeId),
    };
}

export async function staffContext(slug: string, session?: ClientSession) {
    organizationSlugSchema.parse(slug);
    const signedIn = await getCurrentUser();
    if (!signedIn) throw new InvitationError("unauthenticated", 401);
    const organization = await Organization.findOne({ slug, status: "active" })
        .session(session ?? null)
        .lean();
    if (!organization) throw new InvitationError("notFound", 404);
    const user = await User.findOne({
        _id: signedIn.id,
        status: "active",
        deletedAt: { $exists: false },
    })
        .session(session ?? null)
        .lean();
    if (!user) denied();
    const organizationId = str(organization._id);
    const actor: StaffActor = {
        id: signedIn.id,
        organizationId,
        superAdmin: user.accessLevel === "super_admin",
        role: user.staffAdminRole || "",
        scopeId: str(user.staffAdminScopeId),
    };
    if (!actor.superAdmin && str(user.organizationId) !== organizationId)
        denied();
    if (actor.role === "organization_admin" && actor.scopeId !== organizationId)
        denied();
    const catalog = (
        await DepartmentCatalog.find()
            .sort({ name: 1 })
            .session(session ?? null)
            .lean()
    ).map((row) => ({
        id: str(row._id),
        parentId: str(row.parentId),
        name: str(row.name),
    }));
    const departments = departmentHierarchy(
        (
            await Department.find({ organizationId })
                .sort({ name: 1 })
                .session(session ?? null)
                .lean()
        ).map(departmentRow),
        catalog,
    );
    if (
        !actor.superAdmin &&
        actor.role === "department_admin" &&
        !departments.some((d) => d.id === actor.scopeId)
    )
        denied();
    if (
        !actor.superAdmin &&
        actor.role === "group_admin" &&
        !(await EmployeeGroup.exists({
            _id: actor.scopeId,
            organizationId,
        }).session(session ?? null))
    )
        denied();
    return { actor, organization, organizationId, departments, catalog };
}

export async function getStaffData(slug: string): Promise<StaffData> {
    const { actor, organization, organizationId, departments, catalog } =
        await staffContext(slug);
    const [users, titles, groups, locations] = await Promise.all([
        User.find({
            organizationId,
            accessLevel: { $ne: "super_admin" },
            deletedAt: { $exists: false },
        })
            .sort({ firstName: 1, secondName: 1 })
            .lean(),
        JobTitle.find().sort({ jobTitle: 1 }).lean(),
        EmployeeGroup.find({ organizationId }).sort({ name: 1 }).lean(),
        Location.find({ organizationId, status: "active" })
            .sort({ name: 1 })
            .lean(),
    ]);
    const employees = users
        .map(employeeRow)
        .filter(
            (u: StaffEmployee) =>
                u.id === actor.id || managesEmployee(actor, departments, u),
        );
    const names = new Map<string, string>(catalog.map((r) => [r.id, r.name]));
    const jobNames = new Map<string, string>(
        titles.map((r) => [str(r._id), r.jobTitle]),
    );
    return {
        organization: { id: organizationId, slug, name: organization.name },
        actor,
        departments: departments.map((d) => ({
            ...d,
            name: names.get(d.catalogId) ?? d.name,
        })),
        employees: employees.map((u: StaffEmployee) => ({
            ...u,
            jobTitle: jobNames.get(u.jobTitleId) ?? u.jobTitle,
        })),
        catalog,
        jobTitles: titles.map((r) => ({ id: str(r._id), name: r.jobTitle })),
        groups: groups.map((r) => ({ id: str(r._id), name: r.name })),
        locations: locations.map((r) => ({ id: str(r._id), name: r.name })),
    };
}

export async function saveStaff(slug: string, input: unknown) {
    const data = staffCommandSchema.parse(input);
    // Serialize structure changes within the organization; employee writes also
    // lock departments shared with the existing owner employee writer.
    const initial = await staffContext(slug);
    if (!initial.actor.superAdmin && !initial.actor.role) denied();
    if (data.kind === "invite") {
        const user = await User.findOne({
            _id: data.id,
            organizationId: initial.organizationId,
            accessLevel: { $ne: "super_admin" },
            deletedAt: { $exists: false },
        }).lean();
        if (!user) throw new InvitationError("notFound", 404);
        if (
            !managesEmployee(
                initial.actor,
                initial.departments,
                employeeRow(user),
            )
        )
            denied();
        return { inviteId: data.id, locale: data.locale };
    }
    await mongoose.connection.transaction(async (session) => {
        await Organization.updateOne(
            { _id: initial.organizationId },
            { $inc: { __v: 1 } },
            { session },
        );
        const { actor, organizationId, departments } = await staffContext(
            slug,
            session,
        );
        const options = { session };
        if (data.kind === "department" || data.kind === "deleteDepartment") {
            const existing = data.id
                ? departments.find((d) => d.id === data.id)
                : undefined;
            if (data.id && !existing)
                throw new InvitationError("notFound", 404);
            if (existing && !managesDepartment(actor, departments, existing.id))
                denied();
            if (data.kind === "deleteDepartment") {
                if (
                    departments.some(
                        (department) => department.parentId === data.id,
                    ) ||
                    (await Department.exists({
                        organizationId,
                        parentId: data.id,
                    }).session(session)) ||
                    (await User.exists({
                        organizationId,
                        departmentId: data.id,
                        deletedAt: { $exists: false },
                    }).session(session)) ||
                    (await User.exists({
                        organizationId,
                        staffAdminRole: "department_admin",
                        staffAdminScopeId: data.id,
                        deletedAt: { $exists: false },
                    }).session(session))
                )
                    throw new InvitationError("departmentInUse", 409);
                await Department.deleteOne(
                    { _id: data.id, organizationId },
                    options,
                );
                return;
            }
            const catalog = await DepartmentCatalog.findById(data.catalogId)
                .session(session)
                .lean();
            if (!catalog) invalid();
            const catalogParents = catalog.parentId
                ? departments.filter(
                      (department) =>
                          department.catalogId === str(catalog.parentId),
                  )
                : [];
            const parentId =
                data.parentId ||
                (catalogParents.length === 1 ? catalogParents[0].id : "");
            const parent = parentId
                ? departments.find((d) => d.id === parentId)
                : undefined;
            if (parentId && !parent) invalid();
            if (catalog.parentId && parent?.catalogId !== str(catalog.parentId))
                invalid();
            if (
                parent &&
                data.id &&
                departmentWithin(departments, parent.id, data.id)
            )
                throw new InvitationError("hierarchyCycle", 409);
            if (
                (!existing || existing.parentId !== parentId) &&
                (parent
                    ? !managesDepartment(actor, departments, parent.id)
                    : !(
                          actor.superAdmin ||
                          actor.role === "organization_admin" ||
                          (actor.role === "group_admin" &&
                              data.groupId === actor.scopeId)
                      ))
            )
                denied();
            const groupId = parent ? parent.groupId : data.groupId;
            if (data.parentId && parent && data.groupId !== parent.groupId)
                invalid();
            if (
                groupId &&
                !(await EmployeeGroup.exists({
                    _id: groupId,
                    organizationId,
                }).session(session))
            )
                invalid();
            if (
                actor.role === "group_admin" &&
                !actor.superAdmin &&
                groupId !== actor.scopeId
            )
                denied();
            if (existing && existing.groupId !== groupId) {
                if (
                    departments.some(
                        (department) => department.parentId === existing.id,
                    ) ||
                    (await Department.exists({
                        parentId: existing.id,
                        organizationId,
                    }).session(session)) ||
                    (await User.exists({
                        departmentId: existing.id,
                        deletedAt: { $exists: false },
                    }).session(session))
                )
                    throw new InvitationError("departmentInUse", 409);
            }
            if (
                await Department.exists({
                    organizationId,
                    parentId: parentId || null,
                    catalogId: data.catalogId,
                    ...(data.id ? { _id: { $ne: data.id } } : {}),
                }).session(session)
            )
                throw new InvitationError("duplicate", 409);
            const fields = {
                catalogId: data.catalogId,
                name: catalog.name,
                parentId: parentId || null,
                groupId: groupId || null,
            };
            if (existing)
                await Department.updateOne(
                    { _id: data.id, organizationId },
                    { $set: fields, $inc: { hierarchyVersion: 1 } },
                    options,
                );
            else
                await Department.create(
                    [{ organizationId, ...fields }],
                    options,
                );
            return;
        }
        const existing = data.id
            ? await User.findOne({
                  _id: data.id,
                  organizationId,
                  accessLevel: { $ne: "super_admin" },
                  deletedAt: { $exists: false },
              })
                  .select("+bootstrapOwnerKey")
                  .session(session)
                  .lean()
            : null;
        if (data.id && !existing) throw new InvitationError("notFound", 404);
        if (
            existing &&
            (existing.bootstrapOwnerKey === "owner" ||
                !managesEmployee(actor, departments, employeeRow(existing)) ||
                !canGrant(
                    actor,
                    departments,
                    existing.staffAdminRole || "",
                    str(existing.staffAdminScopeId),
                ))
        )
            denied();
        const locks = [
            ...new Set(
                [
                    str(existing?.departmentId),
                    data.kind === "employee" ? data.departmentId : "",
                ].filter(Boolean),
            ),
        ].sort();
        for (const id of locks)
            await Department.updateOne(
                { _id: id, organizationId },
                { $inc: { hierarchyVersion: 1 } },
                options,
            );
        if (data.kind === "deleteEmployee") {
            if (data.id === actor.id)
                throw new InvitationError("selfProtected", 409);
            if (
                await User.exists({
                    managerId: data.id,
                    deletedAt: { $exists: false },
                }).session(session)
            )
                throw new InvitationError("hasSubordinates", 409);
            await User.updateOne(
                { _id: data.id, organizationId },
                {
                    $set: { status: "fired", deletedAt: new Date() },
                    $inc: { authVersion: 1 },
                    $unset: {
                        invitationHash: "",
                        invitationSentAt: "",
                        invitationExpiresAt: "",
                    },
                },
                options,
            );
            await Session.deleteMany({ userId: data.id }, options);
            return;
        }
        if (
            !managesEmployee(actor, departments, data) ||
            !canGrant(
                actor,
                departments,
                data.staffAdminRole,
                data.staffAdminScopeId,
            )
        )
            denied();
        if (!actor.superAdmin && actor.role === "group_admin") {
            const previous = (existing?.groupIds ?? [])
                .map(String)
                .filter((id: string) => id !== actor.scopeId)
                .sort();
            const requested = data.groupIds
                .filter((id) => id !== actor.scopeId)
                .sort();
            if (JSON.stringify(previous) !== JSON.stringify(requested))
                denied();
        }
        if (
            data.id === actor.id &&
            (data.staffAdminRole !== existing.staffAdminRole ||
                data.staffAdminScopeId !== str(existing.staffAdminScopeId))
        )
            throw new InvitationError("selfProtected", 409);
        if (
            data.staffAdminRole === "organization_admin" &&
            data.staffAdminScopeId !== organizationId
        )
            invalid();
        if (
            data.staffAdminRole === "department_admin" &&
            !departments.some((d) => d.id === data.staffAdminScopeId)
        )
            invalid();
        if (
            data.staffAdminRole === "group_admin" &&
            !(await EmployeeGroup.exists({
                _id: data.staffAdminScopeId,
                organizationId,
            }).session(session))
        )
            invalid();
        const department = departments.find((d) => d.id === data.departmentId);
        if (department?.groupId && !data.groupIds.includes(department.groupId))
            invalid();
        const title = await JobTitle.findById(data.jobTitleId)
            .session(session)
            .lean();
        if (!title) invalid();
        const scope = await validateEmployeeScope(
            {
                organizationId,
                departmentId: data.departmentId,
                managerId: data.managerId,
                groupIds: data.groupIds,
                locationIds: data.locationIds,
            },
            data.id || undefined,
            session,
        );
        if (
            existing &&
            str(existing.departmentId) !== data.departmentId &&
            (await User.exists({
                managerId: data.id,
                deletedAt: { $exists: false },
            }).session(session))
        )
            throw new InvitationError("hasSubordinates", 409);
        const { kind: _kind, id: _id, ...profile } = data;
        const fields = {
            ...profile,
            ...scope,
            jobTitle: title.jobTitle,
            managerId: data.managerId || null,
            staffAdminScopeId: data.staffAdminScopeId || null,
        };
        if (existing) {
            const resetInvitation =
                existing.status === "pending" && existing.email !== data.email;
            await User.updateOne(
                { _id: data.id, organizationId },
                {
                    $set: {
                        ...fields,
                        ...(resetInvitation
                            ? {
                                  invitationHash: hashInvitationToken(
                                      randomBytes(32).toString("hex"),
                                  ),
                              }
                            : {}),
                    },
                    $inc: { authVersion: data.id === actor.id ? 0 : 1 },
                    ...(resetInvitation
                        ? {
                              $unset: {
                                  invitationSentAt: "",
                                  invitationExpiresAt: "",
                              },
                          }
                        : {}),
                },
                { ...options, runValidators: true },
            );
            if (data.id !== actor.id)
                await Session.deleteMany({ userId: data.id }, options);
        } else {
            await User.create(
                [
                    {
                        ...fields,
                        accessLevel: "employee",
                        status: "pending",
                        invitationHash: hashInvitationToken(
                            randomBytes(32).toString("hex"),
                        ),
                    },
                ],
                options,
            );
        }
    });
    return { saved: true };
}
