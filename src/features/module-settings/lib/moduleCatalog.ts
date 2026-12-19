import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/getDictionary";
import type {
    ModuleSettingsRow,
    SavedModuleSettings,
} from "../model/moduleSettingsTypes";

export const moduleDefinitions = [
    {
        slug: "skills",
        icon: "/assets/icons/icon-training.svg",
        children: ["training", "knowledge", "practice"],
    },
    {
        slug: "orders",
        icon: "/assets/icons/icon-order.svg",
        children: ["make", "prepare", "public"],
    },
    { slug: "kitchen", icon: "/assets/icons/icon-kitchen.svg", children: [] },
    {
        slug: "menu",
        icon: "/assets/icons/icon-restaurant-menu.svg",
        children: [],
    },
    { slug: "recipes", icon: "/assets/icons/icon-cookbook.svg", children: [] },
    {
        slug: "inventory",
        icon: "/assets/icons/icon-inventory.svg",
        children: [],
    },
    { slug: "employees", icon: "/assets/icons/icon-chef.svg", children: [] },
    { slug: "reports", icon: "/assets/icons/icon-report.svg", children: [] },
    { slug: "schedule", icon: "/assets/icons/icon-schedule.svg", children: [] },
] as const;

export function resolveModuleCatalog(
    locale: Locale,
    saved: SavedModuleSettings[] = [],
): ModuleSettingsRow[] {
    const dictionary = getDictionary(locale);
    return moduleDefinitions.map((definition) => {
        const record = saved.find((row) => row.slug === definition.slug);
        const text = record?.translations?.[locale];
        const defaults =
            dictionary.ownerDashboard.moduleCatalog[definition.slug];
        const submodules = definition.children.map((slug) => {
            const fallback =
                definition.slug === "skills"
                    ? dictionary.skills[
                          slug as "training" | "knowledge" | "practice"
                      ]
                    : dictionary.moduleSettings.orderSubmodules[
                          slug as "make" | "prepare" | "public"
                      ];
            const override = text?.submodules.find(
                (child) => child.slug === slug,
            );
            return {
                slug,
                name: override?.name ?? fallback.title,
                description: override?.description ?? fallback.description,
            };
        });
        return {
            slug: definition.slug,
            icon: definition.icon,
            name: text?.name ?? defaults.title,
            description: text?.description ?? defaults.description,
            submodules,
            allLocationTypes: record?.allLocationTypes ?? true,
            locationTypeIds: record?.locationTypeIds ?? [],
            allDepartments: record?.allDepartments ?? false,
            departmentIds: record?.departmentIds ?? [],
        };
    });
}
