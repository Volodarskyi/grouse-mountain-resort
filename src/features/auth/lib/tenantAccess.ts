import { getCurrentUser, type AuthUser } from "./session";
import { InvitationError } from "./invitationHttp";
import Organization from "@/features/organizations/model/Organization";
import Location from "@/features/locations/model/Location";

export function canAccessLocation(
    user: AuthUser,
    organizationId: string,
    locationId: string,
) {
    return (
        user.accessLevel === "super_admin" ||
        (user.organizationId === organizationId &&
            user.locations.includes(locationId))
    );
}
export async function requireLocationAccess(
    organizationSlug: string,
    locationSlug: string,
) {
    const user = await getCurrentUser();
    if (!user) throw new InvitationError("unauthenticated", 401);
    const organization = await Organization.findOne({
        slug: organizationSlug,
        status: "active",
    }).lean();
    if (!organization) throw new InvitationError("notFound", 404);
    const location = await Location.findOne({
        slug: locationSlug,
        organizationId: organization._id,
        status: "active",
    }).lean();
    if (!location) throw new InvitationError("notFound", 404);
    if (
        !canAccessLocation(user, String(organization._id), String(location._id))
    )
        throw new InvitationError("forbidden", 403);
    return { organization, location, user };
}
export async function requireLocationAccessByIds(
    organizationId: string,
    locationId: string,
) {
    const user = await getCurrentUser();
    if (!user) throw new InvitationError("unauthenticated", 401);
    if (
        !/^[a-f0-9]{24}$/i.test(organizationId) ||
        !/^[a-f0-9]{24}$/i.test(locationId)
    )
        throw new InvitationError("invalid", 400);
    const organization = await Organization.findOne({
        _id: organizationId,
        status: "active",
    }).lean();
    const location = await Location.findOne({
        _id: locationId,
        organizationId,
        status: "active",
    }).lean();
    if (!organization || !location) throw new InvitationError("notFound", 404);
    if (!canAccessLocation(user, organizationId, locationId))
        throw new InvitationError("forbidden", 403);
}
