"use client";

import { Alert, Form, Input, Select, Table, Tooltip } from "antd";
import { useRef, useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { useStores } from "@/store/hooks/useStores";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { AuthUser } from "@/features/auth/lib/session";
import type { OrganizationSummary, OwnerData } from "../model/ownerTypes";
import { organizationSummaries } from "../lib/organizationManagement";
import { SignOutButton } from "./SignOutButton";
import "./OwnerDashboard.Styles.scss";

type Labels = Dictionary["ownerDashboard"];

export function OwnerDashboard({
    initialOrganizations,
    actor,
    labels: t,
    locale,
}: {
    initialOrganizations: OrganizationSummary[];
    actor: AuthUser;
    labels: Labels;
    locale: Locale;
}) {
    const [organizations, setOrganizations] = useState(initialOrganizations);
    const [creating, setCreating] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const { modalStore } = useStores();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [form] = Form.useForm();
    const pending = useRef(false);
    const required = [
        { required: true, whitespace: true, message: t.required },
    ];
    const statusText = (status: string) =>
        t.statuses[status as keyof typeof t.statuses] ?? status;

    async function mutateOrganization(
        url: string,
        method: string,
        values?: unknown,
    ) {
        if (pending.current) return;
        pending.current = true;
        setBusy(true);
        setError("");
        try {
            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                ...(values === undefined
                    ? {}
                    : { body: JSON.stringify(values) }),
            });
            const result = await response.json();
            if (response.status === 401) {
                window.location.replace(`/login?lang=${locale}`);
                return;
            }
            if (!response.ok) {
                setError(
                    t.errors[result.error as keyof Labels["errors"]] ??
                        t.errors.unavailable,
                );
                return;
            }
            setCreating(false);
            const fresh = await fetch("/api/owner/dashboard", {
                cache: "no-store",
            });
            if (!fresh.ok) throw new Error();
            setOrganizations(
                organizationSummaries((await fresh.json()) as OwnerData),
            );
        } catch {
            setError(t.errors.unavailable);
        } finally {
            pending.current = false;
            setBusy(false);
        }
    }

    return (
        <main className="owner-dashboard owner-dashboard--overview">
            <header className="owner-dashboard__header">
                <div>
                    <h1>{t.title}</h1>
                    <p>
                        {actor.firstName} {actor.secondName} &middot;{" "}
                        {t.superAdmin}
                    </p>
                </div>
                <SignOutButton
                    label={t.signOut}
                    errorLabel={t.errors.unavailable}
                    locale={locale}
                />
            </header>
            <div className="owner-dashboard__content">
                {error && (
                    <Alert type="error" title={error} showIcon role="alert" />
                )}
                <section>
                    <div className="owner-dashboard__section-heading">
                        <h2>
                            {t.organizations} ({organizations.length})
                        </h2>
                        <UiButton
                            disabled={busy}
                            onClick={() => {
                                form.resetFields();
                                setEditingId(null);
                                setCreating(true);
                                setError("");
                            }}
                        >
                            {t.addOrganization}
                        </UiButton>
                    </div>
                    {creating && (
                        <Form
                            form={form}
                            layout="vertical"
                            requiredMark={false}
                            disabled={busy}
                            initialValues={{
                                name: "",
                                slug: "",
                                status: "active",
                            }}
                            className="owner-dashboard__editor"
                            onFinish={(values) =>
                                mutateOrganization(
                                    editingId
                                        ? `/api/owner/organizations/${editingId}`
                                        : "/api/owner/organizations",
                                    editingId ? "PATCH" : "POST",
                                    values,
                                )
                            }
                        >
                            <h3>
                                {editingId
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
                                        disabled={Boolean(editingId)}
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
                                    onClick={() => setCreating(false)}
                                >
                                    {t.cancel}
                                </UiButton>
                            </div>
                        </Form>
                    )}
                    <Table<OrganizationSummary>
                        className="owner-dashboard__organizations-table"
                        rowKey="id"
                        dataSource={organizations}
                        loading={busy}
                        pagination={false}
                        scroll={{ x: 760 }}
                        locale={{ emptyText: t.noOrganizations }}
                        columns={[
                            { title: t.name, dataIndex: "name", width: "32%" },
                            {
                                title: t.status,
                                dataIndex: "status",
                                render: statusText,
                            },
                            {
                                title: t.employeeCount,
                                dataIndex: "employeeCount",
                                align: "right",
                            },
                            {
                                title: t.departmentCount,
                                dataIndex: "departmentCount",
                                align: "right",
                            },
                            {
                                title: t.actions,
                                align: "right",
                                width: 184,
                                render: (_, organization) => (
                                    <div className="owner-dashboard__row-actions">
                                        <Tooltip title={t.manage}>
                                            <UiButton
                                                size="s"
                                                variant="secondary"
                                                className="owner-dashboard__icon-button"
                                                href={`/owner/organizations/${organization.slug}?lang=${locale}`}
                                            >
                                                <UiIcon src="/assets/icons/icon-settings.svg" />
                                                <span className="owner-dashboard__sr-only">
                                                    {t.manage}
                                                </span>
                                            </UiButton>
                                        </Tooltip>
                                        <Tooltip title={t.editOrganization}>
                                            <UiButton
                                                size="s"
                                                variant="secondary"
                                                className="owner-dashboard__icon-button"
                                                disabled={busy}
                                                aria-label={`${t.edit}: ${organization.name}`}
                                                onClick={() => {
                                                    form.resetFields();
                                                    form.setFieldsValue(
                                                        organization,
                                                    );
                                                    setEditingId(
                                                        organization.id,
                                                    );
                                                    setCreating(true);
                                                    setError("");
                                                }}
                                            >
                                                <UiIcon src="/assets/icons/icon-edit.svg" />
                                            </UiButton>
                                        </Tooltip>
                                        <Tooltip title={t.delete}>
                                            <UiButton
                                                size="s"
                                                variant="secondary"
                                                className="owner-dashboard__icon-button"
                                                disabled={busy}
                                                aria-label={`${t.delete}: ${organization.name}`}
                                                onClick={() =>
                                                    modalStore.openModal(
                                                        "CONFIRM_ACTION",
                                                        {
                                                            message:
                                                                t.confirmDelete,
                                                            details: `${organization.name}. ${t.deleteOrgHint}`,
                                                        },
                                                        {
                                                            title: t.delete,
                                                            cancelText:
                                                                t.cancel,
                                                            confirmText:
                                                                t.delete,
                                                            onConfirm: () => {
                                                                void mutateOrganization(
                                                                    `/api/owner/organizations/${organization.id}`,
                                                                    "DELETE",
                                                                );
                                                            },
                                                        },
                                                    )
                                                }
                                            >
                                                <UiIcon src="/assets/icons/icon-delete.svg" />
                                            </UiButton>
                                        </Tooltip>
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
