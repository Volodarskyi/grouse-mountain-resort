// Read compatibility for accounts created before the organization tree.
// New requests and writes use jobTitle and locationIds only.
export function userJobTitle(user: Record<string, unknown>): string {
    return String(user.jobTitle ?? user.role ?? "");
}

export function userLocationIds(user: Record<string, unknown>): string[] {
    return ((user.locationIds ?? user.locations ?? []) as unknown[]).map(
        String,
    );
}
