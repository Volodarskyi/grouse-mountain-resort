"use client";

import { Alert, Input } from "antd";
import { useId, useRef, useState, type FormEvent } from "react";
import { getDictionary } from "@/i18n/getDictionary";
import { useStores } from "@/store/hooks/useStores";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import { jobTitleInputSchema } from "../lib/jobTitleValidation";
import "./JobTitles.Styles.scss";

export default function JobTitleModal({
    locale,
    action,
    jobTitle: record,
    onSaved,
}: ModalPropsMap["JOB_TITLE"]) {
    const t = getDictionary(locale).ownerDashboard;
    const { modalStore } = useStores();
    const jobTitleId = useId();
    const descriptionId = useId();
    const [jobTitle, setJobTitle] = useState(record?.jobTitle ?? "");
    const [description, setDescription] = useState(record?.description ?? "");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current) return;
        const input = jobTitleInputSchema.safeParse({
            jobTitle,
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
                    ? "/api/owner/job-titles"
                    : `/api/owner/job-titles/${record!.id}`,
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
            if (modalStore.activeModal === "JOB_TITLE")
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
            id="job-title-form"
            className="job-title-modal"
            onSubmit={submit}
            aria-busy={busy}
        >
            {error && <Alert type="error" title={error} role="alert" />}
            {action === "delete" ? (
                <p>
                    {t.jobTitleCatalog.deleteHint}{" "}
                    <strong>{record?.jobTitle}</strong>
                </p>
            ) : (
                <>
                    <div className="job-title-modal__field">
                        <label htmlFor={jobTitleId}>
                            {t.jobTitleCatalog.jobTitle}
                        </label>
                        <Input
                            id={jobTitleId}
                            value={jobTitle}
                            onChange={(event) =>
                                setJobTitle(event.target.value)
                            }
                            maxLength={150}
                            required
                            disabled={busy}
                            autoFocus
                        />
                    </div>
                    <div className="job-title-modal__field">
                        <label htmlFor={descriptionId}>
                            {t.jobTitleCatalog.description}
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
