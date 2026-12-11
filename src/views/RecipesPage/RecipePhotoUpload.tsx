"use client";

import Image from "next/image";

import { Alert } from "antd";
import { upload as uploadBlob } from "@vercel/blob/client";
import { useRef, useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiPhotoUpload } from "@/components/Ui/UiPhotoUpload/UiPhotoUpload";
import { recipeTexts as t } from "@/features/recipes/lib/recipeTexts";
import {
    getRecipeImageExtension,
    maxRecipeImageBytes,
} from "@/features/recipes/lib/recipeImagePolicy";

type RecipePhotoUploadProps = {
    square?: boolean;
    mode: "local" | "blob";
    id?: string;
    value?: string;
    onChange?: (value: string) => void;
    apiHref: string;
    imagePathPrefix: string;
    disabled: boolean;
    onUploadingChange: (uploading: boolean) => void;
};

export function RecipePhotoUpload({
    square = false,
    mode,
    id,
    value,
    onChange,
    apiHref,
    imagePathPrefix,
    disabled,
    onUploadingChange,
}: RecipePhotoUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState("");
    async function upload(file: File) {
        if (uploading || disabled) return;
        setError("");
        const extension = getRecipeImageExtension(file.type);
        if (!extension || !file.size || file.size > maxRecipeImageBytes) {
            setError(t.photoRequirements);
            return;
        }
        setUploading(true);
        onUploadingChange(true);
        try {
            if (mode === "local") {
                const data = new FormData();
                data.append("file", file);
                const response = await fetch(`${apiHref}/images`, {
                    method: "POST",
                    body: data,
                });
                if (!response.ok) throw new Error("Local image upload failed");
                const result = await response.json();
                if (
                    typeof result.imageUrl !== "string" ||
                    !result.imageUrl.startsWith("/assets/photo/recipes/")
                )
                    throw new Error("Invalid image URL");
                onChange?.(result.imageUrl);
                return;
            }
            const result = await uploadBlob(
                `${imagePathPrefix}${crypto.randomUUID()}.${extension}`,
                file,
                {
                    access: "public",
                    handleUploadUrl: `${apiHref}/images`,
                    contentType: file.type,
                },
            );
            onChange?.(result.url);
        } catch {
            setError(t.photoUploadError);
        } finally {
            setUploading(false);
            onUploadingChange(false);
        }
    }
    return (
        <div className="recipe-photo-upload" aria-busy={uploading}>
            {value && (
                <Image
                    width={320}
                    height={square ? 320 : 220}
                    unoptimized
                    className={`recipe-photo-upload__preview${square ? " recipe-photo-upload__preview--square" : ""}`}
                    src={value}
                    alt={t.photoPreview}
                />
            )}
            {!value && (
                <UiPhotoUpload
                    id={id}
                    label={t.uploadPhoto}
                    loadingLabel={t.uploadingPhoto}
                    disabled={disabled}
                    loading={uploading}
                    onFileSelect={upload}
                />
            )}
            {value && (
                <input
                    ref={inputRef}
                    id={id}
                    className="recipe-photo-upload__input"
                    type="file"
                    hidden
                    style={{ display: "none" }}
                    accept="image/jpeg,image/png,image/webp"
                    disabled={disabled || uploading}
                    aria-label={t.uploadPhoto}
                    onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        event.currentTarget.value = "";
                        if (file) void upload(file);
                    }}
                />
            )}
            {value && (
                <div className="recipe-photo-upload__actions">
                    <UiButton
                        variant="secondary"
                        disabled={disabled || uploading}
                        onClick={() => inputRef.current?.click()}
                    >
                        {uploading ? t.uploadingPhoto : t.replacePhoto}
                    </UiButton>
                    {value && (
                        <UiButton
                            variant="secondary"
                            size="s"
                            disabled={disabled || uploading}
                            onClick={() => {
                                onChange?.("");
                                setError("");
                            }}
                        >
                            {t.removePhoto}
                        </UiButton>
                    )}
                </div>
            )}
            <p className="recipe-photo-upload__hint">{t.photoRequirements}</p>
            {error && (
                <Alert type="error" title={error} role="alert" showIcon />
            )}
        </div>
    );
}
