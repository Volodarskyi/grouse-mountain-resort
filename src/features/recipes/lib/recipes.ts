import { randomUUID } from "node:crypto";
import { connectToMongoDB } from "@/lib/mongodb";
import OrganizationModel from "@/features/organizations/model/Organization";
import LocationModel from "@/features/locations/model/Location";
import RecipeModel from "../model/Recipe";
import type { RecipeRecord } from "../model/recipeTypes";
import { recipeInputSchema } from "./recipeUtils";
import { resolveExistingRecipeGroup } from "./recipeGroups";
import { getMenuGroups } from "@/features/menu/lib/menuGroups";

export async function getRecipeScope(
    organizationSlug: string,
    locationSlug: string,
) {
    await connectToMongoDB();
    const organization = await OrganizationModel.findOne({
        slug: organizationSlug,
    }).lean();
    if (!organization) return null;
    const location = await LocationModel.findOne({
        organizationId: organization._id,
        slug: locationSlug,
    }).lean();
    return location
        ? { organizationId: organization._id, locationId: location._id }
        : null;
}

export async function getRecipeGroupNames(
    organizationSlug: string,
    locationSlug: string,
): Promise<string[]> {
    const scope = await getRecipeScope(organizationSlug, locationSlug);
    if (!scope) return [];
    const groups = await getMenuGroups(
        scope.organizationId.toString(),
        scope.locationId.toString(),
    );
    return groups.map((group) => group.name);
}

export async function getRecipes(
    organizationSlug: string,
    locationSlug: string,
): Promise<RecipeRecord[] | null> {
    const scope = await getRecipeScope(organizationSlug, locationSlug);
    if (!scope) return null;
    const records = await RecipeModel.find({
        organizationId: scope.organizationId,
        locationIds: scope.locationId,
    })
        .sort({ name: 1 })
        .lean();
    return records.map((record) => ({
        code: record.code,
        name: record.name,
        groupName: record.groupName ?? "",
        imageUrl: record.imageUrl ?? "",
        videoUrl: record.videoUrl ?? "",
        ingredients: (record.ingredients ?? []).map(
            (item: RecipeRecord["ingredients"][number]) => ({
                ingredientCode: item.ingredientCode,
                quantity: item.quantity,
                unit: item.unit ?? "",
            }),
        ),
        steps: (record.steps ?? [])
            .map((step: RecipeRecord["steps"][number]) => ({
                stepNumber: step.stepNumber,
                description: step.description,
                imageUrl: step.imageUrl ?? "",
                durationSeconds: step.durationSeconds ?? 0,
            }))
            .sort(
                (
                    a: RecipeRecord["steps"][number],
                    b: RecipeRecord["steps"][number],
                ) => a.stepNumber - b.stepNumber,
            ),
    }));
}

export async function createRecipe(
    organizationSlug: string,
    locationSlug: string,
    input: unknown,
) {
    const parsed = recipeInputSchema.parse(input);
    const scope = await getRecipeScope(organizationSlug, locationSlug);
    if (!scope) return null;
    const menuGroups = await getMenuGroups(
        scope.organizationId.toString(),
        scope.locationId.toString(),
    );
    const groupName = resolveExistingRecipeGroup(
        parsed.groupName,
        menuGroups.map((group) => group.name),
    );
    const slug =
        parsed.name
            .normalize("NFKD")
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 70) || "recipe";
    const code = `${slug}-${randomUUID().slice(0, 8)}`;
    await RecipeModel.create({
        ...parsed,
        groupName,
        code,
        organizationId: scope.organizationId,
        locationIds: [scope.locationId],
        steps: parsed.steps.map((step, index) => ({
            ...step,
            stepNumber: index + 1,
        })),
    });
    return { code };
}
