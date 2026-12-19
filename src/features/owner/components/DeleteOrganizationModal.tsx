"use client";

import { Alert, Input } from "antd";
import { useId, useRef, useState, type FormEvent } from "react";
import { getDictionary } from "@/i18n/getDictionary";
import { useStores } from "@/store/hooks/useStores";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import "./DeleteOrganizationModal.Styles.scss";

export default function DeleteOrganizationModal({
    locale,
    organization,
    onChanged,
}: ModalPropsMap["DELETE_ORGANIZATION"]) {
    const t = getDictionary(locale).ownerDashboard;
    const { modalStore } = useStores();
    const keyId = useId();
    const [choice, setChoice] = useState<"inactive" | "deleted">("inactive");
    const [key, setKey] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);

    function selectChoice(value: "inactive" | "deleted") {
        setChoice(value);
        setKey("");
        setError("");
        modalStore.setModalOptions({
            confirmText:
                value === "inactive" ? t.makeInactive : t.deletePermanently,
        });
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current) return;
        if (choice === "deleted" && !key) {
            setError(t.required);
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
                `/api/owner/organizations/${organization.id}`,
                choice === "inactive"
                    ? {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ status: "inactive" }),
                      }
                    : {
                          method: "DELETE",
                          headers: { "x-email-test-key": key },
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
            setKey("");
            modalStore.closeModal();
            await onChanged(choice);
        } catch {
            setError(t.errors.unavailable);
        } finally {
            pending.current = false;
            setBusy(false);
            if (modalStore.activeModal === "DELETE_ORGANIZATION")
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
            id="delete-organization-form"
            className="delete-organization-modal"
            onSubmit={submit}
            aria-busy={busy}
        >
            <p className="delete-organization-modal__name">
                {organization.name}
            </p>
            {error && <Alert type="error" title={error} role="alert" />}
            <fieldset disabled={busy}>
                <legend>{t.organizationDeleteChoice}</legend>
                <label className="delete-organization-modal__choice">
                    <input
                        type="radio"
                        name="organization-action"
                        value="inactive"
                        checked={choice === "inactive"}
                        onChange={() => selectChoice("inactive")}
                    />
                    <span>
                        <strong>{t.makeInactive}</strong>
                        <span>{t.inactiveOrganizationHint}</span>
                    </span>
                </label>
                <label className="delete-organization-modal__choice">
                    <input
                        type="radio"
                        name="organization-action"
                        value="deleted"
                        checked={choice === "deleted"}
                        onChange={() => selectChoice("deleted")}
                    />
                    <span>
                        <strong>{t.deletePermanently}</strong>
                        <span>{t.permanentOrganizationHint}</span>
                    </span>
                </label>
            </fieldset>
            {choice === "deleted" && (
                <div className="delete-organization-modal__key">
                    <p>{t.deleteOrgHint}</p>
                    <label htmlFor={keyId}>{t.deletionKey}</label>
                    <Input
                        id={keyId}
                        type="password"
                        name="deletion-key"
                        value={key}
                        onChange={(event) => setKey(event.target.value)}
                        required
                        maxLength={256}
                        autoComplete="off"
                        disabled={busy}
                    />
                </div>
            )}
        </form>
    );
}
