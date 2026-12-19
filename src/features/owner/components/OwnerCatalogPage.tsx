"use client";

import { RolesTable } from "@/features/roles/components/RolesTable";
import type { RoleRow } from "@/features/roles/model/roleTypes";
import { JobTitlesTable } from "@/features/job-titles/components/JobTitlesTable";
import type { JobTitleRow } from "@/features/job-titles/model/jobTitleTypes";
import { DepartmentCatalogTable } from "@/features/department-catalog/components/DepartmentCatalogTable";
import type { DepartmentCatalogRow } from "@/features/department-catalog/model/departmentCatalogTypes";
import { Table } from "antd";
import Link from "next/link";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { HeaderMenuButton } from "@/components/layout/Header/HeaderMenuButton";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { OwnerCatalog } from "../model/ownerCatalogs";
import type { OrganizationTypeRow } from "@/features/organization-types/model/organizationTypeTypes";
import { OrganizationTypesTable } from "@/features/organization-types/components/OrganizationTypesTable";
import { LocationTypesTable } from "@/features/location-types/components/LocationTypesTable";
import type { LocationTypeRow } from "@/features/location-types/model/locationTypeTypes";
import "./OwnerDashboard.Styles.scss";
import { OwnerModulesCatalog } from "./OwnerModulesCatalog";
import type { ModuleSettingsRow } from "@/features/module-settings/model/moduleSettingsTypes";

export function OwnerCatalogPage({
    catalog,
    labels: t,
    locale,
    organizationTypes = [],
    locationTypes = [],
    departments = [],
    jobTitles = [],
    roles = [],
    modules = [],
}: {
    catalog: OwnerCatalog;
    labels: Dictionary["ownerDashboard"];
    locale: Locale;
    organizationTypes?: OrganizationTypeRow[];
    locationTypes?: LocationTypeRow[];
    departments?: DepartmentCatalogRow[];
    jobTitles?: JobTitleRow[];
    roles?: RoleRow[];
    modules?: ModuleSettingsRow[];
}) {
    const title = t.catalogTitles[catalog.titleKey];

    return (
        <main className="owner-dashboard">
            <header className="owner-dashboard__header">
                <div className="owner-management__heading">
                    <Link
                        className="owner-management__back"
                        href={`/owner?section=catalogs&lang=${locale}`}
                        aria-label={t.backToCatalogs}
                    >
                        <UiIcon src="/assets/icons/icon-back.svg" />
                    </Link>
                    <div>
                        <h1>{title}</h1>
                        <p>{t.catalogs}</p>
                    </div>
                </div>
                <HeaderMenuButton locale={locale} />
            </header>
            <div className="owner-dashboard__content">
                <section aria-label={title}>
                    {catalog.slug === "modules" ? (
                        <OwnerModulesCatalog
                            labels={t.moduleCatalog}
                            locale={locale}
                            initialModules={modules}
                            locationTypes={locationTypes}
                            departments={departments}
                        />
                    ) : catalog.slug === "organization-types" ? (
                        <OrganizationTypesTable
                            initialRows={organizationTypes}
                            labels={t}
                            locale={locale}
                        />
                    ) : catalog.slug === "location-types" ? (
                        <LocationTypesTable
                            initialRows={locationTypes}
                            labels={t}
                            locale={locale}
                        />
                    ) : catalog.slug === "departments" ? (
                        <DepartmentCatalogTable
                            initialRows={departments}
                            labels={t}
                            locale={locale}
                        />
                    ) : catalog.slug === "job-titles" ? (
                        <JobTitlesTable
                            initialRows={jobTitles}
                            labels={t}
                            locale={locale}
                        />
                    ) : catalog.slug === "roles" ? (
                        <RolesTable
                            initialRows={roles}
                            labels={t}
                            locale={locale}
                        />
                    ) : (
                        <Table<{ id: string; name: string }>
                            key={catalog.slug}
                            className="owner-dashboard__organizations-table"
                            rowKey="id"
                            dataSource={[]}
                            pagination={false}
                            locale={{ emptyText: t.managementNoRecords }}
                            columns={[{ title: t.name, dataIndex: "name" }]}
                        />
                    )}
                </section>
            </div>
        </main>
    );
}
