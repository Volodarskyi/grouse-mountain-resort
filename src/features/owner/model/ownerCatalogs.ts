export const ownerCatalogs = [
    {
        slug: "organization-types",
        titleKey: "organizationTypes",
        icon: "/assets/icons/icon-organization.svg",
    },
    {
        slug: "location-types",
        titleKey: "locationTypes",
        icon: "/assets/icons/icon-location.svg",
    },
    {
        slug: "departments",
        titleKey: "departments",
        icon: "/assets/icons/icon-department.svg",
    },
    {
        slug: "job-titles",
        titleKey: "jobTitles",
        icon: "/assets/icons/icon-job-title.svg",
    },
    {
        slug: "roles",
        titleKey: "roles",
        icon: "/assets/icons/icon-user-role.svg",
    },
    {
        slug: "ingredients",
        titleKey: "ingredients",
        icon: "/assets/icons/icon-ingredients.svg",
    },
    {
        slug: "modules",
        titleKey: "modules",
        icon: "/assets/icons/icon-centralized.svg",
    },
] as const;

export type OwnerCatalog = (typeof ownerCatalogs)[number];
