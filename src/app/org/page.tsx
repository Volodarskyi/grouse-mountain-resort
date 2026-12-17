import { getVisibleOrganizations } from "@/features/tenancy/lib/tenancyServer";
import { OrganizationsPage } from "@/views/OrganizationsPage/OrganizationsPage";
export default async function OrganizationsRoute() {
    return (
        <OrganizationsPage organizations={await getVisibleOrganizations()} />
    );
}
