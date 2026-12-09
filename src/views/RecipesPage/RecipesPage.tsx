"use client";

import { Input, Radio } from "antd";
import Link from "next/link";
import { useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { filterRecipes } from "@/features/recipes/lib/recipeUtils";
import { recipeTexts as t } from "@/features/recipes/lib/recipeTexts";
import type { RecipeRecord } from "@/features/recipes/model/recipeTypes";
import "./RecipesPage.Styles.scss";

export function RecipesPage({
    recipes,
    groups,
    baseHref,
    locationName,
    canManage = true,
    initialQuery = "",
    initialGroup = "",
}: {
    recipes: RecipeRecord[];
    groups: string[];
    baseHref: string;
    locationName: string;
    canManage?: boolean;
    initialQuery?: string;
    initialGroup?: string;
}) {
    const [query, setQuery] = useState(initialQuery);
    const [group, setGroup] = useState(initialGroup);
    const filterGroups = [
        ...new Set([
            ...groups,
            ...recipes.map((item) => item.groupName || t.ungrouped),
        ]),
    ];
    const visible = filterRecipes(
        recipes.map((item) => ({
            ...item,
            groupName: item.groupName || t.ungrouped,
        })),
        query,
        group,
    );
    function updateFilters(nextQuery: string, nextGroup: string) {
        setQuery(nextQuery);
        setGroup(nextGroup);
        const params = new URLSearchParams();
        if (nextQuery) params.set("q", nextQuery);
        if (nextGroup) params.set("group", nextGroup);
        window.history.replaceState(
            null,
            "",
            `${baseHref}${params.size ? `?${params}` : ""}`,
        );
    }
    const returnParams = new URLSearchParams();
    if (query) returnParams.set("q", query);
    if (group) returnParams.set("group", group);

    return (
        <main className="recipes-page">
            <header className="recipes-page__header">
                <h1>{t.title}</h1>
                <p>{locationName}</p>
            </header>
            <div className="recipes-page__tools">
                <Input
                    size="large"
                    type="search"
                    allowClear
                    aria-label={t.search}
                    placeholder={t.search}
                    value={query}
                    onChange={(event) =>
                        updateFilters(event.target.value, group)
                    }
                />
                {canManage && (
                    <UiButton href={`${baseHref}/create`}>+ {t.add}</UiButton>
                )}
                <Radio.Group
                    className="recipes-page__filters"
                    aria-label={t.groups}
                    optionType="button"
                    buttonStyle="solid"
                    value={group}
                    onChange={(event) =>
                        updateFilters(query, event.target.value)
                    }
                    options={[
                        { label: t.all, value: "" },
                        ...filterGroups.map((name) => ({
                            label: name || t.ungrouped,
                            value: name || t.ungrouped,
                        })),
                    ]}
                />
            </div>
            <p className="recipes-page__count" role="status">
                {t.results}: {visible.length}
            </p>
            {visible.length ? (
                <ul className="recipes-page__list">
                    {visible.map((recipe) => (
                        <li key={recipe.code}>
                            <Link
                                className="recipes-page__row"
                                href={`${baseHref}/${encodeURIComponent(recipe.code)}${returnParams.size ? `?${returnParams}` : ""}`}
                            >
                                <span>
                                    <strong>{recipe.name}</strong>
                                    <small>{recipe.groupName}</small>
                                </span>
                                <span aria-hidden="true">→</span>
                            </Link>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="recipes-page__empty">
                    <h2>{recipes.length ? t.noResults : t.empty}</h2>
                    <p>{recipes.length ? t.noResultsHint : t.emptyHint}</p>
                    {(query || group) && (
                        <UiButton
                            variant="secondary"
                            onClick={() => updateFilters("", "")}
                        >
                            {t.reset}
                        </UiButton>
                    )}
                </div>
            )}
        </main>
    );
}
