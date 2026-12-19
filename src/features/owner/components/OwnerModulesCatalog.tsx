"use client";

import { useState } from "react";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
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
                <ul className="owner-catalogs__grid owner-catalogs__module-list">
                    {visibleModules.map(({ slug, icon }) => (
                        <li
                            key={slug}
                            className="owner-catalogs__card owner-catalogs__module-card"
                        >
                            <div className="owner-catalogs__artwork">
                                <UiIcon
                                    className="owner-catalogs__icon"
                                    src={icon}
                                />
                            </div>
                            <div className="owner-catalogs__body">
                                <h2>{labels[slug].title}</h2>
                                <p>{labels[slug].description}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="owner-catalogs__module-empty" role="status">
                    {labels.noDepartmentModules}
                </p>
            )}
        </div>
    );
}
