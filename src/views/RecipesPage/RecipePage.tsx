"use client";

import Image from "next/image";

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
}: {
    recipe: RecipeRecord;
    backHref: string;
}) {
    const { modalStore } = useStores();
    const videoUrl = getYoutubeEmbedUrl(recipe.videoUrl);
    return (
        <main className="recipes-page recipe-page">
            <header className="recipe-page__header">
                <UiButton href={backHref} variant="secondary">
                    ← {t.back}
                </UiButton>
                <div>
                    <h1>{recipe.name}</h1>
                    <p>{recipe.groupName || t.ungrouped}</p>
                </div>
            </header>
            {recipe.imageUrl && (
                <Image
                    width={920}
                    height={520}
                    unoptimized
                    className="recipe-page__photo"
                    src={recipe.imageUrl}
                    alt={recipe.name}
                />
            )}
            <UiButton
                disabled={!videoUrl}
                title={!videoUrl ? t.noVideo : t.video}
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
                ▷ {videoUrl ? t.video : t.noVideo}
            </UiButton>
            <div className="recipe-page__content">
                <section className="recipe-page__panel">
                    <h2>{t.ingredients}</h2>
                    {recipe.ingredients.length ? (
                        <ul className="recipe-page__ingredients">
                            {recipe.ingredients.map((item, index) => (
                                <li key={`${item.ingredientCode}-${index}`}>
                                    <span>
                                        {ingredients.find(
                                            (ingredient) =>
                                                ingredient.code ===
                                                item.ingredientCode,
                                        )?.name ??
                                            `${t.unknownIngredient} (${item.ingredientCode})`}
                                    </span>
                                    <strong>
                                        {item.quantity} {item.unit}
                                    </strong>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p>{t.noIngredients}</p>
                    )}
                </section>
                <section className="recipe-page__panel">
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
        </main>
    );
}
