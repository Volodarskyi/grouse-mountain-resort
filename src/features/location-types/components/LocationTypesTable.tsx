"use client";

import { Table } from "antd";
import { useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { useStores } from "@/store/hooks/useStores";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { LocationTypeRow } from "../model/locationTypeTypes";
import "./LocationTypes.Styles.scss";

export function LocationTypesTable({
    initialRows,
    labels: t,
    locale,
}: {
    initialRows: LocationTypeRow[];
    labels: Dictionary["ownerDashboard"];
    locale: Locale;
}) {
    const [rows, setRows] = useState(initialRows);
    const { modalStore } = useStores();

    function open(
        action: "create" | "edit" | "delete",
        locationType?: LocationTypeRow,
    ) {
        modalStore.openModal(
            "LOCATION_TYPE",
            {
                locale,
                action,
                locationType,
                onSaved: (saved) =>
                    setRows((current) => {
                        const remaining = current.filter(
                            (row) => row.id !== locationType?.id,
                        );
                        return (saved ? [...remaining, saved] : remaining).sort(
                            (a, b) => a.name.localeCompare(b.name, locale),
                        );
                    }),
            },
            {
                title: t.locationTypeCatalog[action],
                cancelText: t.cancel,
                confirmText: action === "delete" ? t.delete : t.save,
            },
        );
    }

    return (
        <Table<LocationTypeRow>
            className="owner-dashboard__organizations-table location-types-table"
            rowKey="id"
            dataSource={rows}
            pagination={false}
            scroll={{ x: 560 }}
            locale={{ emptyText: t.managementNoRecords }}
            columns={[
                {
                    title: t.locationTypeCatalog.icon,
                    dataIndex: "iconUrl",
                    width: 88,
                    render: (url: string) => (
                        <UiIcon
                            src={url || "/assets/icons/icon-image.svg"}
                            className="location-types-table__icon"
                        />
                    ),
                },
                { title: t.name, dataIndex: "name", width: "30%" },
                {
                    title: t.locationTypeCatalog.description,
                    dataIndex: "description",
                    className: "location-types-table__description",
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
                                    aria-label={`${t.locationTypeCatalog[action]}: ${row.name}`}
                                    title={t.locationTypeCatalog[action]}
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
                    className="location-types-table__add"
                    aria-label={t.locationTypeCatalog.create}
                    title={t.locationTypeCatalog.create}
                    onClick={() => open("create")}
                >
                    <UiIcon src="/assets/icons/icon-plus.svg" />
                </UiButton>
            )}
        />
    );
}
