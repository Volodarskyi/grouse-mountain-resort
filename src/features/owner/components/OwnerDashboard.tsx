"use client";

import { Alert, Table, Tooltip } from "antd";
import { useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { useStores } from "@/store/hooks/useStores";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { AuthUser } from "@/features/auth/lib/session";
import type { OrganizationSummary, OwnerData } from "../model/ownerTypes";
import { organizationSummaries } from "../lib/organizationManagement";
import { HeaderMenuButton } from "@/components/layout/Header/HeaderMenuButton";
import { OwnerCatalogs } from "./OwnerCatalogs";
import "./OwnerDashboard.Styles.scss";
import "./OrganizationManagement.Styles.scss";

type Labels = Dictionary["ownerDashboard"];

export function OwnerDashboard({
    initialOrganizations,
    actor,
    labels: t,
    locale,
    initialSection = "organizations",
}: {
    initialOrganizations: OrganizationSummary[];
    actor: AuthUser;
    labels: Labels;
    locale: Locale;
    initialSection?: "organizations" | "catalogs";
}) {
    const [activeSection, setActiveSection] = useState<
        "organizations" | "catalogs"
    >(initialSection);
    const [organizationUpdate, setOrganizationUpdate] = useState<{
        source: OrganizationSummary[];
        rows: OrganizationSummary[];
    } | null>(null);
    const organizations =
        organizationUpdate && organizationUpdate.source === initialOrganizations
            ? organizationUpdate.rows
            : initialOrganizations;
    function setOrganizations(rows: OrganizationSummary[]) {
        setOrganizationUpdate({ source: initialOrganizations, rows });
    }
    const { modalStore } = useStores();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function refreshOrganizations() {
        setBusy(true);
        try {
            const response = await fetch("/api/owner/dashboard", {
                cache: "no-store",
            });
            if (!response.ok) throw new Error();
            setOrganizations(
                organizationSummaries((await response.json()) as OwnerData),
            );
        } catch {
            setError(t.errors.unavailable);
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="owner-dashboard owner-management owner-dashboard--overview">
            <header className="owner-dashboard__header">
                <div>
                    <h1>{t.title}</h1>
                    <p>
                        {actor.firstName} {actor.secondName} &middot;{" "}
                        {t.superAdmin}
                    </p>
                </div>
                <HeaderMenuButton locale={locale} />
            </header>
            <div className="owner-management__layout">
                <nav
                    className="owner-management__navigation"
                    aria-label={t.ownerNavigation}
                >
                    {(["organizations", "catalogs"] as const).map((section) => (
                        <button
                            key={section}
                            type="button"
                            aria-current={
                                activeSection === section ? "page" : undefined
                            }
                            onClick={() => setActiveSection(section)}
                        >
                            <UiIcon
                                className="owner-management__navigation-icon"
                                src={
                                    section === "organizations"
                                        ? "/assets/icons/horecan/icon-horecan-organizations.png"
                                        : "/assets/icons/horecan/icon-horecan-catalogs.png"
                                }
                                preserveColors
                                sizes="(max-width: 1439px) 64px, 80px"
                            />
                            <span className="owner-management__navigation-label">
                                {t[section]}
                            </span>
                        </button>
                    ))}
                </nav>
                <div className="owner-management__workspace">
                    {error && (
                        <Alert
                            type="error"
                            title={error}
                            showIcon
                            role="alert"
                        />
                    )}
                    {activeSection === "organizations" ? (
                        <section>
                            <div className="owner-dashboard__section-heading">
                                <h2>{t.organizations}</h2>
                            </div>
                            <Table<OrganizationSummary>
                                className="owner-dashboard__organizations-table"
                                rowKey="id"
                                rowClassName={(organization) =>
                                    organization.status === "inactive"
                                        ? "owner-dashboard__organization--inactive"
                                        : ""
                                }
                                dataSource={organizations}
                                loading={busy}
                                pagination={false}
                                scroll={{ x: 808 }}
                                locale={{ emptyText: t.noOrganizations }}
                                footer={() => (
                                    <UiButton
                                        className="owner-dashboard__add-organization"
                                        aria-label={t.addOrganization}
                                        title={t.addOrganization}
                                        disabled={busy}
                                        onClick={() => {
                                            setError("");
                                            modalStore.openModal(
                                                "CREATE_ORGANIZATION",
                                                {
                                                    locale,
                                                    onCreated:
                                                        refreshOrganizations,
                                                },
                                                {
                                                    title: t.createOrganization,
                                                    cancelText: t.cancel,
                                                    confirmText: t.save,
                                                },
                                            );
                                        }}
                                    >
                                        <UiIcon src="/assets/icons/icon-plus.svg" />
                                    </UiButton>
                                )}
                                columns={[
                                    {
                                        title: t.name,
                                        dataIndex: "name",
                                        width: "32%",
                                    },
                                    {
                                        title: t.employeeCount,
                                        dataIndex: "employeeCount",
                                        align: "left",
                                    },
                                    {
                                        title: t.departmentCount,
                                        dataIndex: "departmentCount",
                                        align: "left",
                                    },
                                    {
                                        title: t.locationCount,
                                        dataIndex: "locationCount",
                                        align: "left",
                                    },
                                    {
                                        title: t.actions,
                                        align: "right",
                                        width: 232,
                                        className:
                                            "owner-dashboard__actions-cell",
                                        render: (_, organization) => (
                                            <div className="owner-dashboard__row-actions">
                                                <Tooltip
                                                    title={t.manageOrganization}
                                                >
                                                    <UiButton
                                                        size="s"
                                                        variant="secondary"
                                                        className="owner-dashboard__icon-button"
                                                        href={`/owner/organizations/${organization.slug}?lang=${locale}`}
                                                    >
                                                        <UiIcon src="/assets/icons/icon-manage-org.svg" />
                                                        <span className="owner-dashboard__sr-only">
                                                            {t.manage}
                                                        </span>
                                                    </UiButton>
                                                </Tooltip>
                                                <Tooltip
                                                    title={
                                                        t.organizationSettings
                                                    }
                                                >
                                                    <UiButton
                                                        size="s"
                                                        variant="secondary"
                                                        className="owner-dashboard__icon-button"
                                                        href={`/owner/organizations/${organization.slug}/settings?lang=${locale}`}
                                                    >
                                                        <UiIcon src="/assets/icons/icon-settings.svg" />
                                                        <span className="owner-dashboard__sr-only">
                                                            {
                                                                t.organizationSettings
                                                            }
                                                        </span>
                                                    </UiButton>
                                                </Tooltip>
                                                <Tooltip
                                                    title={t.editOrganization}
                                                >
                                                    <UiButton
                                                        size="s"
                                                        variant="secondary"
                                                        className="owner-dashboard__icon-button"
                                                        disabled={busy}
                                                        aria-label={`${t.edit}: ${organization.name}`}
                                                        onClick={() => {
                                                            setError("");
                                                            modalStore.openModal(
                                                                "CREATE_ORGANIZATION",
                                                                {
                                                                    locale,
                                                                    organization,
                                                                    onCreated:
                                                                        refreshOrganizations,
                                                                },
                                                                {
                                                                    title: t.editOrganization,
                                                                    cancelText:
                                                                        t.cancel,
                                                                    confirmText:
                                                                        t.save,
                                                                },
                                                            );
                                                        }}
                                                    >
                                                        <UiIcon src="/assets/icons/icon-edit.svg" />
                                                    </UiButton>
                                                </Tooltip>
                                                <Tooltip title={t.delete}>
                                                    <UiButton
                                                        size="s"
                                                        variant="secondary"
                                                        className="owner-dashboard__icon-button"
                                                        disabled={busy}
                                                        aria-label={`${t.delete}: ${organization.name}`}
                                                        onClick={() =>
                                                            modalStore.openModal(
                                                                "DELETE_ORGANIZATION",
                                                                {
                                                                    locale,
                                                                    organization,
                                                                    onChanged:
                                                                        refreshOrganizations,
                                                                },
                                                                {
                                                                    title: t.deleteOrganization,
                                                                    cancelText:
                                                                        t.cancel,
                                                                    confirmText:
                                                                        t.makeInactive,
                                                                },
                                                            )
                                                        }
                                                    >
                                                        <UiIcon src="/assets/icons/icon-delete.svg" />
                                                    </UiButton>
                                                </Tooltip>
                                            </div>
                                        ),
                                    },
                                ]}
                            />
                        </section>
                    ) : (
                        <OwnerCatalogs labels={t} locale={locale} />
                    )}
                </div>
            </div>
        </main>
    );
}
