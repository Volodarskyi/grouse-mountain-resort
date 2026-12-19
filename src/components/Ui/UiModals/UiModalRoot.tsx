"use client";

import { Modal } from "antd";
import { observer } from "mobx-react-lite";
import { UiButtonContent } from "@/components/Ui/UiLoading/UiButtonContent";
import { formatButtonLabel } from "@/components/Ui/UiButton/formatButtonLabel";

import { useStores } from "@/store/hooks/useStores";

import { MODAL_REGISTRY, renderModalBody } from "./ModalRegistry";
import "./UiModalRoot.Styles.scss";

const UiModalRoot = observer(() => {
    const {
        modalStore: {
            activeModal,
            modalProps,
            modalOptions,
            closeModal,
            isOpen,
        },
    } = useStores();

    if (!activeModal) {
        return null;
    }

    const modalDefinition = MODAL_REGISTRY[activeModal];
    const options = {
        ...modalDefinition.defaultOptions,
        ...modalOptions,
    };

    const handleCancel = () => {
        if (options.cancelDisabled || options.confirmLoading) return;
        options.onCancel?.();
        closeModal();
    };

    const handleConfirm = () => {
        if (options.confirmDisabled || options.confirmLoading) return;
        options.onConfirm?.();
        closeModal();
    };

    return (
        <Modal
            open={isOpen}
            onCancel={handleCancel}
            footer={null}
            destroyOnHidden
            centered={options.centered ?? true}
            closable={false}
            mask={{ closable: options.maskClosable ?? true }}
            keyboard={options.keyboard ?? true}
            title={null}
            width={options.width ?? 520}
            className={`app-modal ${options.className ?? ""}`.trim()}
        >
            <div className="app-modal__shell">
                <div className="app-modal__header">
                    <h2 className="app-modal__title">{options.title}</h2>
                </div>
                <div className="app-modal__body">
                    {renderModalBody(activeModal, modalProps)}
                </div>
                <footer className="app-modal__footer">
                    <button
                        type="button"
                        className="app-modal__button app-modal__button--secondary"
                        onClick={handleCancel}
                        disabled={options.cancelDisabled}
                    >
                        {formatButtonLabel(options.cancelText ?? "Cancel")}
                    </button>
                    {!options.hideConfirmButton && (
                        <button
                            type={options.confirmForm ? "submit" : "button"}
                            form={options.confirmForm}
                            disabled={
                                options.confirmDisabled ||
                                options.confirmLoading
                            }
                            aria-busy={options.confirmLoading || undefined}
                            className={`app-modal__button${options.confirmLoading ? " ui-button-loading" : ""}`}
                            onClick={
                                options.confirmForm ? undefined : handleConfirm
                            }
                        >
                            <UiButtonContent loading={options.confirmLoading}>
                                {formatButtonLabel(
                                    options.confirmText ?? "Confirm",
                                )}
                            </UiButtonContent>
                        </button>
                    )}
                </footer>
            </div>
        </Modal>
    );
});

export default UiModalRoot;
