import type { Dictionary } from "@/i18n/getDictionary";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";

export const organizationManagementSections = [
    "users",
    "departments",
    "locations",
    "groups",
    "metrics",
    "reports",
] as const;

export type OrganizationManagementSection =
    (typeof organizationManagementSections)[number];

export function OrganizationManagementNavigation({
    availableSections,
    activeSection,
    labels: t,
    onSelect,
}: {
    availableSections: readonly OrganizationManagementSection[];
    activeSection: OrganizationManagementSection | undefined;
    labels: Dictionary["ownerDashboard"];
    onSelect: (section: OrganizationManagementSection) => void;
}) {
    const labels = {
        users: t.users,
        departments: t.departmentCount,
        locations: t.locationCount,
        groups: t.groups,
        metrics: t.managementMetrics,
        reports: t.managementReports,
    };
    return (
        <nav
            className="owner-management__navigation"
            aria-label={t.managementNavigation}
        >
            {organizationManagementSections
                .filter((section) => availableSections.includes(section))
                .map((section) => (
                    <button
                        key={section}
                        type="button"
                        aria-current={
                            section === activeSection ? "page" : undefined
                        }
                        onClick={() => onSelect(section)}
                    >
                        <UiIcon
                            className="owner-management__navigation-icon"
                            src={
                                section === "departments"
                                    ? "/assets/icons/horecan/icon-horecan-departments-folder.png"
                                    : section === "locations"
                                      ? "/assets/icons/horecan/icon-horecan-location-pin.png"
                                      : section === "groups"
                                        ? "/assets/icons/horecan/icon-horecan-groups-vibrant-flags.png"
                                        : section === "metrics"
                                          ? "/assets/icons/horecan/icon-horecan-metrics-growth-bar-chart.png"
                                          : section === "reports"
                                            ? "/assets/icons/horecan/icon-horecan-activity-log-clock.png"
                                            : "/assets/icons/horecan/icon-horecan-professional-hospitality-team.png"
                            }
                            preserveColors
                            sizes="(max-width: 1439px) 64px, 80px"
                        />
                        <span className="owner-management__navigation-label">
                            {labels[section]}
                        </span>
                    </button>
                ))}
        </nav>
    );
}
