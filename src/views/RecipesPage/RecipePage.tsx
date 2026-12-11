"use client";

import Image from "next/image";
import { Alert } from "antd";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RecipePermissions } from "@/features/recipes/lib/recipePermissions";

import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { getYoutubeEmbedUrl } from "@/features/recipes/lib/recipeUtils";
import { recipeTexts as t } from "@/features/recipes/lib/recipeTexts";
import type { RecipeRecord } from "@/features/recipes/model/recipeTypes";
import { ingredients } from "@/features/training/model/trainingData";
import { useStores } from "@/store/hooks/useStores";
import "./RecipesPage.Styles.scss";

export function RecipePage({
    recipe,
    backHref,
    permissions,
    apiHref,
    editHref,
}: {
    recipe: RecipeRecord;
    backHref: string;
    permissions: RecipePermissions;
    apiHref: string;
    editHref: string;
}) {
    const router = useRouter();
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");
    const { modalStore } = useStores();
    const videoUrl = getYoutubeEmbedUrl(recipe.videoUrl);
    async function deleteRecipe() {
        if (!permissions.canDelete || deleting) return;
        setDeleting(true);
        setError("");
        try {
            const response = await fetch(apiHref, { method: "DELETE" });
            if (!response.ok) throw new Error("Delete failed");
            router.replace(backHref);
            router.refresh();
        } catch {
            setError(t.deleteError);
        } finally {
            setDeleting(false);
        }
    }
    return (
        <>
            <main className="recipes-page recipe-page">
                <header className="recipe-page__header">
                    <div>
                        <h1>{recipe.name}</h1>
                        <p>{recipe.groupName || t.ungrouped}</p>
                    </div>
                </header>
                <div
                    className={`recipe-page__content${recipe.imageUrl ? "" : " recipe-page__content--no-photo"}`}
                >
                    <div
                        className={`recipe-page__media${recipe.imageUrl ? "" : " recipe-page__media--empty"}`}
                    >
                        {recipe.imageUrl && (
                            <Image
                                width={600}
                                height={600}
                                unoptimized
                                className="recipe-page__photo"
                                src={recipe.imageUrl}
                                alt={recipe.name}
                            />
                        )}
                        <button
                            type="button"
                            className="recipe-page__video-button"
                            disabled={!videoUrl}
                            title={!videoUrl ? t.noVideo : t.video}
                            aria-label={!videoUrl ? t.noVideo : t.video}
                            onClick={() =>
                                videoUrl &&
                                modalStore.openModal(
                                    "RECIPE_VIDEO",
                                    { videoUrl, title: recipe.name },
                                    {
                                        title: recipe.name,
                                        width: 900,
                                        cancelText: t.close,
                                        confirmText: t.close,
                                    },
                                )
                            }
                        >
                            <svg
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                aria-hidden="true"
                            >
                                <path d="M8 4.5v15l12-7.5z" />
                            </svg>
                        </button>
                    </div>
                    <section className="recipe-page__panel recipe-page__ingredient-panel">
                        <h2>{t.ingredients}</h2>
                        {recipe.ingredients.length ? (
                            <ul className="recipe-page__ingredients">
                                {recipe.ingredients.map((item, index) => {
                                    const ingredient = ingredients.find(
                                        (ingredient) =>
                                            ingredient.code ===
                                            item.ingredientCode,
                                    );
                                    return (
                                        <li
                                            key={`${item.ingredientCode}-${index}`}
                                        >
                                            <span className="recipe-page__ingredient-label">
                                                <Image
                                                    className="recipe-page__ingredient-icon"
                                                    src={
                                                        ingredient?.imgUrl ??
                                                        "/assets/ingredients/IngredientPlaceholder.svg"
                                                    }
                                                    alt=""
                                                    width={24}
                                                    height={24}
                                                />
                                                <span>
                                                    {ingredient?.name ??
                                                        `${t.unknownIngredient} (${item.ingredientCode})`}
                                                </span>
                                            </span>
                                            <strong>
                                                {item.quantity} {item.unit}
                                            </strong>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p>{t.noIngredients}</p>
                        )}
                    </section>
                    <section className="recipe-page__panel recipe-page__preparation">
                        <h2>{t.steps}</h2>
                        {recipe.steps.length ? (
                            <ol className="recipe-page__steps">
                                {recipe.steps.map((step, index) => (
                                    <li key={index}>
                                        <span
                                            className="recipe-page__number"
                                            aria-hidden="true"
                                        >
                                            {index + 1}
                                        </span>
                                        <div>
                                            <p>{step.description}</p>
                                            {step.imageUrl && (
                                                <Image
                                                    width={600}
                                                    height={400}
                                                    unoptimized
                                                    src={step.imageUrl}
                                                    alt={`${t.step} ${index + 1}`}
                                                    loading="lazy"
                                                />
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        ) : (
                            <p>{t.noSteps}</p>
                        )}
                    </section>
                </div>
                {error && (
                    <Alert type="error" title={error} role="alert" showIcon />
                )}
            </main>
            {(permissions.canEdit || permissions.canDelete) && (
                <footer className="recipe-page__actions">
                    <div className="recipe-page__actions-content">
                        {permissions.canEdit && (
                            <UiButton href={editHref} variant="secondary">
                                {t.editAction}
                            </UiButton>
                        )}
                        {permissions.canDelete && (
                            <UiButton
                                disabled={deleting}
                                onClick={() =>
                                    modalStore.openModal(
                                        "CONFIRM_ACTION",
                                        {
                                            message: `${t.deleteQuestion} ${recipe.name}?`,
                                        },
                                        {
                                            title: t.delete,
                                            cancelText: t.cancel,
                                            confirmText: t.delete,
                                            onConfirm: () => {
                                                void deleteRecipe();
                                            },
                                        },
                                    )
                                }
                            >
                                {deleting ? t.deleting : t.deleteAction}
                            </UiButton>
                        )}
                    </div>
                </footer>
            )}
        </>
    );
}
