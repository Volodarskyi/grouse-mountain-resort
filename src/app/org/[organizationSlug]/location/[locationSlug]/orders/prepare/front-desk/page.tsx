import { notFound } from "next/navigation";

import { resolveTenantContext } from "@/features/tenancy/lib/tenancyServer";
import { KitchenStationPage } from "@/views/KitchenStationPage/KitchenStationPage";

type FrontDeskStationPageProps = {
    params: Promise<{
        organizationSlug: string;
        locationSlug: string;
    }>;
};

export default async function FrontDeskStationPage({
    params,
}: FrontDeskStationPageProps) {
    const { organizationSlug, locationSlug } = await params;
    const tenant = await resolveTenantContext(organizationSlug, locationSlug);

    if (!tenant) {
        notFound();
    }

    const locationHref = `/org/${organizationSlug}/location/${locationSlug}`;
    const ordersHref = `${locationHref}/orders`;

    return (
        <KitchenStationPage
            organizationName={tenant.organization.name}
            organizationHref={`/org/${organizationSlug}`}
            organizationSlug={organizationSlug}
            locationName={tenant.location.name}
            locationHref={locationHref}
            locationSlug={locationSlug}
            productionArea="front_desk"
            stationLabel="Front Desk"
            navigationLinks={[
                {
                    label: "Prepare Order",
                    href: `${ordersHref}/prepare`,
                },
                {
                    label: "Make Order",
                    href: `${ordersHref}/make`,
                },
                {
                    label: "Orders",
                    href: ordersHref,
                },
                {
                    label: "Menu",
                    href: `${locationHref}/menu`,
                },
                {
                    label: "Location Home",
                    href: locationHref,
                },
            ]}
        />
    );
}
