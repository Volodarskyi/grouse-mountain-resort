import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/lib/session";
import OrganizationModel from "@/features/organizations/model/Organization";
import LocationModel from "@/features/locations/model/Location";
import type { Organization, Location, TenantContext } from "../model/tenancy";

async function actor() {
    const user = await getCurrentUser();
    if (!user) redirect("/login");
    return user;
}
function orgDTO(row: Record<string, unknown>): Organization {
    return {
        id: String(row._id),
        name: String(row.name),
        slug: String(row.slug),
        defaultLocationSlug: String(row.defaultLocationSlug ?? ""),
    };
}
function locationDTO(row: Record<string, unknown>): Location {
    return {
        id: String(row._id),
        organizationId: String(row.organizationId),
        name: String(row.name),
        slug: String(row.slug),
        address: String(row.address),
        timezone: String(row.timezone),
        imageUrl: String(row.imageUrl),
    };
}
export async function getVisibleOrganizations(): Promise<Organization[]> {
    const user = await actor();
    if (user.accessLevel !== "super_admin" && !user.organizationId) return [];
    const rows = await OrganizationModel.find({
        status: "active",
        ...(user.accessLevel === "super_admin"
            ? {}
            : { _id: user.organizationId }),
    })
        .sort({ name: 1 })
        .lean();
    return rows.map(orgDTO);
}
export async function getOrganizationBySlug(
    slug: string,
): Promise<Organization | undefined> {
    const rows = await getVisibleOrganizations();
    return rows.find((row) => row.slug === slug);
}
export async function getLocationsByOrganization(
    organizationId: string,
): Promise<Location[]> {
    const user = await actor();
    const org = (await getVisibleOrganizations()).find(
        (row) => row.id === organizationId,
    );
    if (!org) return [];
    const rows = await LocationModel.find({
        organizationId,
        status: "active",
        ...(user.accessLevel === "super_admin"
            ? {}
            : { _id: { $in: user.locations } }),
    })
        .sort({ name: 1 })
        .lean();
    return rows.map(locationDTO);
}
export async function resolveTenantContext(
    organizationSlug: string,
    locationSlug: string,
): Promise<TenantContext | undefined> {
    const organization = await getOrganizationBySlug(organizationSlug);
    if (!organization) return undefined;
    const location = (await getLocationsByOrganization(organization.id)).find(
        (row) => row.slug === locationSlug,
    );
    return location ? { organization, location } : undefined;
}
