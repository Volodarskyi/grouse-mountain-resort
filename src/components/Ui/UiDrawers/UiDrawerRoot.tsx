"use client";

import { Drawer } from "antd";
import { observer } from "mobx-react-lite";

import { useStores } from "@/store/hooks/useStores";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { getDictionary } from "@/i18n/getDictionary";

import { DRAWER_REGISTRY, renderDrawerBody } from "./DrawerRegistry";
import "./UiDrawerRoot.Styles.scss";

const UiDrawerRoot = observer(() => {
    const {
        drawerStore: {
            activeDrawer,
            closeDrawer,
            drawerOptions,
            drawerProps,
            isOpen,
        },
    } = useStores();

    if (!activeDrawer) {
        return null;
    }

    const drawerDefinition = DRAWER_REGISTRY[activeDrawer];
    const options = {
        ...drawerDefinition.defaultOptions,
        ...drawerOptions,
    };
    const isMenuDrawer =
        activeDrawer === "HEADER_MENU" || activeDrawer === "ORDER_NAV";
    const locale =
        "locale" in drawerProps ? (drawerProps.locale ?? "en") : "en";

    function handleClose() {
        options.onClose?.();
        closeDrawer();
    }

    return (
        <Drawer
            open={isOpen}
            onClose={handleClose}
            placement={options.placement ?? "right"}
            title={options.title}
            size={options.size}
            closable={
                options.closable === false
                    ? false
                    : isMenuDrawer
                      ? {
                            "aria-label":
                                getDictionary(locale).headerMenu.closeMenu,
                        }
                      : (options.closable ?? true)
            }
            closeIcon={
                isMenuDrawer ? (
                    <UiIcon src="/assets/icons/icon-arrow-right.svg" />
                ) : undefined
            }
            maskClosable={options.maskClosable ?? true}
            destroyOnHidden
            classNames={{
                wrapper:
                    activeDrawer === "HEADER_MENU" ||
                    activeDrawer === "ORDER_NAV"
                        ? "app-drawer__menu-wrapper"
                        : undefined,
                section:
                    activeDrawer === "HEADER_MENU" ||
                    activeDrawer === "ORDER_NAV"
                        ? "app-drawer__menu-surface"
                        : undefined,
            }}
            className={`app-drawer ${activeDrawer === "HEADER_MENU" || activeDrawer === "ORDER_NAV" ? "app-drawer--menu" : ""} ${options.className ?? ""}`.trim()}
        >
            {renderDrawerBody(activeDrawer, drawerProps)}
        </Drawer>
    );
});

export default UiDrawerRoot;
