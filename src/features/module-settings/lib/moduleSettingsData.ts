import { requireSuperAdmin } from "@/features/auth/lib/session";
import { InvitationError } from "@/features/auth/lib/invitationHttp";
import { getLocationTypes } from "@/features/location-types/lib/locationTypeData";
import { getDepartmentCatalog } from "@/features/department-catalog/lib/departmentCatalogData";
import { connectToMongoDB } from "@/lib/mongodb";
import type { Locale } from "@/i18n/config";
import { ModuleSettings } from "../model/ModuleSettings";
import type { SavedModuleSettings } from "../model/moduleSettingsTypes";
import { resolveModuleCatalog } from "./moduleCatalog";
import { parseModuleSettings } from "./moduleSettingsValidation";

export async function getModuleSettings(locale: Locale) {
    await requireSuperAdmin();
    await connectToMongoDB();
    const rows = await ModuleSettings.find().lean();
    return resolveModuleCatalog(
        locale,
        rows as unknown as SavedModuleSettings[],
    );
}

export async function saveModuleSettings(slug: string, input: unknown) {
    await requireSuperAdmin();
    const data = parseModuleSettings(slug, input);
    const [locationTypes, departments] = await Promise.all([
        getLocationTypes(),
        getDepartmentCatalog(),
    ]);
    if (
        data.locationTypeIds.some(
            (id) => !locationTypes.some((row) => row.id === id),
        ) ||
        data.departmentIds.some(
            (id) => !departments.some((row) => row.id === id),
        )
    ) {
        throw new InvitationError("invalid", 400);
    }
    await connectToMongoDB();
    const row = await ModuleSettings.findOneAndUpdate(
        { slug },
        {
            $set: {
                [`translations.${data.locale}`]: {
                    name: data.name,
                    description: data.description,
                    submodules: data.submodules,
                },
                allLocationTypes: data.allLocationTypes,
                locationTypeIds: data.locationTypeIds,
                allDepartments: data.allDepartments,
                departmentIds: data.departmentIds,
            },
        },
        {
            upsert: true,
            new: true,
            runValidators: true,
            setDefaultsOnInsert: true,
        },
    ).lean();
    return resolveModuleCatalog(data.locale, [
        row as unknown as SavedModuleSettings,
    ]).find((entry) => entry.slug === slug)!;
}
