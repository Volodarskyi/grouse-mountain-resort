"use client";

import { Alert, Input } from "antd";
import { useId, useRef, useState, type FormEvent } from "react";
import { getDictionary } from "@/i18n/getDictionary";
import { useStores } from "@/store/hooks/useStores";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import { roleInputSchema } from "../lib/roleValidation";
import "./Roles.Styles.scss";

export default function RoleModal({
    locale,
    action,
    role: record,
    onSaved,
}: ModalPropsMap["ROLE_CATALOG"]) {
    const t = getDictionary(locale).ownerDashboard;
    const { modalStore } = useStores();
    const titleId = useId();
    const descriptionId = useId();
    const [title, setTitle] = useState(record?.title ?? "");
    const [description, setDescription] = useState(record?.description ?? "");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current) return;
        const input = roleInputSchema.safeParse({
            title,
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
                    ? "/api/owner/roles"
                    : `/api/owner/roles/${record!.id}`,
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
                    t.errors[result.error as keyof typeof t.errors] ??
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
            if (modalStore.activeModal === "ROLE_CATALOG")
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
            id="role-form"
            className="role-modal"
            onSubmit={submit}
            aria-busy={busy}
        >
            {error && <Alert type="error" title={error} role="alert" />}
            {action === "delete" ? (
                <p>
                    {t.roleCatalog.deleteHint} <strong>{record?.title}</strong>
                </p>
            ) : (
                <>
                    <div className="role-modal__field">
                        <label htmlFor={titleId}>{t.roleCatalog.title}</label>
                        <Input
                            id={titleId}
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            maxLength={150}
                            required
                            disabled={busy}
                            autoFocus
                        />
                    </div>
                    <div className="role-modal__field">
                        <label htmlFor={descriptionId}>
                            {t.roleCatalog.description}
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
