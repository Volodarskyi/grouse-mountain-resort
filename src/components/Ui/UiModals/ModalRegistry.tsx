"use client";

import dynamic from "next/dynamic";
import type { ComponentType, ReactNode } from "react";

import type {
    AiChatAssistantModalProps,
    ConfirmActionModalProps,
    IngredientSelectorModalProps,
    MenuItemDetailModalProps,
    ModalOptions,
    ModalPropsMap,
    ModalType,
    RecipeDetailModalProps,
    ShiftReportPreviewModalProps,
} from "@/store/reducers/modalStore";

type ModalDefinition<TModal extends ModalType> = {
    Component: ComponentType<ModalPropsMap[TModal]>;
    defaultOptions?: ModalOptions;
};

const RecipeDetail = dynamic<RecipeDetailModalProps>(
    () => import("./bodies/RecipeDetail"),
);
const AiChatAssistant = dynamic<AiChatAssistantModalProps>(
    () => import("./bodies/AiChatAssistant"),
);
const ShiftReportPreview = dynamic<ShiftReportPreviewModalProps>(
    () => import("./bodies/ShiftReportPreview"),
);
const ConfirmAction = dynamic<ConfirmActionModalProps>(
    () => import("./bodies/ConfirmAction"),
);
const MenuItemDetail = dynamic<MenuItemDetailModalProps>(
    () => import("./bodies/MenuItemDetail"),
);
const IngredientSelector = dynamic<IngredientSelectorModalProps>(
    () => import("./bodies/IngredientSelector"),
);
const TestModal = dynamic<ModalPropsMap["TEST_MODAL"]>(
    () => import("./bodies/TestModal"),
);

export const MODAL_REGISTRY = {
    STAFF_EDITOR: {
        Component: dynamic<ModalPropsMap["STAFF_EDITOR"]>(
            () => import("@/features/staff/components/StaffEditorModal"),
        ),
        defaultOptions: { width: 520, confirmForm: "staff-editor-form" },
    },
    MODULE_SETTINGS: {
        Component: dynamic<ModalPropsMap["MODULE_SETTINGS"]>(
            () =>
                import("@/features/module-settings/components/ModuleSettingsModal"),
        ),
        defaultOptions: { width: 520, confirmForm: "module-settings-form" },
    },
    ROLE_CATALOG: {
        Component: dynamic<ModalPropsMap["ROLE_CATALOG"]>(
            () => import("@/features/roles/components/RoleModal"),
        ),
        defaultOptions: { width: 520, confirmForm: "role-form" },
    },
    JOB_TITLE: {
        Component: dynamic<ModalPropsMap["JOB_TITLE"]>(
            () => import("@/features/job-titles/components/JobTitleModal"),
        ),
        defaultOptions: { width: 520, confirmForm: "job-title-form" },
    },
    DEPARTMENT_CATALOG: {
        Component: dynamic<ModalPropsMap["DEPARTMENT_CATALOG"]>(
            () =>
                import("@/features/department-catalog/components/DepartmentCatalogModal"),
        ),
        defaultOptions: { width: 520, confirmForm: "department-catalog-form" },
    },
    LOCATION_TYPE: {
        Component: dynamic<ModalPropsMap["LOCATION_TYPE"]>(
            () =>
                import("@/features/location-types/components/LocationTypeModal"),
        ),
        defaultOptions: { width: 520, confirmForm: "location-type-form" },
    },
    ORGANIZATION_TYPE: {
        Component: dynamic<ModalPropsMap["ORGANIZATION_TYPE"]>(
            () =>
                import("@/features/organization-types/components/OrganizationTypeModal"),
        ),
        defaultOptions: {
            width: 520,
            confirmForm: "organization-type-form",
        },
    },
    DELETE_ORGANIZATION: {
        Component: dynamic<ModalPropsMap["DELETE_ORGANIZATION"]>(
            () => import("@/features/owner/components/DeleteOrganizationModal"),
        ),
        defaultOptions: {
            width: 520,
            confirmForm: "delete-organization-form",
            className: "app-modal--delete-organization",
        },
    },
    CREATE_ORGANIZATION: {
        Component: dynamic<ModalPropsMap["CREATE_ORGANIZATION"]>(
            () => import("@/features/owner/components/CreateOrganizationModal"),
        ),
        defaultOptions: {
            width: 520,
            confirmForm: "create-organization-form",
            className: "app-modal--create-organization",
        },
    },
    RECIPE_VIDEO: {
        Component: dynamic<ModalPropsMap["RECIPE_VIDEO"]>(
            () => import("./bodies/RecipeVideo"),
        ),
        defaultOptions: { width: 900, hideConfirmButton: true },
    },
    RECIPE_DETAIL: {
        Component: RecipeDetail,
        defaultOptions: {
            title: "Recipe training",
            width: 720,
        },
    },
    AI_CHAT_ASSISTANT: {
        Component: AiChatAssistant,
        defaultOptions: {
            title: "AI assistant",
            width: 640,
        },
    },
    SHIFT_REPORT_PREVIEW: {
        Component: ShiftReportPreview,
        defaultOptions: {
            title: "Shift report preview",
            width: 600,
        },
    },
    CONFIRM_ACTION: {
        Component: ConfirmAction,
        defaultOptions: {
            title: "Confirm action",
            width: 480,
            confirmText: "Confirm",
            cancelText: "Cancel",
        },
    },
    MENU_ITEM_DETAIL: {
        Component: MenuItemDetail,
        defaultOptions: {
            title: "Menu item",
            width: 480,
            cancelText: "Cancel",
            confirmText: "Add To Order",
        },
    },
    INGREDIENT_SELECTOR: {
        Component: IngredientSelector,
        defaultOptions: {
            title: "Select ingredients",
            width: 680,
            cancelText: "Cancel",
            confirmText: "Select",
        },
    },
    TEST_MODAL: {
        Component: TestModal,
        defaultOptions: {
            title: "Test modal",
            width: 480,
        },
    },
} satisfies { [TModal in ModalType]: ModalDefinition<TModal> };

export function renderModalBody<TModal extends ModalType>(
    type: TModal,
    props: Partial<ModalPropsMap[ModalType]>,
): ReactNode {
    const Component = MODAL_REGISTRY[type].Component as ComponentType<
        ModalPropsMap[TModal]
    >;

    return <Component {...(props as ModalPropsMap[TModal])} />;
}
