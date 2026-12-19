"use client";

import { useState } from "react";
import {
    UiModuleCard,
    UiModuleGrid,
} from "@/components/Ui/UiModuleCard/UiModuleCard";
import { UiSwitcher } from "@/components/Ui/UiSwitcher/UiSwitcher";
import type { Dictionary } from "@/i18n/getDictionary";
import { getDictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import { useStores } from "@/store/hooks/useStores";
import { resolveModuleCatalog } from "@/features/module-settings/lib/moduleCatalog";
import type { ModuleSettingsRow } from "@/features/module-settings/model/moduleSettingsTypes";
import type { LocationTypeRow } from "@/features/location-types/model/locationTypeTypes";
import type { DepartmentCatalogRow } from "@/features/department-catalog/model/departmentCatalogTypes";
import "./OwnerCatalogs.Styles.scss";

export function OwnerModulesCatalog({
    labels,
    locale = "en",
    initialModules,
    locationTypes = [],
    departments = [],
}: {
    labels: Dictionary["ownerDashboard"]["moduleCatalog"];
    locale?: Locale;
    initialModules?: ModuleSettingsRow[];
    locationTypes?: LocationTypeRow[];
    departments?: DepartmentCatalogRow[];
}) {
    const { modalStore } = useStores();
    const dictionary = getDictionary(locale);
    const [modules, setModules] = useState(
        () => initialModules ?? resolveModuleCatalog(locale),
    );
    const [scope, setScope] = useState<"locations" | "departments">(
        "locations",
    );
    const visibleModules =
        scope === "locations"
            ? modules
            : modules.filter(
                  (row) => row.allDepartments || row.departmentIds.length > 0,
              );

    function openSettings(module: ModuleSettingsRow) {
        modalStore.openModal(
            "MODULE_SETTINGS",
            {
                locale,
                module,
                locationTypes,
                departments,
                onSaved: (saved) =>
                    setModules((current) =>
                        current.map((row) =>
                            row.slug === saved.slug ? saved : row,
                        ),
                    ),
            },
            {
                title: dictionary.moduleSettings.title,
                cancelText: dictionary.ownerDashboard.cancel,
                confirmText: dictionary.ownerDashboard.save,
            },
        );
    }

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
                    {visibleModules.map((module) => (
                        <UiModuleCard
                            key={module.slug}
                            title={module.name}
                            description={module.description}
                            iconSrc={module.icon}
                            settingsAction={{
                                label: `${dictionary.moduleSettings.open}: ${module.name}`,
                                onClick: () => openSettings(module),
                            }}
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
