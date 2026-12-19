"use client";

import { Table } from "antd";
import { useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { useStores } from "@/store/hooks/useStores";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { JobTitleRow } from "../model/jobTitleTypes";
import "./JobTitles.Styles.scss";

export function JobTitlesTable({
    initialRows,
    labels: t,
    locale,
}: {
    initialRows: JobTitleRow[];
    labels: Dictionary["ownerDashboard"];
    locale: Locale;
}) {
    const [rows, setRows] = useState(initialRows);
    const { modalStore } = useStores();

    function open(
        action: "create" | "edit" | "delete",
        jobTitle?: JobTitleRow,
    ) {
        modalStore.openModal(
            "JOB_TITLE",
            {
                locale,
                action,
                jobTitle,
                onSaved: (saved) =>
                    setRows((current) => {
                        const remaining = current.filter(
                            (row) => row.id !== jobTitle?.id,
                        );
                        return (saved ? [...remaining, saved] : remaining).sort(
                            (a, b) =>
                                a.jobTitle.localeCompare(b.jobTitle, locale),
                        );
                    }),
            },
            {
                title: t.jobTitleCatalog[action],
                cancelText: t.cancel,
                confirmText: action === "delete" ? t.delete : t.save,
            },
        );
    }

    return (
        <Table<JobTitleRow>
            className="owner-dashboard__organizations-table job-titles-table"
            rowKey="id"
            dataSource={rows}
            pagination={false}
            scroll={{ x: 560 }}
            locale={{ emptyText: t.managementNoRecords }}
            columns={[
                {
                    title: t.jobTitleCatalog.jobTitle,
                    dataIndex: "jobTitle",
                    width: "30%",
                },
                {
                    title: t.jobTitleCatalog.description,
                    dataIndex: "description",
                    className: "job-titles-table__description",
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
                                    aria-label={`${t.jobTitleCatalog[action]}: ${row.jobTitle}`}
                                    title={t.jobTitleCatalog[action]}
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
                    className="job-titles-table__add"
                    aria-label={t.jobTitleCatalog.create}
                    title={t.jobTitleCatalog.create}
                    onClick={() => open("create")}
                >
                    <UiIcon src="/assets/icons/icon-plus.svg" />
                </UiButton>
            )}
        />
    );
}
