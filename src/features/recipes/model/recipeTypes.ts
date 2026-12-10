export type RecipeRecord = {
    code: string;
    name: string;
    groupName: string;
    imageUrl: string;
    videoUrl: string;
    ingredients: Array<{
        ingredientCode: string;
        quantity: number;
        unit: string;
    }>;
    steps: Array<{
        stepNumber: number;
        description: string;
        imageUrl: string;
        durationSeconds: number;
    }>;
};

export type RecipeRouteParams = {
    organizationSlug: string;
    locationSlug: string;
};
