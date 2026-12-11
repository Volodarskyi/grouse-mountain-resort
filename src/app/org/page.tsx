import { organizations } from "@/features/tenancy/model/tenancyData";
import { OrganizationsPage } from "@/views/OrganizationsPage/OrganizationsPage";

export default function OrganizationsRoute() {
    return <OrganizationsPage organizations={organizations} />;
}
