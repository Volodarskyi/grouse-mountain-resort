import type { ReactNode } from "react";

import "./Footer.Styles.scss";

type FooterProps = {
    children: ReactNode;
    position?: "flow" | "fixed" | "sticky";
    className?: string;
};

// Callers own the actions; this component owns sizing and the bottom safe area.
export function Footer({
    children,
    position = "flow",
    className = "",
}: FooterProps) {
    return (
        <>
            {position === "fixed" && (
                <div className="app-footer__spacer" aria-hidden="true" />
            )}
            <footer
                className={`app-footer app-footer--${position} ${className}`.trim()}
            >
                <div className="app-footer__actions">{children}</div>
            </footer>
        </>
    );
}
