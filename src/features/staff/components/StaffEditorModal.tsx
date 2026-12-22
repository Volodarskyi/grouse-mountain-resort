"use client";
import { Alert, Form, Input, Select } from "antd";
import { useRef, useState } from "react";
import { useStores } from "@/store/hooks/useStores";
import { getDictionary } from "@/i18n/getDictionary";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import {
    canGrant,
    departmentWithin,
    managesDepartment,
} from "../lib/staffAccess";
import { staffCommandSchema } from "../lib/staffValidation";
import type { StaffRole } from "../model/staffTypes";
import "./Staff.Styles.scss";

export default function StaffEditorModal({
    locale,
    data,
    kind,
    recordId = "",
    parentId = "",
    onSaved,
}: ModalPropsMap["STAFF_EDITOR"]) {
    const t = getDictionary(locale).staff;
    const { modalStore } = useStores();
    const [form] = Form.useForm();
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);
    const isDepartment = kind === "department";
    const deleting = kind === "deleteDepartment" || kind === "deleteEmployee";
    const record =
        isDepartment || kind === "deleteDepartment"
            ? data.departments.find((d) => d.id === recordId)
            : data.employees.find((u) => u.id === recordId);
    const parent =
        Form.useWatch("parentId", form) ??
        (isDepartment
            ? (data.departments.find((d) => d.id === recordId)?.parentId ??
              parentId)
            : "");
    const selectedCatalogId =
        Form.useWatch("catalogId", form) ??
        (record && "catalogId" in record ? record.catalogId : "");
    const selectedCatalog = data.catalog.find(
        (entry) => entry.id === selectedCatalogId,
    );
    const departmentId =
        Form.useWatch("departmentId", form) ??
        (kind === "employee"
            ? (data.employees.find((u) => u.id === recordId)?.departmentId ??
              parentId)
            : "");
    const role: StaffRole =
        Form.useWatch("staffAdminRole", form) ??
        (kind === "employee"
            ? (data.employees.find((u) => u.id === recordId)?.staffAdminRole ??
              "")
            : "");
    const required = [{ required: true, message: t.errors.invalid }];
    const choices = (rows: { id: string; name: string }[]) =>
        rows.map((r) => ({ value: r.id, label: r.name }));
    const none = { value: "", label: t.none };
    const parentDepartment = data.departments.find((d) => d.id === parent);
    const employeeDepartment = data.departments.find(
        (d) => d.id === departmentId,
    );
    const initialGroup =
        data.actor.role === "group_admin" ? data.actor.scopeId : "";
    const scopes =
        role === "organization_admin"
            ? [data.organization]
            : role === "department_admin"
              ? data.departments.filter((d) =>
                    canGrant(data.actor, data.departments, role, d.id),
                )
              : data.groups.filter((g) =>
                    canGrant(data.actor, data.departments, role, g.id),
                );
    const currentEmployee = data.employees.find((u) => u.id === recordId);

    async function submit(values: Record<string, unknown>) {
        if (pending.current) return;
        const input = staffCommandSchema.safeParse(
            deleting
                ? { kind, id: recordId }
                : {
                      ...values,
                      kind,
                      id: recordId,
                      ...(isDepartment
                          ? {
                                parentId:
                                    !recordId && parentId
                                        ? parentId
                                        : values.parentId,
                                groupId:
                                    parentDepartment?.groupId ||
                                    values.groupId ||
                                    "",
                            }
                          : {}),
                  },
        );
        if (!input.success) {
            setError(t.errors.invalid);
            return;
        }
        pending.current = true;
        setBusy(true);
        setError("");
        modalStore.setModalOptions({
            confirmLoading: true,
            cancelDisabled: true,
            maskClosable: false,
            keyboard: false,
        });
        try {
            const response = await fetch(
                `/api/org/${data.organization.slug}/staff`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(input.data),
                },
            );
            const result = await response.json();
            if (!response.ok) {
                setError(
                    t.errors[result.error as keyof typeof t.errors] ??
                        t.errors.unavailable,
                );
                return;
            }
            onSaved(result.data);
            modalStore.closeModal();
        } catch {
            setError(t.errors.unavailable);
        } finally {
            pending.current = false;
            setBusy(false);
            if (modalStore.activeModal === "STAFF_EDITOR")
                modalStore.setModalOptions({
                    confirmLoading: false,
                    cancelDisabled: false,
                    maskClosable: true,
                    keyboard: true,
                });
        }
    }
    return (
        <Form
            id="staff-editor-form"
            form={form}
            layout="vertical"
            disabled={busy}
            aria-busy={busy}
            requiredMark={false}
            onFinish={submit}
            initialValues={
                isDepartment
                    ? {
                          catalogId: "",
                          parentId,
                          groupId:
                              data.departments.find((d) => d.id === parentId)
                                  ?.groupId || initialGroup,
                          ...record,
                      }
                    : {
                          firstName: "",
                          secondName: "",
                          email: "",
                          jobTitleId: "",
                          departmentId: parentId,
                          managerId: "",
                          groupIds: employeeDepartment?.groupId
                              ? [employeeDepartment.groupId]
                              : initialGroup
                                ? [initialGroup]
                                : [],
                          locationIds: [],
                          staffAdminRole: "",
                          staffAdminScopeId: "",
                          ...currentEmployee,
                      }
            }
            onValuesChange={(changed) => {
                if ("catalogId" in changed && !(!recordId && parentId)) {
                    const entry = data.catalog.find(
                        (item) => item.id === changed.catalogId,
                    );
                    const catalogParent = entry?.parentId
                        ? data.departments.find(
                              (department) =>
                                  department.catalogId === entry.parentId,
                          )
                        : undefined;
                    form.setFieldsValue({
                        parentId: catalogParent?.id ?? "",
                        groupId: catalogParent?.groupId || initialGroup,
                    });
                }
                if ("parentId" in changed) {
                    const d = data.departments.find(
                        (r) => r.id === changed.parentId,
                    );
                    form.setFieldsValue({
                        groupId: d?.groupId || initialGroup,
                    });
                }
                if ("departmentId" in changed) {
                    const d = data.departments.find(
                        (r) => r.id === changed.departmentId,
                    );
                    const groups: string[] =
                        form.getFieldValue("groupIds") ?? [];
                    form.setFieldsValue({
                        managerId: "",
                        groupIds: d?.groupId
                            ? [...new Set([...groups, d.groupId])]
                            : groups,
                    });
                }
                if ("staffAdminRole" in changed)
                    form.setFieldsValue({
                        staffAdminScopeId:
                            changed.staffAdminRole === "organization_admin"
                                ? data.organization.id
                                : "",
                    });
            }}
        >
            {error && <Alert role="alert" type="error" title={error} />}
            {deleting ? (
                <p>
                    {t.deleteHint}{" "}
                    <strong>
                        {record &&
                            ("name" in record
                                ? record.name
                                : `${record.firstName} ${record.secondName}`)}
                    </strong>
                </p>
            ) : isDepartment ? (
                <>
                    <p>{t.catalogHint}</p>
                    <Form.Item
                        name="catalogId"
                        label={t.catalog}
                        rules={required}
                    >
                        <Select
                            showSearch
                            optionFilterProp="label"
                            options={data.catalog.map((entry) => {
                                const path: string[] = [entry.name];
                                const seen = new Set([entry.id]);
                                let id = entry.parentId;
                                while (id && !seen.has(id)) {
                                    seen.add(id);
                                    const p = data.catalog.find(
                                        (r) => r.id === id,
                                    );
                                    if (!p) break;
                                    path.unshift(p.name);
                                    id = p.parentId;
                                }
                                return {
                                    value: entry.id,
                                    label: path.join(" / "),
                                    disabled:
                                        !!entry.parentId &&
                                        (!data.departments.some(
                                            (department) =>
                                                department.catalogId ===
                                                entry.parentId,
                                        ) ||
                                            (!recordId &&
                                                !!parentId &&
                                                data.departments.find(
                                                    (department) =>
                                                        department.id ===
                                                        parentId,
                                                )?.catalogId !==
                                                    entry.parentId)),
                                };
                            })}
                        />
                    </Form.Item>
                    <Form.Item name="parentId" label={t.parent}>
                        <Select
                            disabled={
                                (!recordId && !!parentId) ||
                                !!selectedCatalog?.parentId
                            }
                            options={[
                                ...(data.actor.superAdmin ||
                                data.actor.role === "organization_admin" ||
                                data.actor.role === "group_admin"
                                    ? [{ value: "", label: t.root }]
                                    : []),
                                ...data.departments
                                    .filter(
                                        (d) =>
                                            (managesDepartment(
                                                data.actor,
                                                data.departments,
                                                d.id,
                                            ) ||
                                                d.id === parent) &&
                                            (!recordId ||
                                                !departmentWithin(
                                                    data.departments,
                                                    d.id,
                                                    recordId,
                                                )),
                                    )
                                    .map((d) => ({
                                        value: d.id,
                                        label: d.name,
                                        disabled: !managesDepartment(
                                            data.actor,
                                            data.departments,
                                            d.id,
                                        ),
                                    })),
                            ]}
                        />
                    </Form.Item>
                    <Form.Item name="groupId" label={t.group}>
                        <Select
                            disabled={
                                !!parent ||
                                (!data.actor.superAdmin &&
                                    data.actor.role === "group_admin")
                            }
                            options={[none, ...choices(data.groups)]}
                        />
                    </Form.Item>
                </>
            ) : (
                <>
                    <Form.Item
                        name="firstName"
                        label={t.firstName}
                        rules={required}
                    >
                        <Input maxLength={100} />
                    </Form.Item>
                    <Form.Item
                        name="secondName"
                        label={t.lastName}
                        rules={required}
                    >
                        <Input maxLength={100} />
                    </Form.Item>
                    <Form.Item
                        name="email"
                        label={t.email}
                        rules={[
                            ...required,
                            { type: "email", message: t.errors.invalid },
                        ]}
                    >
                        <Input type="email" maxLength={254} />
                    </Form.Item>
                    <Form.Item
                        name="jobTitleId"
                        label={t.jobTitle}
                        rules={required}
                    >
                        <Select
                            showSearch
                            optionFilterProp="label"
                            options={choices(data.jobTitles)}
                        />
                    </Form.Item>
                    <Form.Item
                        name="departmentId"
                        label={t.parent}
                        rules={required}
                    >
                        <Select
                            options={choices(
                                data.departments.filter(
                                    (d) =>
                                        data.actor.role === "group_admin" ||
                                        managesDepartment(
                                            data.actor,
                                            data.departments,
                                            d.id,
                                        ),
                                ),
                            )}
                        />
                    </Form.Item>
                    <Form.Item name="managerId" label={t.manager}>
                        <Select
                            options={[
                                none,
                                ...data.employees
                                    .filter(
                                        (u) =>
                                            u.id !== recordId &&
                                            u.departmentId === departmentId &&
                                            u.status !== "fired",
                                    )
                                    .map((u) => ({
                                        value: u.id,
                                        label: `${u.firstName} ${u.secondName}`,
                                    })),
                            ]}
                        />
                    </Form.Item>
                    <Form.Item name="groupIds" label={t.groups}>
                        <Select
                            mode="multiple"
                            options={data.groups
                                .filter(
                                    (g) =>
                                        data.actor.role !== "group_admin" ||
                                        data.actor.superAdmin ||
                                        g.id === data.actor.scopeId ||
                                        currentEmployee?.groupIds.includes(
                                            g.id,
                                        ),
                                )
                                .map((g) => ({
                                    value: g.id,
                                    label: g.name,
                                    disabled:
                                        !data.actor.superAdmin &&
                                        data.actor.role === "group_admin" &&
                                        g.id !== data.actor.scopeId,
                                }))}
                        />
                    </Form.Item>
                    <Form.Item name="locationIds" label={t.locations}>
                        <Select
                            mode="multiple"
                            options={choices(data.locations)}
                        />
                    </Form.Item>
                    <Form.Item name="staffAdminRole" label={t.role}>
                        <Select
                            disabled={recordId === data.actor.id}
                            options={(
                                [
                                    "",
                                    "organization_admin",
                                    "department_admin",
                                    "group_admin",
                                ] as const
                            )
                                .filter(
                                    (r) =>
                                        !r ||
                                        data.actor.superAdmin ||
                                        data.actor.role ===
                                            "organization_admin" ||
                                        r === data.actor.role,
                                )
                                .map((r) => ({
                                    value: r,
                                    label: t.roles[r || "employee"],
                                }))}
                        />
                    </Form.Item>
                    <Form.Item
                        name="staffAdminScopeId"
                        label={t.scope}
                        rules={role ? required : []}
                    >
                        <Select
                            disabled={!role || recordId === data.actor.id}
                            options={role ? choices(scopes) : [none]}
                        />
                    </Form.Item>
                </>
            )}
        </Form>
    );
}
