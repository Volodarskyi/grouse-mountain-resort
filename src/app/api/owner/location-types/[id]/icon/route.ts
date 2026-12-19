import { getLocationTypeIcon } from "@/features/location-types/lib/locationTypeData";
import { ownerFailure } from "@/features/owner/lib/ownerHttp";

export async function GET(
    _request: Request,
    context: { params: Promise<{ id: string }> },
) {
    try {
        const svg = await getLocationTypeIcon((await context.params).id);
        return new Response(svg, {
            headers: {
                "Content-Type": "image/svg+xml; charset=utf-8",
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff",
                "Content-Security-Policy":
                    "sandbox; default-src 'none'; style-src 'unsafe-inline'",
            },
        });
    } catch (error) {
        return ownerFailure(error);
    }
}
