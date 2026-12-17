import { notFound } from "next/navigation";
import { getCurrentUser } from "@/features/auth/lib/session";
import { Alert } from "antd";

import { getMenuItemsForLocation } from "@/features/menu/lib/menuItems";
import { getMenuItemPhotoOptions } from "@/features/menu/lib/menuItemPhotos";
import { resolveTenantContext } from "@/features/tenancy/lib/tenancyServer";
import { MenuCreatePage } from "@/views/MenuCreatePage/MenuCreatePage";

type MenuCreateModulePageProps = {
    params: Promise<{
        organizationSlug: string;
        locationSlug: string;
    }>;
};

export default async function MenuCreateModulePage({
    params,
}: MenuCreateModulePageProps) {
    const { organizationSlug, locationSlug } = await params;
    if ((await getCurrentUser())?.accessLevel !== "super_admin") notFound();
    const tenant = await resolveTenantContext(organizationSlug, locationSlug);

    if (!tenant) {
        notFound();
    }

    const [menuData, photoOptions] = await Promise.all([
        getMenuItemsForLocation(organizationSlug, locationSlug),
        getMenuItemPhotoOptions(locationSlug),
    ]);
    const menuHref = `/org/${organizationSlug}/location/${locationSlug}/menu`;

    if (!menuData) {
        return (
            <main style={{ padding: 32 }}>
                <Alert
                    type="warning"
                    title="Organization or location is not seeded in MongoDB"
                    description="Use the dev seed button first, then return to create a menu item."
                    showIcon
                />
            </main>
        );
    }

    return (
        <MenuCreatePage
            currentLocationId={menuData.location.id}
            currentOrganizationId={menuData.organization.id}
            locationName={menuData.location.name}
            menuHref={menuHref}
            organizationName={menuData.organization.name}
            photoOptions={photoOptions}
        />
    );
}
