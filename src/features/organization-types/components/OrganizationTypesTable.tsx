"use client";

import { Table } from "antd";
import { useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { useStores } from "@/store/hooks/useStores";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { OrganizationTypeRow } from "../model/organizationTypeTypes";
import "./OrganizationTypes.Styles.scss";

export function OrganizationTypesTable({
    initialRows,
    labels: t,
    locale,
}: {
    initialRows: OrganizationTypeRow[];
    labels: Dictionary["ownerDashboard"];
    locale: Locale;
}) {
    const [rows, setRows] = useState(initialRows);
    const { modalStore } = useStores();

    function open(
        action: "create" | "edit" | "delete",
        organizationType?: OrganizationTypeRow,
    ) {
        modalStore.openModal(
            "ORGANIZATION_TYPE",
            {
                locale,
                action,
                organizationType,
                onSaved: (saved) =>
                    setRows((current) => {
                        const remaining = current.filter(
                            (row) => row.id !== organizationType?.id,
                        );
                        return (saved ? [...remaining, saved] : remaining).sort(
                            (a, b) => a.name.localeCompare(b.name, locale),
                        );
                    }),
            },
            {
                title: t.organizationTypeCatalog[action],
                cancelText: t.cancel,
                confirmText: action === "delete" ? t.delete : t.save,
            },
        );
    }

    return (
        <Table<OrganizationTypeRow>
            className="owner-dashboard__organizations-table organization-types-table"
            rowKey="id"
            dataSource={rows}
            pagination={false}
            scroll={{ x: 560 }}
            locale={{ emptyText: t.managementNoRecords }}
            columns={[
                { title: t.name, dataIndex: "name", width: "30%" },
                {
                    title: t.organizationTypeCatalog.description,
                    dataIndex: "description",
                    className: "organization-types-table__description",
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
                                    aria-label={`${t.organizationTypeCatalog[action]}: ${row.name}`}
                                    title={t.organizationTypeCatalog[action]}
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
                    className="organization-types-table__add"
                    aria-label={t.organizationTypeCatalog.create}
                    title={t.organizationTypeCatalog.create}
                    onClick={() => open("create")}
                >
                    <UiIcon src="/assets/icons/icon-plus.svg" />
                </UiButton>
            )}
        />
    );
}
