"use client";

import { Table } from "antd";
import { useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { useStores } from "@/store/hooks/useStores";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { RoleRow } from "../model/roleTypes";
import "./Roles.Styles.scss";

export function RolesTable({
    initialRows,
    labels: t,
    locale,
}: {
    initialRows: RoleRow[];
    labels: Dictionary["ownerDashboard"];
    locale: Locale;
}) {
    const [rows, setRows] = useState(initialRows);
    const { modalStore } = useStores();

    function open(action: "create" | "edit" | "delete", role?: RoleRow) {
        modalStore.openModal(
            "ROLE_CATALOG",
            {
                locale,
                action,
                role,
                onSaved: (saved) =>
                    setRows((current) => {
                        const remaining = current.filter(
                            (row) => row.id !== role?.id,
                        );
                        return (saved ? [...remaining, saved] : remaining).sort(
                            (a, b) => a.title.localeCompare(b.title, locale),
                        );
                    }),
            },
            {
                title: t.roleCatalog[action],
                cancelText: t.cancel,
                confirmText: action === "delete" ? t.delete : t.save,
            },
        );
    }

    return (
        <Table<RoleRow>
            className="owner-dashboard__organizations-table roles-table"
            rowKey="id"
            dataSource={rows}
            pagination={false}
            scroll={{ x: 560 }}
            locale={{ emptyText: t.managementNoRecords }}
            columns={[
                {
                    title: t.roleCatalog.title,
                    dataIndex: "title",
                    width: "30%",
                },
                {
                    title: t.roleCatalog.description,
                    dataIndex: "description",
                    className: "roles-table__description",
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
                                    aria-label={`${t.roleCatalog[action]}: ${row.title}`}
                                    title={t.roleCatalog[action]}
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
                    className="roles-table__add"
                    aria-label={t.roleCatalog.create}
                    title={t.roleCatalog.create}
                    onClick={() => open("create")}
                >
                    <UiIcon src="/assets/icons/icon-plus.svg" />
                </UiButton>
            )}
        />
    );
}
