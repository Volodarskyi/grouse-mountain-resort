import type { Locale } from "@/i18n/config";

export type ModuleText = { name: string; description: string };
export type SubmoduleSettings = ModuleText & { slug: string };
export type ModuleAvailability = {
    allLocationTypes: boolean;
    locationTypeIds: string[];
    allDepartments: boolean;
    departmentIds: string[];
};
export type ModuleSettingsRow = ModuleText &
    ModuleAvailability & {
        slug: string;
        icon: string;
        submodules: SubmoduleSettings[];
    };
export type SavedModuleSettings = ModuleAvailability & {
    slug: string;
    translations?: Partial<
        Record<Locale, ModuleText & { submodules: SubmoduleSettings[] }>
    >;
};
