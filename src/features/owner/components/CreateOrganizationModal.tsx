"use client";

import Image from "next/image";
import { Alert, Input } from "antd";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { UiPhotoUpload } from "@/components/Ui/UiPhotoUpload/UiPhotoUpload";
import { getDictionary } from "@/i18n/getDictionary";
import { useStores } from "@/store/hooks/useStores";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import "./CreateOrganizationModal.Styles.scss";

export default function CreateOrganizationModal({
    locale,
    onCreated,
    organization,
}: ModalPropsMap["CREATE_ORGANIZATION"]) {
    const t = getDictionary(locale).ownerDashboard;
    const { modalStore } = useStores();
    const nameId = useId();
    const [name, setName] = useState(organization?.name ?? "");
    const [logo, setLogo] = useState<File | null>(null);
    const [preview, setPreview] = useState(organization?.logoUrl ?? "");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);

    useEffect(() => {
        if (!logo) return;
        const url = URL.createObjectURL(logo);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [logo]);

    function selectLogo(file: File) {
        if (
            !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
            !file.size ||
            file.size > 5 * 1024 * 1024
        ) {
            setError(t.errors.invalidLogo);
            return;
        }
        setError("");
        setLogo(file);
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current) return;
        if (!name.trim()) {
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
            const body = new FormData();
            body.set("name", name.trim());
            if (logo) body.set("logo", logo);
            const response = await fetch(
                organization
                    ? `/api/owner/organizations/${organization.id}`
                    : "/api/owner/organizations",
                {
                    method: organization ? "PATCH" : "POST",
                    body,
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
            modalStore.closeModal();
            await onCreated();
        } catch {
            setError(t.errors.unavailable);
        } finally {
            pending.current = false;
            setBusy(false);
            if (modalStore.activeModal === "CREATE_ORGANIZATION") {
                modalStore.setModalOptions({
                    confirmLoading: false,
                    confirmDisabled: false,
                    cancelDisabled: false,
                    maskClosable: true,
                    keyboard: true,
                });
            }
        }
    }

    return (
        <form
            id="create-organization-form"
            className="create-organization-modal"
            onSubmit={submit}
            aria-busy={busy}
        >
            {error && <Alert type="error" title={error} role="alert" />}
            <div className="create-organization-modal__field">
                <label htmlFor={nameId}>{t.organizationName}</label>
                <Input
                    id={nameId}
                    name="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    maxLength={150}
                    disabled={busy}
                    autoFocus
                />
            </div>
            <div className="create-organization-modal__field">
                <span>{t.organizationLogo}</span>
                <div className="create-organization-modal__logo-picker">
                    <UiPhotoUpload
                        label={preview ? t.changeLogo : t.addLogo}
                        loadingLabel={t.uploadingLogo}
                        onFileSelect={selectLogo}
                        disabled={busy}
                    />
                    {preview && (
                        <div className="create-organization-modal__preview">
                            <Image
                                src={preview}
                                alt=""
                                fill
                                sizes="240px"
                                unoptimized
                            />
                        </div>
                    )}
                </div>
                <p className="create-organization-modal__hint">
                    {t.logoRequirements}
                </p>
            </div>
        </form>
    );
}
