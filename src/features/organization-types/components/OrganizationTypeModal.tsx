"use client";

import { Alert, Input } from "antd";
import { useId, useRef, useState, type FormEvent } from "react";
import { getDictionary } from "@/i18n/getDictionary";
import { useStores } from "@/store/hooks/useStores";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import { organizationTypeInputSchema } from "../lib/organizationTypeValidation";
import "./OrganizationTypes.Styles.scss";

export default function OrganizationTypeModal({
    locale,
    action,
    organizationType,
    onSaved,
}: ModalPropsMap["ORGANIZATION_TYPE"]) {
    const t = getDictionary(locale).ownerDashboard;
    const { modalStore } = useStores();
    const nameId = useId();
    const descriptionId = useId();
    const [name, setName] = useState(organizationType?.name ?? "");
    const [description, setDescription] = useState(
        organizationType?.description ?? "",
    );
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current) return;
        const input = organizationTypeInputSchema.safeParse({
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
                    ? "/api/owner/organization-types"
                    : `/api/owner/organization-types/${organizationType!.id}`,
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
            if (modalStore.activeModal === "ORGANIZATION_TYPE")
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
            id="organization-type-form"
            className="organization-type-modal"
            onSubmit={submit}
            aria-busy={busy}
        >
            {error && <Alert type="error" title={error} role="alert" />}
            {action === "delete" ? (
                <p>
                    {t.organizationTypeCatalog.deleteHint}{" "}
                    <strong>{organizationType?.name}</strong>
                </p>
            ) : (
                <>
                    <div className="organization-type-modal__field">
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
                    <div className="organization-type-modal__field">
                        <label htmlFor={descriptionId}>
                            {t.organizationTypeCatalog.description}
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
