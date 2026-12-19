"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { observer } from "mobx-react-lite";
import { useStores } from "@/store/hooks/useStores";
import { UiSpinner } from "@/components/Ui/UiLoading/UiSpinner";

export function UiGlobalLoader({ label }: { label: string }) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        // Avoid a flashing overlay for requests that finish immediately.
        const timer = window.setTimeout(() => setVisible(true), 200);
        return () => window.clearTimeout(timer);
    }, []);

    useLayoutEffect(() => {
        if (!visible) return;
        const dialog = dialogRef.current!;
        // Ant Design owns body scroll locks; keep this lock independent.
        const scrollRoot = document.documentElement;
        const previousOverflow = scrollRoot.style.overflow;
        dialog.showModal();
        scrollRoot.style.overflow = "hidden";
        return () => {
            dialog.close();
            scrollRoot.style.overflow = previousOverflow;
        };
    }, [visible]);

    return (
        <dialog
            ref={dialogRef}
            className="ui-global-loader"
            aria-label={label}
            onCancel={(event) => event.preventDefault()}
        >
            <div
                className="ui-global-loader__status"
                role="status"
                aria-live="polite"
            >
                <UiSpinner />
                <p>{label}</p>
            </div>
        </dialog>
    );
}

export const UiGlobalLoaderRoot = observer(function UiGlobalLoaderRoot() {
    const { loadingStore } = useStores();
    return loadingStore.isLoading ? (
        <UiGlobalLoader label={loadingStore.label} />
    ) : null;
});
