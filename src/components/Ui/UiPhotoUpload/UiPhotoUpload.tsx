"use client";

import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { useId, useRef } from "react";
import { formatButtonLabel } from "@/components/Ui/UiButton/formatButtonLabel";

import "./UiPhotoUpload.Styles.scss";

export type UiPhotoUploadProps = {
    id?: string;
    label: string;
    loadingLabel: string;
    onFileSelect: (file: File) => void;
    accept?: string;
    disabled?: boolean;
    loading?: boolean;
    className?: string;
};

/** File picker only; validation and storage belong to the consuming feature. */
export function UiPhotoUpload({
    id,
    label,
    loadingLabel,
    onFileSelect,
    accept = "image/jpeg,image/png,image/webp",
    disabled = false,
    loading = false,
    className = "",
}: UiPhotoUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const generatedId = useId();
    const blocked = disabled || loading;

    return (
        <div
            className={["ui-photo-upload", className].filter(Boolean).join(" ")}
            aria-busy={loading}
        >
            <input
                ref={inputRef}
                id={id ?? generatedId}
                type="file"
                accept={accept}
                disabled={blocked}
                aria-label={label}
                hidden
                onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (file && !blocked) onFileSelect(file);
                }}
            />
            <button
                className="ui-photo-upload__placeholder"
                type="button"
                disabled={blocked}
                aria-controls={id ?? generatedId}
                onClick={() => inputRef.current?.click()}
            >
                <UiIcon
                    src="/assets/icons/icon-add-image.svg"
                    className="ui-photo-upload__icon"
                />
                <span role="status">
                    {formatButtonLabel(loading ? loadingLabel : label)}
                </span>
            </button>
        </div>
    );
}
