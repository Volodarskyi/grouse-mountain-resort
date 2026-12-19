"use client";

import { Alert, Input, Select } from "antd";
import { useId, useRef, useState, type FormEvent } from "react";
import { getDictionary } from "@/i18n/getDictionary";
import { useStores } from "@/store/hooks/useStores";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import { departmentCatalogInputSchema } from "../lib/departmentCatalogValidation";
import "./DepartmentCatalog.Styles.scss";

export default function DepartmentCatalogModal({
    locale,
    action,
    department,
    onSaved,
    rows,
}: ModalPropsMap["DEPARTMENT_CATALOG"]) {
    const t = getDictionary(locale).ownerDashboard;
    const { modalStore } = useStores();
    const idField = useId();
    const parentField = useId();
    const [id, setId] = useState(department?.id ?? "");
    const [parentId, setParentId] = useState(department?.parentId ?? "");
    const nameId = useId();
    const descriptionId = useId();
    const [name, setName] = useState(department?.name ?? "");
    const [description, setDescription] = useState(
        department?.description ?? "",
    );
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current) return;
        const input = departmentCatalogInputSchema.safeParse({
            id,
            parentId,
            name,
            description,
        });
        if (action !== "delete" && !input.success) {
            setError(t.errors.invalid);
            return;
        }
        pending.current = true;
        setBusy(true);
        setError("");
        modalStore.setModalOptions({
            confirmLoading: true,
            confirmDisabled: true,
            cancelDisabled: true,
            maskClosable: false,
            keyboard: false,
        });
        try {
            const response = await fetch(
                action === "create"
                    ? "/api/owner/departments"
                    : `/api/owner/departments/${department!.id}`,
                {
                    method:
                        action === "create"
                            ? "POST"
                            : action === "edit"
                              ? "PATCH"
                              : "DELETE",
                    ...(action !== "delete" && {
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(input.data),
                    }),
                },
            );
            const result = await response.json();
            if (response.status === 401) {
                window.location.replace(`/login?lang=${locale}`);
                return;
            }
            if (!response.ok) {
                setError(
                    (result.error === "duplicate"
                        ? t.departmentCatalog.duplicate
                        : t.errors[result.error as keyof typeof t.errors]) ??
                        t.errors.unavailable,
                );
                return;
            }
            onSaved(action === "delete" ? null : result);
            modalStore.closeModal();
        } catch {
            setError(t.errors.unavailable);
        } finally {
            pending.current = false;
            setBusy(false);
            if (modalStore.activeModal === "DEPARTMENT_CATALOG")
                modalStore.setModalOptions({
                    confirmLoading: false,
                    confirmDisabled: false,
                    cancelDisabled: false,
                    maskClosable: true,
                    keyboard: true,
                });
        }
    }

    return (
        <form
            id="department-catalog-form"
            className="department-catalog-modal"
            onSubmit={submit}
            aria-busy={busy}
        >
            {error && <Alert type="error" title={error} role="alert" />}
            {action === "delete" ? (
                <p>
                    {t.departmentCatalog.deleteHint}{" "}
                    <strong>{department?.name}</strong>
                </p>
            ) : (
                <>
                    <div className="department-catalog-modal__field">
                        <label htmlFor={parentField}>
                            {t.departmentCatalog.parentId}
                        </label>
                        <Select
                            id={parentField}
                            value={parentId || undefined}
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            placeholder={t.departmentCatalog.noParent}
                            disabled={busy}
                            onChange={(value) => setParentId(value ?? "")}
                            options={rows
                                .filter((row) => row.id !== department?.id)
                                .map((row) => ({
                                    value: row.id,
                                    label: `${row.name} (${row.id})`,
                                }))}
                        />
                    </div>
                    <div className="department-catalog-modal__field">
                        <label htmlFor={idField}>
                            {t.departmentCatalog.id}
                        </label>
                        <Input
                            id={idField}
                            value={id}
                            onChange={(event) => setId(event.target.value)}
                            maxLength={100}
                            required
                            disabled={busy || action === "edit"}
                        />
                        <small>{t.departmentCatalog.idHint}</small>
                    </div>
                    <div className="department-catalog-modal__field">
                        <label htmlFor={nameId}>{t.name}</label>
                        <Input
                            id={nameId}
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            maxLength={150}
                            required
                            disabled={busy}
                            autoFocus
                        />
                    </div>
                    <div className="department-catalog-modal__field">
                        <label htmlFor={descriptionId}>
                            {t.departmentCatalog.description}
                        </label>
                        <Input.TextArea
                            id={descriptionId}
                            value={description}
                            onChange={(event) =>
                                setDescription(event.target.value)
                            }
                            maxLength={2000}
                            rows={4}
                            disabled={busy}
                        />
                    </div>
                </>
            )}
        </form>
    );
}
