"use client";

import { Form, Input, Select, Table, Tag } from "antd";
import { useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import type { Dictionary } from "@/i18n/getDictionary";
import type { OwnerData, StructureOption, UserRow } from "../model/ownerTypes";
import { employeeTree, type EmployeeNode } from "../lib/employeeTree";

export function OrganizationStructure({
    data,
    labels: t,
    busy,
    mutate,
    addEmployee,
    editEmployee,
}: {
    data: OwnerData;
    labels: Dictionary["ownerDashboard"];
    busy: boolean;
    mutate: (url: string, method: string, body?: unknown) => Promise<boolean>;
    addEmployee: (department: StructureOption, manager?: UserRow) => void;
    editEmployee: (user: UserRow) => void;
}) {
    const organization = data.organizations[0];
    const organizationId = organization.id;
    const [kind, setKind] = useState<
        "department" | "group" | "location" | null
    >(null);
    const [form] = Form.useForm();
    const departments = data.departments.filter(
        (item) => item.organizationId === organizationId,
    );
    const required = [
        { required: true, whitespace: true, message: t.required },
    ];
    function open(value: NonNullable<typeof kind>) {
        setKind(value);
        form.resetFields();
        form.setFieldsValue({
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            type: "restaurant",
        });
    }
    return (
        <section className="owner-structure">
            <h2>{t.structure}</h2>
            {organization && (
                <>
                    <div className="owner-dashboard__actions">
                        <UiButton
                            disabled={busy}
                            onClick={() => open("department")}
                        >
                            {t.addDepartment}
                        </UiButton>
                        <UiButton disabled={busy} onClick={() => open("group")}>
                            {t.addGroup}
                        </UiButton>
                        <UiButton
                            disabled={busy}
                            onClick={() => open("location")}
                        >
                            {t.addLocation}
                        </UiButton>
                    </div>
                    {kind && (
                        <Form
                            key={`${organizationId}-${kind}`}
                            form={form}
                            layout="vertical"
                            requiredMark={false}
                            disabled={busy}
                            className="owner-dashboard__editor"
                            onFinish={async (values) => {
                                const body =
                                    kind === "location"
                                        ? { kind, ...values }
                                        : { kind, name: values.name };
                                if (
                                    await mutate(
                                        `/api/org/${organization.slug}/structure`,
                                        "POST",
                                        body,
                                    )
                                )
                                    setKind(null);
                            }}
                        >
                            <h3>
                                {kind === "department"
                                    ? t.addDepartment
                                    : kind === "group"
                                      ? t.addGroup
                                      : t.addLocation}
                            </h3>
                            <div className="owner-dashboard__fields">
                                <Form.Item
                                    name="name"
                                    label={t.name}
                                    rules={required}
                                >
                                    <Input maxLength={150} />
                                </Form.Item>
                                {kind === "location" && (
                                    <>
                                        <Form.Item
                                            name="slug"
                                            label={t.slug}
                                            rules={[
                                                ...required,
                                                {
                                                    pattern:
                                                        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
                                                    message: t.slugHint,
                                                },
                                            ]}
                                        >
                                            <Input maxLength={100} />
                                        </Form.Item>
                                        <Form.Item
                                            name="address"
                                            label={t.address}
                                            rules={required}
                                        >
                                            <Input maxLength={500} />
                                        </Form.Item>
                                        <Form.Item
                                            name="timezone"
                                            label={t.timezone}
                                            rules={required}
                                        >
                                            <Input />
                                        </Form.Item>
                                        <Form.Item
                                            name="imageUrl"
                                            label={t.imageUrl}
                                            rules={required}
                                        >
                                            <Input maxLength={2048} />
                                        </Form.Item>
                                        <Form.Item
                                            name="type"
                                            label={t.locationType}
                                            rules={required}
                                        >
                                            <Select
                                                options={Object.entries(
                                                    t.locationTypes,
                                                ).map(([value, label]) => ({
                                                    value,
                                                    label,
                                                }))}
                                            />
                                        </Form.Item>
                                    </>
                                )}
                            </div>
                            <div className="owner-dashboard__actions">
                                <UiButton type="submit" disabled={busy}>
                                    {t.save}
                                </UiButton>
                                <UiButton
                                    variant="secondary"
                                    disabled={busy}
                                    onClick={() => setKind(null)}
                                >
                                    {t.cancel}
                                </UiButton>
                            </div>
                        </Form>
                    )}
                    <div className="owner-structure__tags">
                        <div>
                            <strong>{t.groups}: </strong>
                            {data.groups
                                .filter(
                                    (group) =>
                                        group.organizationId === organizationId,
                                )
                                .map((group) => (
                                    <Tag key={group.id}>{group.name}</Tag>
                                ))}
                        </div>
                        <div>
                            <strong>{t.locations}: </strong>
                            {data.locations
                                .filter(
                                    (location) =>
                                        location.organizationId ===
                                        organizationId,
                                )
                                .map((location) => (
                                    <Tag key={location.id}>{location.name}</Tag>
                                ))}
                        </div>
                    </div>
                    {!departments.length && <p>{t.noDepartments}</p>}
                    {departments.map((department) => (
                        <div
                            className="owner-structure__department"
                            key={department.id}
                        >
                            <div className="owner-dashboard__section-heading">
                                <h3>{department.name}</h3>
                                <UiButton
                                    size="s"
                                    disabled={busy}
                                    onClick={() => addEmployee(department)}
                                >
                                    {t.addEmployee}
                                </UiButton>
                            </div>
                            <Table<EmployeeNode>
                                key={data.users
                                    .map(
                                        (user) =>
                                            `${user.id}:${user.managerId}`,
                                    )
                                    .join(";")}
                                rowKey="id"
                                pagination={false}
                                dataSource={employeeTree(
                                    data.users,
                                    department.id,
                                )}
                                expandable={{ defaultExpandAllRows: true }}
                                scroll={{ x: 700 }}
                                locale={{ emptyText: t.noUsers }}
                                columns={[
                                    {
                                        title: t.name,
                                        render: (_, user) =>
                                            `${user.firstName} ${user.secondName}`,
                                    },
                                    {
                                        title: t.jobTitle,
                                        dataIndex: "jobTitle",
                                    },
                                    {
                                        title: t.groups,
                                        render: (_, user) =>
                                            user.groupIds.map((id: string) => (
                                                <Tag key={id}>
                                                    {data.groups.find(
                                                        (group) =>
                                                            group.id === id,
                                                    )?.name ?? id}
                                                </Tag>
                                            )),
                                    },
                                    {
                                        title: t.locations,
                                        render: (_, user) =>
                                            user.locationIds.map(
                                                (id: string) => (
                                                    <Tag key={id}>
                                                        {data.locations.find(
                                                            (location) =>
                                                                location.id ===
                                                                id,
                                                        )?.name ?? id}
                                                    </Tag>
                                                ),
                                            ),
                                    },
                                    {
                                        title: t.actions,
                                        render: (_, user) => (
                                            <div className="owner-dashboard__actions">
                                                <UiButton
                                                    size="s"
                                                    disabled={
                                                        busy ||
                                                        user.status === "fired"
                                                    }
                                                    onClick={() =>
                                                        addEmployee(
                                                            department,
                                                            user,
                                                        )
                                                    }
                                                >
                                                    {t.addSubordinate}
                                                </UiButton>
                                                <UiButton
                                                    size="s"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        editEmployee(user)
                                                    }
                                                >
                                                    {t.edit}
                                                </UiButton>
                                            </div>
                                        ),
                                    },
                                ]}
                            />
                        </div>
                    ))}
                </>
            )}
        </section>
    );
}
