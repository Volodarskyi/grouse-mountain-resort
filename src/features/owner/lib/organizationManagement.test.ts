import { afterEach, describe, expect, it, vi } from "vitest";
import {
    organizationManagementData,
    organizationSummaries,
} from "./organizationManagement";
import type { OwnerData, UserRow } from "../model/ownerTypes";
import { GET } from "@/app/api/org/[organizationSlug]/management/route";
import OrganizationManagementPage from "@/app/owner/organizations/[organizationSlug]/page";
import { InvitationError } from "@/features/auth/lib/invitationHttp";

const m = vi.hoisted(() => ({ directory: vi.fn(), actor: vi.fn() }));
vi.mock("./ownerData", () => ({ getOwnerData: m.directory }));
vi.mock("@/features/auth/lib/session", () => ({ getCurrentUser: m.actor }));
vi.mock("@/features/owner/components/OrganizationManagement", () => ({
    OrganizationManagement: () => null,
}));
vi.mock("next/navigation", () => ({
    redirect: (url: string) => {
        throw new Error(`redirect:${url}`);
    },
    notFound: () => {
        throw new Error("notFound");
    },
}));

const employee = (id: string, organizationId: string): UserRow => ({
    id,
    organizationId,
    firstName: id,
    secondName: "Employee",
    email: `${id}@example.com`,
    jobTitle: "Accountant",
    accessLevel: "employee",
    departmentId: "",
    managerId: "",
    groupIds: [],
    locationIds: [],
    status: "pending",
    isOwner: false,
});
const data: OwnerData = {
    canManageStructure: true,
    organizations: [
        {
            id: "a",
            name: "Resort A",
            slug: "resort-a",
            status: "active",
            defaultLocationSlug: "",
        },
        {
            id: "b",
            name: "Resort B",
            slug: "resort-b",
            status: "inactive",
            defaultLocationSlug: "",
        },
        {
            id: "empty",
            name: "Empty",
            slug: "empty",
            status: "active",
            defaultLocationSlug: "",
        },
    ],
    users: [
        employee("one", "a"),
        employee("two", "a"),
        employee("three", "b"),
        {
            ...employee("owner", "a"),
            isOwner: true,
            accessLevel: "super_admin",
        },
    ],
    departments: [
        { id: "da", organizationId: "a", name: "Accounting" },
        { id: "db", organizationId: "b", name: "F&B" },
    ],
    groups: [
        { id: "ga", organizationId: "a", name: "Payroll" },
        { id: "gb", organizationId: "b", name: "Kitchen" },
    ],
    locations: [
        { id: "la", organizationId: "a", name: "Cafe", slug: "cafe" },
        { id: "lb", organizationId: "b", name: "Bar", slug: "bar" },
    ],
};
afterEach(() => vi.resetAllMocks());

describe("organization management navigation", () => {
    it("counts employees, departments and locations per organization, excluding owner and including empty organizations", () => {
        expect(
            organizationSummaries(data).map(
                ({ employeeCount, departmentCount, locationCount }) => [
                    employeeCount,
                    departmentCount,
                    locationCount,
                ],
            ),
        ).toEqual([
            [2, 1, 1],
            [1, 1, 1],
            [0, 0, 0],
        ]);
    });
    it("returns only the selected organization's directory and keeps inactive organizations manageable", () => {
        const result = organizationManagementData(data, "resort-b")!;
        expect(result.organizations.map((org) => org.id)).toEqual(["b"]);
        expect(result.users.map((user) => user.id)).toEqual(["three"]);
        expect(result.departments.map((item) => item.id)).toEqual(["db"]);
        expect(result.groups.map((item) => item.id)).toEqual(["gb"]);
        expect(result.locations.map((item) => item.id)).toEqual(["lb"]);
        expect(organizationManagementData(data, "missing")).toBeUndefined();
        expect(data.users).toHaveLength(4);
    });
    it("refreshes only the selected organization and returns 404 for an unknown slug", async () => {
        m.directory.mockResolvedValue(data);
        const request = new Request(
            "https://app.example.com/api/org/resort-a/management",
        );
        const response = await GET(request, {
            params: Promise.resolve({ organizationSlug: "resort-a" }),
        });
        expect(response.status).toBe(200);
        expect(
            (await response.json()).users.map((user: UserRow) => user.id),
        ).toEqual(["one", "two"]);
        expect(
            (
                await GET(request, {
                    params: Promise.resolve({ organizationSlug: "missing" }),
                })
            ).status,
        ).toBe(404);
    });
    it("preserves API authentication and authorization", async () => {
        for (const status of [401, 403]) {
            m.directory.mockRejectedValue(
                new InvitationError("forbidden", status),
            );
            expect(
                (
                    await GET(new Request("https://app.example.com/api"), {
                        params: Promise.resolve({
                            organizationSlug: "resort-a",
                        }),
                    })
                ).status,
            ).toBe(status);
        }
    });
    it("redirects anonymous visitors and employees before loading directory data", async () => {
        const props = {
            params: Promise.resolve({ organizationSlug: "resort-a" }),
            searchParams: Promise.resolve({ lang: "fr" }),
        };
        m.actor.mockResolvedValue(null);
        await expect(OrganizationManagementPage(props)).rejects.toThrow(
            "redirect:/login?lang=fr",
        );
        m.actor.mockResolvedValue({ accessLevel: "employee" });
        await expect(OrganizationManagementPage(props)).rejects.toThrow(
            "redirect:/dashboard?lang=fr",
        );
        expect(m.directory).not.toHaveBeenCalled();
    });
    it("loads a direct management URL and rejects an unknown organization", async () => {
        m.actor.mockResolvedValue({ id: "owner", accessLevel: "super_admin" });
        m.directory.mockResolvedValue(data);
        const props = {
            params: Promise.resolve({ organizationSlug: "resort-a" }),
            searchParams: Promise.resolve({}),
        };
        const page = await OrganizationManagementPage(props);
        expect(
            page.props.initialData.users.map((user: UserRow) => user.id),
        ).toEqual(["one", "two"]);
        await expect(
            OrganizationManagementPage({
                ...props,
                params: Promise.resolve({ organizationSlug: "missing" }),
            }),
        ).rejects.toThrow("notFound");
    });
});
