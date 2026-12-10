"use client";

import { Input, Select } from "antd";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { filterRecipes } from "@/features/recipes/lib/recipeUtils";
import { recipeTexts as t } from "@/features/recipes/lib/recipeTexts";
import type { RecipeRecord } from "@/features/recipes/model/recipeTypes";
import "./RecipesPage.Styles.scss";

export function RecipesPage({
    recipes,
    groups,
    groupIcons = {},
    baseHref,
    canManage = true,
    initialQuery = "",
    initialGroup = "",
}: {
    recipes: RecipeRecord[];
    groups: string[];
    groupIcons?: Record<string, string>;
    baseHref: string;
    canManage?: boolean;
    initialQuery?: string;
    initialGroup?: string;
}) {
    const [query, setQuery] = useState(initialQuery);
    const [group, setGroup] = useState(initialGroup);
    const toolsRef = useRef<HTMLDivElement>(null);
    const [groupListHeight, setGroupListHeight] = useState(256);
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
        <>
            <main
                className={`recipes-page${canManage ? " recipes-page--with-footer" : ""}`}
                aria-label={t.title}
            >
                <div className="recipes-page__tools" ref={toolsRef}>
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
                    <Select
                        className={`recipes-page__filters${group ? " recipes-page__filters--active" : ""}`}
                        classNames={{
                            suffix: "recipes-page__filter-arrow",
                            popup: { root: "recipes-page__dropdown" },
                        }}
                        suffixIcon={
                            <span
                                className="recipes-page__filter-triangle"
                                aria-hidden="true"
                            />
                        }
                        aria-label={t.groups}
                        size="large"
                        virtual={false}
                        listHeight={groupListHeight}
                        onOpenChange={(open) => {
                            if (!open) return;
                            const bounds = toolsRef.current
                                ?.querySelector(".recipes-page__filters")
                                ?.getBoundingClientRect();
                            if (!bounds) return;
                            const viewport = window.visualViewport;
                            const viewportTop = viewport?.offsetTop ?? 0;
                            const viewportBottom =
                                viewportTop +
                                (viewport?.height ?? window.innerHeight);
                            setGroupListHeight(
                                Math.max(
                                    1,
                                    Math.max(
                                        bounds.top - viewportTop,
                                        viewportBottom - bounds.bottom,
                                    ) - 16,
                                ),
                            );
                        }}
                        value={group}
                        onChange={(value) => updateFilters(query, value)}
                        options={[
                            {
                                label: (
                                    <span className="recipes-page__group-label">
                                        {t.all}
                                    </span>
                                ),
                                value: "",
                            },
                            ...filterGroups.map((name) => ({
                                label: (
                                    <span
                                        className={`recipes-page__group-label${group === (name || t.ungrouped) ? " recipes-page__group-label--active" : ""}`}
                                    >
                                        {groupIcons[name] && (
                                            <span
                                                className="recipes-page__group-icon"
                                                aria-hidden="true"
                                                style={
                                                    {
                                                        "--recipe-group-icon": `url("${groupIcons[name]}")`,
                                                    } as CSSProperties
                                                }
                                            />
                                        )}
                                        <span>{name || t.ungrouped}</span>
                                    </span>
                                ),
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
                                    <span
                                        className="recipes-page__row-arrow"
                                        aria-hidden="true"
                                    >
                                        →
                                    </span>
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
            {canManage && (
                <footer className="recipes-page__footer">
                    <UiButton
                        className="recipes-page__add-button"
                        href={`${baseHref}/create`}
                    >
                        {t.add}
                    </UiButton>
                </footer>
            )}
        </>
    );
}
