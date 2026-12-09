const en = {
    recipes: {
        title: "Recipes",
        search: "Search by dish name",
        add: "Add recipe",
        all: "All",
        groups: "Recipe groups",
        ungrouped: "Ungrouped",
        results: "Recipes found",
        empty: "No recipes yet",
        emptyHint: "Add the first recipe for this location.",
        noResults: "No recipes match your search",
        noResultsHint: "Try another name or choose a different group.",
        reset: "Reset search and filters",
        back: "Back to recipes",
        ingredients: "Ingredients",
        steps: "Preparation",
        video: "Watch video",
        noVideo: "No video available",
        close: "Close",
        name: "Dish name",
        group: "Group",
        groupHint: "Select a group",
        groupCreationRestricted:
            "Only the application owner or administrator can add groups. Select an existing group.",
        noRecipeGroups:
            "No groups available. Contact the application owner or administrator.",
        newGroupName: "New group name",
        addGroup: "Add group",
        photo: "Dish photo (optional)",
        stepPhoto: "Step photo (optional)",
        uploadPhoto: "Upload photo",
        uploadingPhoto: "Uploading…",
        replacePhoto: "Replace photo",
        removePhoto: "Remove photo",
        photoPreview: "Photo preview",
        photoRequirements: "JPG, PNG or WebP, up to 5 MB.",
        photoUploadError: "Unable to upload photo. Please try again.",
        photoStorageUnavailable:
            "Photo uploads are currently unavailable. You can save the recipe without photos.",
        photoHint: "Use an HTTPS image URL or a local /assets/ path.",
        videoUrl: "YouTube link (optional)",
        ingredient: "Ingredient",
        quantity: "Quantity",
        unit: "Unit",
        unitLabels: {
            each: "each",
            g: "g",
            kg: "kg",
            oz: "oz",
            lb: "lb",
            ml: "ml",
            l: "L",
            tsp: "tsp",
            tbsp: "tbsp",
            cup: "cup",
            "fl oz": "fl oz",
            pt: "pt",
            qt: "qt",
            gal: "gal",
        },
        unitHint: "g, ml, pcs…",
        addIngredient: "Add ingredient",
        addStep: "Add step",
        remove: "Remove",
        step: "Step",
        description: "Preparation instructions",
        save: "Save recipe",
        saving: "Saving…",
        saveError: "Unable to save recipe. Please try again.",
        invalid:
            "Check the recipe: add a name, group, ingredients with positive quantities and units, and at least one preparation step. Photo URLs must use HTTPS or /assets/; video must be a valid YouTube link.",
        unavailable:
            "Recipes are unavailable. Check the database connection and try again.",
        notSeeded: "This location has not been added to the database yet.",
        noIngredients: "Ingredients have not been added yet.",
        noSteps: "Preparation steps have not been added yet.",
        unknownIngredient: "Unknown ingredient",
    },
    common: {
        appName: "Nesto Mortgage",
        loading: "Loading...",
        error: "Something went wrong",
        save: "Save",
        cancel: "Cancel",
    },

    navigation: {
        applications: "Applications",
    },

    products: {
        bestFixed: "Best fixed",
        bestVariable: "Best variable",
        selectProduct: "Select this product",
        creating: "Creating...",
        errorTitle: "Unable to load products",
        errorText: "Please try again.",
        retry: "Retry",
    },

    home: {
        title: "Find your best mortgage rate",
        subtitle: "Choose the best product and start your application.",
    },

    applicationForm: {
        title: "Main applicant information",

        firstName: "First name",
        lastName: "Last name",
        email: "Email",
        phone: "Phone",

        firstNamePlaceholder: "Enter first name",
        lastNamePlaceholder: "Enter last name",
        emailPlaceholder: "Enter email",
        phonePlaceholder: "Enter phone number",

        save: "Save",
        saved: "Application saved successfully",
        saveError: "Unable to save application",
    },

    validation: {
        firstNameRequired: "First name is required",
        lastNameRequired: "Last name is required",
        invalidEmail: "Enter a valid email",
        invalidPhone: "Enter a valid phone number",
    },

    applications: {
        title: "Applications",
        results: "applications found",
        errorTitle: "Unable to load applications",

        table: {
            name: "Name",
            email: "Email",
            phone: "Phone",
            product: "Product",
            edit: "Edit",
        },
    },
};

export default en;
