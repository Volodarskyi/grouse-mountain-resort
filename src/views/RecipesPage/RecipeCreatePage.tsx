"use client";

import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { Alert, Form, Input, InputNumber, Select } from "antd";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import {
    recipeInputSchema,
    type RecipeInput,
} from "@/features/recipes/lib/recipeUtils";
import { recipeTexts as t } from "@/features/recipes/lib/recipeTexts";
import { ingredients } from "@/features/training/model/trainingData";
import {
    defaultRecipeUnit,
    recipeUnits,
} from "@/features/recipes/model/recipeUnits";
import "./RecipesPage.Styles.scss";
import { RecipePhotoUpload } from "./RecipePhotoUpload";
import type { RecipeRecord } from "@/features/recipes/model/recipeTypes";

const recipeSelectProps = {
    size: "large" as const,
    classNames: {
        suffix: "recipes-page__filter-arrow",
        popup: { root: "recipes-page__dropdown" },
    },
    suffixIcon: (
        <UiIcon
            src="/assets/icons/icon-triangle-down.svg"
            className="recipes-page__filter-triangle"
        />
    ),
};

export function RecipeCreatePage({
    baseHref,
    apiHref,
    groups,
    imagePathPrefix,
    photoUploadsAvailable,
    photoUploadMode,
    initialRecipe,
}: {
    baseHref: string;
    apiHref: string;
    groups: string[];
    imagePathPrefix: string;
    photoUploadsAvailable: boolean;
    photoUploadMode: "local" | "blob";
    initialRecipe?: RecipeRecord;
}) {
    const router = useRouter();
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const busy = saving || uploading;
    const [error, setError] = useState("");
    async function submit(values: RecipeInput) {
        if (busy) return;
        const parsed = recipeInputSchema.safeParse(values);
        if (!parsed.success) {
            setError(t.invalid);
            return;
        }
        setError("");
        setSaving(true);
        try {
            const response = await fetch(
                initialRecipe
                    ? `${apiHref}/${encodeURIComponent(initialRecipe.code)}`
                    : apiHref,
                {
                    method: initialRecipe ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(parsed.data),
                },
            );
            if (!response.ok) {
                setError(
                    response.status === 403
                        ? t.groupCreationRestricted
                        : response.status === 400
                          ? t.invalid
                          : t.saveError,
                );
                return;
            }
            const result = await response.json();
            router.push(
                `${baseHref}/${encodeURIComponent(result.recipe.code)}`,
            );
            router.refresh();
        } catch {
            setError(t.saveError);
        } finally {
            setSaving(false);
        }
    }
    return (
        <main className="recipes-page">
            <header className="recipe-page__header">
                <h1>{initialRecipe ? t.edit : t.add}</h1>
            </header>
            <Form
                className="recipe-form"
                layout="vertical"
                onFinish={submit}
                initialValues={
                    initialRecipe ?? {
                        name: "",
                        groupName: "",
                        imageUrl: "",
                        videoUrl: "",
                        ingredients: [{ quantity: 1, unit: defaultRecipeUnit }],
                        steps: [{ description: "", imageUrl: "" }],
                    }
                }
                disabled={busy}
            >
                <section className="recipe-page__panel">
                    <Form.Item
                        name="name"
                        label={t.name}
                        rules={[
                            {
                                required: true,
                                whitespace: true,
                                message: t.name,
                            },
                        ]}
                    >
                        <Input maxLength={160} size="large" />
                    </Form.Item>
                    <Form.Item
                        name="groupName"
                        label={t.group}
                        rules={[
                            {
                                required: true,
                                whitespace: true,
                                message: t.group,
                            },
                        ]}
                    >
                        <Select
                            {...recipeSelectProps}
                            showSearch
                            optionFilterProp="label"
                            options={groups.map((value) => ({
                                value,
                                label: value,
                            }))}
                            placeholder={t.groupHint}
                            notFoundContent={
                                groups.length ? undefined : t.noRecipeGroups
                            }
                        />
                    </Form.Item>
                    <Form.Item name="imageUrl" label={t.photo}>
                        <RecipePhotoUpload
                            square
                            mode={photoUploadMode}
                            apiHref={apiHref}
                            imagePathPrefix={imagePathPrefix}
                            disabled={busy || !photoUploadsAvailable}
                            onUploadingChange={setUploading}
                        />
                    </Form.Item>
                    {!photoUploadsAvailable && (
                        <Alert
                            className="recipe-form__photo-warning"
                            type="warning"
                            title={t.photoStorageUnavailable}
                            showIcon
                        />
                    )}
                    <Form.Item name="videoUrl" label={t.videoUrl}>
                        <Input
                            placeholder="https://www.youtube.com/watch?v=…"
                            maxLength={2048}
                        />
                    </Form.Item>
                </section>
                <section className="recipe-page__panel">
                    <h2>{t.ingredients}</h2>
                    <Form.List name="ingredients">
                        {(fields, { add, remove }) => (
                            <>
                                {fields.map((field) => (
                                    <div
                                        className="recipe-form__ingredient"
                                        key={field.key}
                                    >
                                        <Form.Item
                                            name={[
                                                field.name,
                                                "ingredientCode",
                                            ]}
                                            label={t.ingredient}
                                            rules={[
                                                {
                                                    required: true,
                                                    message: t.ingredient,
                                                },
                                            ]}
                                        >
                                            <Select
                                                {...recipeSelectProps}
                                                showSearch
                                                optionFilterProp="label"
                                                options={ingredients.map(
                                                    (item) => ({
                                                        value: item.code,
                                                        label: item.name,
                                                    }),
                                                )}
                                            />
                                        </Form.Item>
                                        <Form.Item
                                            name={[field.name, "quantity"]}
                                            label={t.quantity}
                                            rules={[
                                                {
                                                    required: true,
                                                    message: t.quantity,
                                                },
                                            ]}
                                        >
                                            <InputNumber
                                                min={0.001}
                                                max={1000000}
                                            />
                                        </Form.Item>
                                        <Form.Item
                                            name={[field.name, "unit"]}
                                            label={t.unit}
                                            rules={[
                                                {
                                                    required: true,
                                                    whitespace: true,
                                                    message: t.unit,
                                                },
                                            ]}
                                        >
                                            <Select
                                                {...recipeSelectProps}
                                                options={recipeUnits.map(
                                                    (unit) => ({
                                                        value: unit,
                                                        label: t.unitLabels[
                                                            unit
                                                        ],
                                                    }),
                                                )}
                                            />
                                        </Form.Item>
                                        <UiButton
                                            className="recipe-form__remove-button"
                                            size="s"
                                            variant="secondary"
                                            disabled={
                                                busy || fields.length === 1
                                            }
                                            aria-label={`${t.remove}: ${t.ingredient} ${field.name + 1}`}
                                            onClick={() => remove(field.name)}
                                        >
                                            <UiIcon
                                                src="/assets/icons/icon-delete.svg"
                                                className="recipe-form__trash-icon"
                                            />
                                        </UiButton>
                                    </div>
                                ))}
                                <UiButton
                                    variant="secondary"
                                    disabled={busy || fields.length >= 100}
                                    onClick={() =>
                                        add({
                                            quantity: 1,
                                            unit: defaultRecipeUnit,
                                        })
                                    }
                                >
                                    <UiIcon src="/assets/icons/icon-plus.svg" />{" "}
                                    {t.addIngredient}
                                </UiButton>
                            </>
                        )}
                    </Form.List>
                </section>
                <section className="recipe-page__panel">
                    <h2>{t.steps}</h2>
                    <Form.List name="steps">
                        {(fields, { add, remove }) => (
                            <>
                                {fields.map((field) => (
                                    <div
                                        className="recipe-form__step"
                                        key={field.key}
                                    >
                                        <div className="recipe-form__step-heading">
                                            <h3>
                                                {t.step} {field.name + 1}
                                            </h3>
                                            <UiButton
                                                className="recipe-form__remove-button"
                                                size="s"
                                                variant="secondary"
                                                disabled={
                                                    busy || fields.length === 1
                                                }
                                                aria-label={`${t.remove}: ${t.step} ${field.name + 1}`}
                                                onClick={() =>
                                                    remove(field.name)
                                                }
                                            >
                                                <UiIcon
                                                    src="/assets/icons/icon-delete.svg"
                                                    className="recipe-form__trash-icon"
                                                />
                                            </UiButton>
                                        </div>
                                        <Form.Item
                                            name={[field.name, "description"]}
                                            label={t.description}
                                            rules={[
                                                {
                                                    required: true,
                                                    whitespace: true,
                                                    message: t.description,
                                                },
                                            ]}
                                        >
                                            <Input.TextArea
                                                rows={3}
                                                maxLength={5000}
                                            />
                                        </Form.Item>
                                        <Form.Item
                                            name={[field.name, "imageUrl"]}
                                            label={t.stepPhoto}
                                        >
                                            <RecipePhotoUpload
                                                mode={photoUploadMode}
                                                apiHref={apiHref}
                                                imagePathPrefix={
                                                    imagePathPrefix
                                                }
                                                disabled={
                                                    busy ||
                                                    !photoUploadsAvailable
                                                }
                                                onUploadingChange={setUploading}
                                            />
                                        </Form.Item>
                                    </div>
                                ))}
                                <UiButton
                                    variant="secondary"
                                    disabled={busy || fields.length >= 100}
                                    onClick={() =>
                                        add({ description: "", imageUrl: "" })
                                    }
                                >
                                    <UiIcon src="/assets/icons/icon-plus.svg" />{" "}
                                    {t.addStep}
                                </UiButton>
                            </>
                        )}
                    </Form.List>
                </section>
                {error && (
                    <Alert type="error" title={error} showIcon role="alert" />
                )}
                <UiButton
                    className="recipe-form__save"
                    type="submit"
                    disabled={busy}
                    aria-busy={busy}
                >
                    <UiIcon
                        src="/assets/icons/icon-save.svg"
                        className="recipe-form__save-icon"
                    />
                    {saving ? t.saving : t.save}
                </UiButton>
            </Form>
        </main>
    );
}
