"use client";

import { Alert, Input } from "antd";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { getDictionary } from "@/i18n/getDictionary";
import { useStores } from "@/store/hooks/useStores";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiPhotoUpload } from "@/components/Ui/UiPhotoUpload/UiPhotoUpload";
import {
    isLocationTypeSvg,
    maxLocationTypeIconBytes,
} from "../lib/locationTypeValidation";
import { locationTypeInputSchema } from "../lib/locationTypeValidation";
import "./LocationTypes.Styles.scss";

export default function LocationTypeModal({
    locale,
    action,
    locationType,
    onSaved,
}: ModalPropsMap["LOCATION_TYPE"]) {
    const t = getDictionary(locale).ownerDashboard;
    const { modalStore } = useStores();
    const nameId = useId();
    const descriptionId = useId();
    const [name, setName] = useState(locationType?.name ?? "");
    const [description, setDescription] = useState(
        locationType?.description ?? "",
    );
    const [iconSvg, setIconSvg] = useState<string | undefined>(undefined);
    const [readingIcon, setReadingIcon] = useState(false);
    const iconRead = useRef(0);
    useEffect(
        () => () => {
            iconRead.current += 1;
        },
        [],
    );
    const previewUrl =
        iconSvg === undefined
            ? locationType?.iconUrl
            : iconSvg
              ? `data:image/svg+xml,${encodeURIComponent(iconSvg)}`
              : "";

    async function selectIcon(file: File) {
        const request = ++iconRead.current;
        setError("");
        if (
            !file.name.toLowerCase().endsWith(".svg") ||
            !file.size ||
            file.size > maxLocationTypeIconBytes
        ) {
            setError(t.locationTypeCatalog.invalidIcon);
            return;
        }
        setReadingIcon(true);
        modalStore.setModalOptions({ confirmDisabled: true });
        try {
            const svg = await file.text();
            if (request !== iconRead.current) return;
            if (
                !isLocationTypeSvg(svg) ||
                new DOMParser()
                    .parseFromString(svg, "image/svg+xml")
                    .querySelector("parsererror")
            ) {
                setError(t.locationTypeCatalog.invalidIcon);
                return;
            }
            setIconSvg(svg);
        } catch {
            if (request === iconRead.current)
                setError(t.locationTypeCatalog.invalidIcon);
        } finally {
            if (request === iconRead.current) {
                setReadingIcon(false);
                if (modalStore.activeModal === "LOCATION_TYPE")
                    modalStore.setModalOptions({ confirmDisabled: false });
            }
        }
    }
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current || readingIcon) return;
        const input = locationTypeInputSchema.safeParse({
            name,
            description,
            ...(iconSvg !== undefined && { iconSvg }),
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
                    ? "/api/owner/location-types"
                    : `/api/owner/location-types/${locationType!.id}`,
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
            if (modalStore.activeModal === "LOCATION_TYPE")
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
            id="location-type-form"
            className="location-type-modal"
            onSubmit={submit}
            aria-busy={busy}
        >
            {error && <Alert type="error" title={error} role="alert" />}
            {action === "delete" ? (
                <p>
                    {t.locationTypeCatalog.deleteHint}{" "}
                    <strong>{locationType?.name}</strong>
                </p>
            ) : (
                <>
                    <div className="location-type-modal__field">
                        <span className="location-type-modal__label">
                            {t.locationTypeCatalog.iconOptional}
                        </span>
                        {previewUrl && (
                            <UiIcon
                                src={previewUrl}
                                className="location-type-modal__preview"
                            />
                        )}
                        <UiPhotoUpload
                            label={
                                previewUrl
                                    ? t.locationTypeCatalog.changeIcon
                                    : t.locationTypeCatalog.uploadIcon
                            }
                            loadingLabel={t.uploadingLogo}
                            accept=".svg,image/svg+xml"
                            disabled={busy}
                            loading={readingIcon}
                            onFileSelect={selectIcon}
                        />
                        <span>{t.locationTypeCatalog.iconHint}</span>
                        {previewUrl && (
                            <UiButton
                                variant="secondary"
                                disabled={busy || readingIcon}
                                onClick={() => setIconSvg("")}
                            >
                                {t.locationTypeCatalog.removeIcon}
                            </UiButton>
                        )}
                    </div>
                    <div className="location-type-modal__field">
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
                    <div className="location-type-modal__field">
                        <label htmlFor={descriptionId}>
                            {t.locationTypeCatalog.description}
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
