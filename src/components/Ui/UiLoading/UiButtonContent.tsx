import type { ReactNode } from "react";
import { UiSpinner } from "@/components/Ui/UiLoading/UiSpinner";

/** Keeps the original content's space and accessible name while loading. */
export function UiButtonContent({
    loading,
    children,
}: {
    loading?: boolean;
    children: ReactNode;
}) {
    if (!loading) return children;
    return (
        <>
            <span className="ui-button-loading__content">{children}</span>
            <span className="ui-button-loading__indicator" aria-hidden="true">
                <UiSpinner />
            </span>
        </>
    );
}
