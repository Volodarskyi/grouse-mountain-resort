"use client";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { Alert, Form, Input, Select, Table, Tag } from "antd";
import { useRef, useState } from "react";
import Link from "next/link";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { useStores } from "@/store/hooks/useStores";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { AuthUser } from "@/features/auth/lib/session";
import type {
    OwnerData,
    OrganizationRow,
    UserRow,
    StructureOption,
} from "../model/ownerTypes";
import { OrganizationStructure } from "./OrganizationStructure";
import { descendantIds } from "../lib/employeeTree";
import { SignOutButton } from "./SignOutButton";
import "./OwnerDashboard.Styles.scss";

type Labels = Dictionary["ownerDashboard"];
export function OrganizationManagement({
    initialData,
    actor,
    labels: t,
    locale,
}: {
    initialData: OwnerData;
    actor: AuthUser;
    labels: Labels;
    locale: Locale;
}) {
    const [data, setData] = useState(initialData);
    const organization = data.organizations[0];
    const [orgForm] = Form.useForm();
    const [userForm] = Form.useForm();
    const [orgEditor, setOrgEditor] = useState<{ id?: string } | null>(null);
    const [userEditor, setUserEditor] = useState<{
        id?: string;
        isOwner: boolean;
        status: string;
    } | null>(null);
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);
    const [feedback, setFeedback] = useState<{
        type: "success" | "error" | "warning";
        text: string;
    } | null>(null);
    const { modalStore } = useStores();
    const access = Form.useWatch("accessLevel", userForm);
    const orgId = Form.useWatch("organizationId", userForm);
    const departmentId = Form.useWatch("departmentId", userForm);
    const excludedManagers = userEditor?.id
        ? descendantIds(data.users, userEditor.id)
        : new Set<string>();
    const statusText = (status: string) =>
        t.statuses[status as keyof typeof t.statuses] ?? status;
    const required = [
        { required: true, whitespace: true, message: t.required },
    ];

    async function mutate(
        url: string,
        method: string,
        body?: unknown,
    ): Promise<boolean> {
        if (pending.current) return false;
        pending.current = true;
        setBusy(true);
        setFeedback(null);
        try {
            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            });
            const result = await response.json();
            if (response.status === 401) {
                window.location.replace(`/login?lang=${locale}`);
                return false;
            }
            if (!response.ok) {
                setFeedback({
                    type: "error",
                    text:
                        t.errors[result.error as keyof Labels["errors"]] ??
                        t.errors.unavailable,
                });
                return false;
            }
            setOrgEditor(null);
            setUserEditor(null);
            setFeedback({
                type: result.invitationSent === false ? "warning" : "success",
                text:
                    result.invitationSent === false
                        ? t.createdNoEmail
                        : result.sent || result.invitationSent
                          ? t.invitationSent
                          : t.saved,
            });
            if (
                method === "DELETE" &&
                url === `/api/owner/organizations/${organization.id}`
            ) {
                window.location.replace(`/owner?lang=${locale}`);
                return true;
            }
            const fresh = await fetch(
                `/api/org/${organization.slug}/management`,
                {
                    cache: "no-store",
                },
            );
            if (!fresh.ok) throw new Error();
            setData(await fresh.json());
            return true;
        } catch {
            setFeedback({ type: "error", text: t.errors.unavailable });
            return false;
        } finally {
            pending.current = false;
            setBusy(false);
        }
    }
    function editOrg(row?: OrganizationRow) {
        orgForm.resetFields();
        orgForm.setFieldsValue(row ?? { name: "", slug: "", status: "active" });
        setOrgEditor(row ? { id: row.id } : {});
        setUserEditor(null);
        setFeedback(null);
    }
    function editUser(row?: UserRow) {
        userForm.resetFields();
        userForm.setFieldsValue(
            row ?? {
                firstName: "",
                secondName: "",
                email: "",
                jobTitle: "",
                accessLevel: "employee",
                organizationId: organization.id,
                locationIds: [],
                groupIds: [],
                departmentId: "",
                managerId: "",
                status: "pending",
            },
        );
        setUserEditor({
            id: row?.id,
            isOwner: row?.isOwner ?? false,
            status: row?.status ?? "pending",
        });
        setOrgEditor(null);
        setFeedback(null);
    }
    function addEmployee(department: StructureOption, manager?: UserRow) {
        editUser();
        userForm.setFieldsValue({
            organizationId: department.organizationId,
            departmentId: department.id,
            managerId: manager?.id ?? "",
        });
        requestAnimationFrame(() =>
            document
                .getElementById("owner-user-editor")
                ?.scrollIntoView({ behavior: "smooth", block: "start" }),
        );
    }
    function confirmDelete(url: string, name: string, isUser: boolean) {
        modalStore.openModal(
            "CONFIRM_ACTION",
            {
                message: t.confirmDelete,
                details: `${name}. ${isUser ? t.deleteUserHint : t.deleteOrgHint}`,
            },
            {
                title: t.delete,
                cancelText: t.cancel,
                confirmText: t.delete,
                onConfirm: () => {
                    void mutate(url, "DELETE");
                },
            },
        );
    }

    return (
        <main className="owner-dashboard owner-management">
            <header className="owner-dashboard__header">
                <div className="owner-management__heading">
                    <Link
                        href={`/owner?lang=${locale}`}
                        className="owner-management__back"
                        aria-label={t.backToOrganizations}
                    >
                        <UiIcon src="/assets/icons/icon-back.svg" />
                    </Link>
                    <div>
                        <h1>{t.manageOrganization}</h1>
                        <p>{organization.name}</p>
                    </div>
                </div>
                <SignOutButton
                    label={t.signOut}
                    errorLabel={t.errors.unavailable}
                    locale={locale}
                />
            </header>
            <div className="owner-dashboard__content">
                {feedback && (
                    <Alert
                        type={feedback.type}
                        title={feedback.text}
                        showIcon
                        role={feedback.type === "error" ? "alert" : "status"}
                    />
                )}
                <section>
                    <div className="owner-dashboard__section-heading">
                        <h2>{organization.name}</h2>
                        <div className="owner-dashboard__actions">
                            <UiButton
                                disabled={busy}
                                onClick={() => editOrg(organization)}
                            >
                                {t.editOrganization}
                            </UiButton>
                            <UiButton
                                variant="secondary"
                                disabled={busy}
                                onClick={() =>
                                    confirmDelete(
                                        `/api/owner/organizations/${organization.id}`,
                                        organization.name,
                                        false,
                                    )
                                }
                            >
                                {t.delete}
                            </UiButton>
                        </div>
                    </div>
                    {orgEditor && (
                        <Form
                            form={orgForm}
                            layout="vertical"
                            requiredMark={false}
                            disabled={busy}
                            className="owner-dashboard__editor"
                            onFinish={(values) =>
                                void mutate(
                                    orgEditor.id
                                        ? `/api/owner/organizations/${orgEditor.id}`
                                        : "/api/owner/organizations",
                                    orgEditor.id ? "PATCH" : "POST",
                                    values,
                                )
                            }
                        >
                            <h3>
                                {orgEditor.id
                                    ? t.editOrganization
                                    : t.addOrganization}
                            </h3>
                            <div className="owner-dashboard__fields">
                                <Form.Item
                                    name="name"
                                    label={t.name}
                                    rules={required}
                                >
                                    <Input maxLength={150} />
                                </Form.Item>
                                <Form.Item
                                    name="slug"
                                    label={t.slug}
                                    extra={t.slugHint}
                                    rules={[
                                        ...required,
                                        {
                                            pattern:
                                                /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
                                            message: t.slugHint,
                                        },
                                    ]}
                                >
                                    <Input
                                        maxLength={100}
                                        disabled={Boolean(orgEditor.id)}
                                    />
                                </Form.Item>
                                <Form.Item name="status" label={t.status}>
                                    <Select
                                        options={["active", "inactive"].map(
                                            (value) => ({
                                                value,
                                                label: statusText(value),
                                            }),
                                        )}
                                    />
                                </Form.Item>
                            </div>
                            <div className="owner-dashboard__actions">
                                <UiButton type="submit" disabled={busy}>
                                    {t.save}
                                </UiButton>
                                <UiButton
                                    variant="secondary"
                                    disabled={busy}
                                    onClick={() => setOrgEditor(null)}
                                >
                                    {t.cancel}
                                </UiButton>
                            </div>
                        </Form>
                    )}
                </section>
                {data.canManageStructure && (
                    <OrganizationStructure
                        data={data}
                        labels={t}
                        busy={busy}
                        mutate={mutate}
                        addEmployee={addEmployee}
                        editEmployee={(user) => {
                            editUser(user);
                            requestAnimationFrame(() =>
                                document
                                    .getElementById("owner-user-editor")
                                    ?.scrollIntoView({
                                        behavior: "smooth",
                                        block: "start",
                                    }),
                            );
                        }}
                    />
                )}
                <section>
                    <div className="owner-dashboard__section-heading">
                        <h2>
                            {t.users} ({data.users.length})
                        </h2>
                        <UiButton disabled={busy} onClick={() => editUser()}>
                            {t.addUser}
                        </UiButton>
                    </div>
                    {userEditor && (
                        <Form
                            id="owner-user-editor"
                            form={userForm}
                            layout="vertical"
                            requiredMark={false}
                            disabled={busy}
                            className="owner-dashboard__editor"
                            onValuesChange={(changed) => {
                                if (
                                    "accessLevel" in changed &&
                                    changed.accessLevel === "super_admin"
                                )
                                    userForm.setFieldsValue({
                                        organizationId: "",
                                        locationIds: [],
                                        groupIds: [],
                                        departmentId: "",
                                        managerId: "",
                                    });
                                if ("organizationId" in changed)
                                    userForm.setFieldsValue({
                                        locationIds: [],
                                        groupIds: [],
                                        departmentId: "",
                                        managerId: "",
                                    });
                                if ("departmentId" in changed)
                                    userForm.setFieldValue("managerId", "");
                            }}
                            onFinish={(values) => {
                                const { status, ...fields } = values;
                                const profile = {
                                    ...fields,
                                    organizationId: organization.id,
                                };
                                void mutate(
                                    userEditor.id
                                        ? `/api/owner/users/${userEditor.id}`
                                        : "/api/owner/users",
                                    userEditor.id ? "PATCH" : "POST",
                                    userEditor.id
                                        ? { profile, status }
                                        : { profile, locale },
                                );
                            }}
                        >
                            <h3>{userEditor.id ? t.editUser : t.addUser}</h3>
                            <p>{t.userInvitationHint}</p>
                            <div className="owner-dashboard__fields">
                                <Form.Item
                                    name="firstName"
                                    label={t.firstName}
                                    rules={required}
                                >
                                    <Input maxLength={100} />
                                </Form.Item>
                                <Form.Item
                                    name="secondName"
                                    label={t.secondName}
                                    rules={required}
                                >
                                    <Input maxLength={100} />
                                </Form.Item>
                                <Form.Item
                                    name="email"
                                    label={t.email}
                                    rules={[
                                        {
                                            required: true,
                                            type: "email",
                                            message: t.invalidEmail,
                                        },
                                    ]}
                                    normalize={(value: string) => value.trim()}
                                >
                                    <Input type="email" maxLength={254} />
                                </Form.Item>
                                <Form.Item
                                    name="jobTitle"
                                    label={t.jobTitle}
                                    rules={required}
                                >
                                    <Input maxLength={100} />
                                </Form.Item>
                                <Form.Item name="accessLevel" hidden>
                                    <Input />
                                </Form.Item>
                                <Form.Item name="organizationId" hidden>
                                    <Input />
                                </Form.Item>
                                <Form.Item
                                    name="locationIds"
                                    label={t.locations}
                                >
                                    <Select
                                        mode="multiple"
                                        disabled={
                                            access === "super_admin" || !orgId
                                        }
                                        options={data.locations
                                            .filter(
                                                (row) =>
                                                    row.organizationId ===
                                                    orgId,
                                            )
                                            .map((row) => ({
                                                value: row.id,
                                                label: row.name,
                                            }))}
                                    />
                                </Form.Item>
                                <Form.Item
                                    name="departmentId"
                                    label={t.department}
                                    rules={
                                        access === "employee" ? required : []
                                    }
                                >
                                    <Select
                                        disabled={access === "super_admin"}
                                        options={[
                                            {
                                                value: "",
                                                label: t.noDepartment,
                                            },
                                            ...data.departments
                                                .filter(
                                                    (item) =>
                                                        item.organizationId ===
                                                        orgId,
                                                )
                                                .map((item) => ({
                                                    value: item.id,
                                                    label: item.name,
                                                })),
                                        ]}
                                    />
                                </Form.Item>
                                <Form.Item name="managerId" label={t.manager}>
                                    <Select
                                        disabled={
                                            access === "super_admin" ||
                                            !departmentId
                                        }
                                        options={[
                                            { value: "", label: t.noManager },
                                            ...data.users
                                                .filter(
                                                    (user) =>
                                                        user.organizationId ===
                                                            orgId &&
                                                        user.departmentId ===
                                                            departmentId &&
                                                        user.accessLevel ===
                                                            "employee" &&
                                                        user.status !==
                                                            "fired" &&
                                                        !excludedManagers.has(
                                                            user.id,
                                                        ),
                                                )
                                                .map((user) => ({
                                                    value: user.id,
                                                    label: `${user.firstName} ${user.secondName} · ${user.jobTitle}`,
                                                })),
                                        ]}
                                    />
                                </Form.Item>
                                <Form.Item name="groupIds" label={t.groups}>
                                    <Select
                                        mode="multiple"
                                        disabled={access === "super_admin"}
                                        options={data.groups
                                            .filter(
                                                (item) =>
                                                    item.organizationId ===
                                                    orgId,
                                            )
                                            .map((item) => ({
                                                value: item.id,
                                                label: item.name,
                                            }))}
                                    />
                                </Form.Item>
                                <Form.Item name="status" label={t.status}>
                                    <Select
                                        disabled={
                                            !userEditor.id ||
                                            userEditor.status === "pending" ||
                                            userEditor.isOwner ||
                                            userEditor.id === actor.id
                                        }
                                        options={(userEditor.status ===
                                        "pending"
                                            ? ["pending"]
                                            : [
                                                  "active",
                                                  "fired",
                                                  ...(userEditor.status ===
                                                      "new" ||
                                                  userEditor.status ===
                                                      "updated"
                                                      ? [userEditor.status]
                                                      : []),
                                              ]
                                        ).map((value) => ({
                                            value,
                                            label: statusText(value),
                                        }))}
                                    />
                                </Form.Item>
                            </div>
                            <div className="owner-dashboard__actions">
                                <UiButton type="submit" disabled={busy}>
                                    {userEditor.id ? t.save : t.createAndInvite}
                                </UiButton>
                                <UiButton
                                    variant="secondary"
                                    disabled={busy}
                                    onClick={() => setUserEditor(null)}
                                >
                                    {t.cancel}
                                </UiButton>
                            </div>
                        </Form>
                    )}
                    <Table<UserRow>
                        rowKey="id"
                        dataSource={data.users}
                        loading={busy}
                        locale={{ emptyText: t.noUsers }}
                        pagination={false}
                        scroll={{ x: 1100 }}
                        columns={[
                            {
                                title: t.name,
                                render: (_, row) => (
                                    <>
                                        {row.firstName} {row.secondName}{" "}
                                        {row.isOwner && <Tag>{t.owner}</Tag>}
                                    </>
                                ),
                            },
                            { title: t.email, dataIndex: "email" },
                            { title: t.jobTitle, dataIndex: "jobTitle" },
                            {
                                title: t.permissions,
                                render: (_, row) =>
                                    row.accessLevel === "super_admin"
                                        ? t.superAdmin
                                        : t.employee,
                            },
                            {
                                title: t.organization,
                                render: (_, row) =>
                                    data.organizations.find(
                                        (org) => org.id === row.organizationId,
                                    )?.name ?? t.noOrganization,
                            },
                            {
                                title: t.status,
                                dataIndex: "status",
                                render: statusText,
                            },
                            {
                                title: t.actions,
                                render: (_, row) => (
                                    <div className="owner-dashboard__actions">
                                        <UiButton
                                            disabled={busy}
                                            size="s"
                                            onClick={() => editUser(row)}
                                        >
                                            {t.edit}
                                        </UiButton>
                                        {row.status === "pending" && (
                                            <UiButton
                                                disabled={busy}
                                                size="s"
                                                onClick={() =>
                                                    void mutate(
                                                        `/api/owner/users/${row.id}/invitation`,
                                                        "POST",
                                                        { locale },
                                                    )
                                                }
                                            >
                                                {t.resendInvitation}
                                            </UiButton>
                                        )}
                                        <UiButton
                                            disabled={
                                                busy ||
                                                row.isOwner ||
                                                row.id === actor.id
                                            }
                                            size="s"
                                            variant="secondary"
                                            onClick={() =>
                                                confirmDelete(
                                                    `/api/owner/users/${row.id}`,
                                                    `${row.firstName} ${row.secondName}`,
                                                    true,
                                                )
                                            }
                                        >
                                            {t.delete}
                                        </UiButton>
                                    </div>
                                ),
                            },
                        ]}
                    />
                </section>
            </div>
        </main>
    );
}
