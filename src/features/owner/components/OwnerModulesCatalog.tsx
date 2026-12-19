"use client";

import { useState } from "react";
import {
    UiModuleCard,
    UiModuleGrid,
} from "@/components/Ui/UiModuleCard/UiModuleCard";
import { UiSwitcher } from "@/components/Ui/UiSwitcher/UiSwitcher";
import type { Dictionary } from "@/i18n/getDictionary";
import "./OwnerCatalogs.Styles.scss";

const modules = [
    { slug: "skills", icon: "/assets/icons/icon-training.svg" },
    { slug: "orders", icon: "/assets/icons/icon-order.svg" },
    { slug: "kitchen", icon: "/assets/icons/icon-kitchen.svg" },
    { slug: "menu", icon: "/assets/icons/icon-restaurant-menu.svg" },
    { slug: "recipes", icon: "/assets/icons/icon-cookbook.svg" },
    { slug: "inventory", icon: "/assets/icons/icon-inventory.svg" },
    { slug: "employees", icon: "/assets/icons/icon-chef.svg" },
    { slug: "reports", icon: "/assets/icons/icon-report.svg" },
    { slug: "schedule", icon: "/assets/icons/icon-schedule.svg" },
] as const;

export function OwnerModulesCatalog({
    labels,
}: {
    labels: Dictionary["ownerDashboard"]["moduleCatalog"];
}) {
    const [scope, setScope] = useState<"locations" | "departments">(
        "locations",
    );
    const visibleModules = scope === "locations" ? modules : [];

    return (
        <div>
            <div className="owner-catalogs__module-switcher">
                <UiSwitcher
                    label={labels.scopeLabel}
                    options={[
                        { value: "locations", label: labels.forLocations },
                        { value: "departments", label: labels.forDepartments },
                    ]}
                    value={scope}
                    onChange={setScope}
                />
            </div>
            {visibleModules.length > 0 ? (
                <UiModuleGrid>
                    {visibleModules.map(({ slug, icon }) => (
                        <UiModuleCard
                            key={slug}
                            title={labels[slug].title}
                            description={labels[slug].description}
                            iconSrc={icon}
                        />
                    ))}
                </UiModuleGrid>
            ) : (
                <p className="owner-catalogs__module-empty" role="status">
                    {labels.noDepartmentModules}
                </p>
            )}
        </div>
    );
}
