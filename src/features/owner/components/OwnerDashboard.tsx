"use client";
import { Alert, Form, Input, Select, Table, Tag } from "antd";
import { useRef, useState } from "react";
import Link from "next/link";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { useStores } from "@/store/hooks/useStores";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { AuthUser } from "@/features/auth/lib/session";
import type { OwnerData, OrganizationRow, UserRow } from "../model/ownerTypes";
import { SignOutButton } from "./SignOutButton";
import "./OwnerDashboard.Styles.scss";

type Labels = Dictionary["ownerDashboard"];
export function OwnerDashboard({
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
    const statusText = (status: string) =>
        t.statuses[status as keyof typeof t.statuses] ?? status;
    const required = [
        { required: true, whitespace: true, message: t.required },
    ];

    async function mutate(url: string, method: string, body?: unknown) {
        if (pending.current) return;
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
                return;
            }
            if (!response.ok) {
                setFeedback({
                    type: "error",
                    text:
                        t.errors[result.error as keyof Labels["errors"]] ??
                        t.errors.unavailable,
                });
                return;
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
            const fresh = await fetch("/api/owner/dashboard", {
                cache: "no-store",
            });
            if (!fresh.ok) throw new Error();
            setData(await fresh.json());
        } catch {
            setFeedback({ type: "error", text: t.errors.unavailable });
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
                role: "",
                accessLevel: "employee",
                organizationId: "",
                locations: [],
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
        <main className="owner-dashboard">
            <header className="owner-dashboard__header">
                <div>
                    <h1>{t.title}</h1>
                    <p>
                        {actor.firstName} {actor.secondName} · {t.superAdmin}
                    </p>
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
                        <h2>
                            {t.organizations} ({data.organizations.length})
                        </h2>
                        <UiButton disabled={busy} onClick={() => editOrg()}>
                            {t.addOrganization}
                        </UiButton>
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
                    <Table<OrganizationRow>
                        rowKey="id"
                        dataSource={data.organizations}
                        loading={busy}
                        locale={{ emptyText: t.noOrganizations }}
                        pagination={false}
                        scroll={{ x: 650 }}
                        columns={[
                            {
                                title: t.name,
                                dataIndex: "name",
                                render: (name: string, row) => (
                                    <Link href={`/org/${row.slug}`}>
                                        {name}
                                    </Link>
                                ),
                            },
                            { title: t.slug, dataIndex: "slug" },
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
                                            onClick={() => editOrg(row)}
                                        >
                                            {t.edit}
                                        </UiButton>
                                        <UiButton
                                            disabled={busy}
                                            size="s"
                                            variant="secondary"
                                            onClick={() =>
                                                confirmDelete(
                                                    `/api/owner/organizations/${row.id}`,
                                                    row.name,
                                                    false,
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
                                        locations: [],
                                    });
                                if ("organizationId" in changed)
                                    userForm.setFieldValue("locations", []);
                            }}
                            onFinish={(values) => {
                                const { status, ...profile } = values;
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
                                    name="role"
                                    label={t.jobTitle}
                                    rules={required}
                                >
                                    <Input maxLength={100} />
                                </Form.Item>
                                <Form.Item
                                    name="accessLevel"
                                    label={t.permissions}
                                    rules={required}
                                >
                                    <Select
                                        disabled={
                                            userEditor.isOwner ||
                                            userEditor.id === actor.id
                                        }
                                        options={[
                                            {
                                                value: "employee",
                                                label: t.employee,
                                            },
                                            {
                                                value: "super_admin",
                                                label: t.superAdmin,
                                            },
                                        ]}
                                    />
                                </Form.Item>
                                <Form.Item
                                    name="organizationId"
                                    label={t.organization}
                                    rules={
                                        access === "employee" ? required : []
                                    }
                                >
                                    <Select
                                        disabled={access === "super_admin"}
                                        options={[
                                            {
                                                value: "",
                                                label: t.noOrganization,
                                            },
                                            ...data.organizations
                                                .filter(
                                                    (row) =>
                                                        row.status === "active",
                                                )
                                                .map((row) => ({
                                                    value: row.id,
                                                    label: row.name,
                                                })),
                                        ]}
                                    />
                                </Form.Item>
                                <Form.Item name="locations" label={t.locations}>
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
                            { title: t.jobTitle, dataIndex: "role" },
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
