import type { RoleRow } from "@/features/roles/model/roleTypes";
import type { ModuleSettingsRow } from "@/features/module-settings/model/moduleSettingsTypes";
import type { DepartmentCatalogRow } from "@/features/department-catalog/model/departmentCatalogTypes";
import type { LocationTypeRow } from "@/features/location-types/model/locationTypeTypes";
import { makeAutoObservable } from "mobx";
import type { Locale } from "@/i18n/config";
import type { OrganizationRow } from "@/features/owner/model/ownerTypes";
import type { OrganizationTypeRow } from "@/features/organization-types/model/organizationTypeTypes";
import type { JobTitleRow } from "@/features/job-titles/model/jobTitleTypes";

export type ModalType =
    | "STAFF_EDITOR"
    | "MODULE_SETTINGS"
    | "ROLE_CATALOG"
    | "JOB_TITLE"
    | "DEPARTMENT_CATALOG"
    | "LOCATION_TYPE"
    | "ORGANIZATION_TYPE"
    | "RECIPE_VIDEO"
    | "RECIPE_DETAIL"
    | "AI_CHAT_ASSISTANT"
    | "SHIFT_REPORT_PREVIEW"
    | "CONFIRM_ACTION"
    | "MENU_ITEM_DETAIL"
    | "INGREDIENT_SELECTOR"
    | "CREATE_ORGANIZATION"
    | "DELETE_ORGANIZATION"
    | "TEST_MODAL";

export type RecipeDetailModalProps = {
    recipeId: string;
    recipeName: string;
    description?: string;
};

export type AiChatAssistantModalProps = {
    context?: string;
    initialMessage?: string;
};

export type ShiftReportPreviewModalProps = {
    reportId: string;
    aiErrors: string[];
};

export type TestModalProps = {
    message: string;
    openedFrom: string;
};

export type ConfirmActionModalProps = {
    message: string;
    customerNameLabel?: string;
    details?: string;
    initialNotes?: string;
    notesLabel?: string;
    onCustomerNameChange?: (customerName: string) => void;
    onNotesChange?: (notes: string) => void;
    summaryItems?: Array<{
        label: string;
        value: string;
    }>;
};

export type MenuItemDetailModalProps = {
    addOnIngredients: Array<{
        code: string;
        imgUrl: string;
        name: string;
    }>;
    calories: number;
    description: string;
    imageUrl: string;
    includedIngredients: Array<{
        code: string;
        imgUrl: string;
        name: string;
    }>;
    initialCustomization?: MenuItemCustomization;
    isModifiable: boolean;
    name: string;
    onCustomizationChange?: (customization: MenuItemCustomization) => void;
    price: number;
};

export type MenuItemCustomization = {
    addOnIngredientCounts: Record<string, number>;
    includedIngredientCounts: Record<string, number>;
    quantity: number;
};

export type IngredientSelectorModalProps = {
    ingredients: Array<{
        code: string;
        imgUrl: string;
        name: string;
    }>;
    selectedCodes: string[];
    onSelectionChange: (selectedCodes: string[]) => void;
};

export type ModalPropsMap = {
    STAFF_EDITOR: {
        locale: Locale;
        data: import("@/features/staff/model/staffTypes").StaffData;
        kind: "department" | "employee" | "deleteDepartment" | "deleteEmployee";
        recordId?: string;
        parentId?: string;
        onSaved: (
            data: import("@/features/staff/model/staffTypes").StaffData,
        ) => void;
    };
    MODULE_SETTINGS: {
        locale: Locale;
        module: ModuleSettingsRow;
        locationTypes: LocationTypeRow[];
        departments: DepartmentCatalogRow[];
        onSaved: (row: ModuleSettingsRow) => void;
    };
    ROLE_CATALOG: {
        locale: Locale;
        action: "create" | "edit" | "delete";
        role?: RoleRow;
        onSaved: (row: RoleRow | null) => void;
    };
    JOB_TITLE: {
        locale: Locale;
        action: "create" | "edit" | "delete";
        jobTitle?: JobTitleRow;
        onSaved: (row: JobTitleRow | null) => void;
    };
    DEPARTMENT_CATALOG: {
        locale: Locale;
        action: "create" | "edit" | "delete";
        department?: DepartmentCatalogRow;
        rows: DepartmentCatalogRow[];
        onSaved: (row: DepartmentCatalogRow | null) => void;
    };
    LOCATION_TYPE: {
        locale: Locale;
        action: "create" | "edit" | "delete";
        locationType?: LocationTypeRow;
        onSaved: (row: LocationTypeRow | null) => void;
    };
    ORGANIZATION_TYPE: {
        locale: Locale;
        action: "create" | "edit" | "delete";
        organizationType?: OrganizationTypeRow;
        onSaved: (row: OrganizationTypeRow | null) => void;
    };
    DELETE_ORGANIZATION: {
        locale: Locale;
        organization: OrganizationRow;
        onChanged: (result: "inactive" | "deleted") => void | Promise<void>;
    };
    CREATE_ORGANIZATION: {
        locale: Locale;
        organization?: OrganizationRow;
        onCreated: () => void | Promise<void>;
    };
    RECIPE_VIDEO: { videoUrl: string; title: string };
    RECIPE_DETAIL: RecipeDetailModalProps;
    AI_CHAT_ASSISTANT: AiChatAssistantModalProps;
    SHIFT_REPORT_PREVIEW: ShiftReportPreviewModalProps;
    CONFIRM_ACTION: ConfirmActionModalProps;
    MENU_ITEM_DETAIL: MenuItemDetailModalProps;
    INGREDIENT_SELECTOR: IngredientSelectorModalProps;
    TEST_MODAL: TestModalProps;
};

export type ModalOptions = {
    confirmLoading?: boolean;
    confirmForm?: string;
    confirmDisabled?: boolean;
    cancelDisabled?: boolean;
    hideConfirmButton?: boolean;
    title?: string;
    width?: number | string;
    centered?: boolean;
    closable?: boolean;
    maskClosable?: boolean;
    keyboard?: boolean;
    className?: string;
    cancelText?: string;
    confirmText?: string;
    onCancel?: () => void;
    onConfirm?: () => void;
};

class ModalStore {
    activeModal: ModalType | null = null;
    modalProps: Partial<ModalPropsMap[ModalType]> = {};
    modalOptions: ModalOptions = {};

    constructor() {
        makeAutoObservable(this, {}, { autoBind: true });
    }

    get isOpen() {
        return this.activeModal !== null;
    }

    openModal<TModal extends ModalType>(
        type: TModal,
        props: ModalPropsMap[TModal],
        options: ModalOptions = {},
    ) {
        this.activeModal = type;
        this.modalProps = props;
        this.modalOptions = options;
    }

    closeModal() {
        this.activeModal = null;
        this.modalProps = {};
        this.modalOptions = {};
    }

    setModalOptions(options: Partial<ModalOptions>) {
        this.modalOptions = { ...this.modalOptions, ...options };
    }

    setModalProps<TModal extends ModalType>(
        props: Partial<ModalPropsMap[TModal]>,
    ) {
        this.modalProps = {
            ...this.modalProps,
            ...props,
        };
    }
}

const modalStore = new ModalStore();

export default modalStore;
