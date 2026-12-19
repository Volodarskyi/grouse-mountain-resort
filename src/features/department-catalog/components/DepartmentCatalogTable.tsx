"use client";

import { Table } from "antd";
import { useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { useStores } from "@/store/hooks/useStores";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { DepartmentCatalogRow } from "../model/departmentCatalogTypes";
import "./DepartmentCatalog.Styles.scss";

export function DepartmentCatalogTable({
    initialRows,
    labels: t,
    locale,
}: {
    initialRows: DepartmentCatalogRow[];
    labels: Dictionary["ownerDashboard"];
    locale: Locale;
}) {
    const [rows, setRows] = useState(initialRows);
    const { modalStore } = useStores();

    function open(
        action: "create" | "edit" | "delete",
        department?: DepartmentCatalogRow,
    ) {
        modalStore.openModal(
            "DEPARTMENT_CATALOG",
            {
                locale,
                action,
                department,
                rows,
                onSaved: (saved) =>
                    setRows((current) => {
                        const remaining = current.filter(
                            (row) => row.id !== department?.id,
                        );
                        return (saved ? [...remaining, saved] : remaining).sort(
                            (a, b) => a.name.localeCompare(b.name, locale),
                        );
                    }),
            },
            {
                title: t.departmentCatalog[action],
                cancelText: t.cancel,
                confirmText: action === "delete" ? t.delete : t.save,
            },
        );
    }

    return (
        <Table<DepartmentCatalogRow>
            className="owner-dashboard__organizations-table department-catalog-table"
            rowKey="id"
            dataSource={rows}
            pagination={false}
            scroll={{ x: 900 }}
            locale={{ emptyText: t.managementNoRecords }}
            columns={[
                {
                    title: t.departmentCatalog.parentId,
                    dataIndex: "parentId",
                    width: 180,
                },
                { title: t.departmentCatalog.id, dataIndex: "id", width: 180 },
                { title: t.name, dataIndex: "name", width: "30%" },
                {
                    title: t.departmentCatalog.description,
                    dataIndex: "description",
                    className: "department-catalog-table__description",
                },
                {
                    title: (
                        <span className="owner-dashboard__sr-only">
                            {t.actions}
                        </span>
                    ),
                    key: "actions",
                    width: 132,
                    render: (_, row) => (
                        <div className="owner-dashboard__row-actions">
                            {(["edit", "delete"] as const).map((action) => (
                                <UiButton
                                    key={action}
                                    variant="secondary"
                                    className="owner-dashboard__icon-button"
                                    aria-label={`${t.departmentCatalog[action]}: ${row.name}`}
                                    title={t.departmentCatalog[action]}
                                    onClick={() => open(action, row)}
                                >
                                    <UiIcon
                                        src={`/assets/icons/icon-${action}.svg`}
                                    />
                                </UiButton>
                            ))}
                        </div>
                    ),
                },
            ]}
            footer={() => (
                <UiButton
                    className="department-catalog-table__add"
                    aria-label={t.departmentCatalog.create}
                    title={t.departmentCatalog.create}
                    onClick={() => open("create")}
                >
                    <UiIcon src="/assets/icons/icon-plus.svg" />
                </UiButton>
            )}
        />
    );
}
