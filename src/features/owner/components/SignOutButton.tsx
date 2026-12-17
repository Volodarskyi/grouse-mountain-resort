"use client";
import { useState } from "react";
import { Alert } from "antd";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
export function SignOutButton({
    label,
    errorLabel,
    locale,
}: {
    label: string;
    errorLabel: string;
    locale: string;
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(false);
    async function logout() {
        if (busy) return;
        setBusy(true);
        setError(false);
        try {
            const response = await fetch("/api/auth/logout", {
                method: "POST",
            });
            if (!response.ok) throw new Error();
            window.location.replace(`/login?lang=${locale}`);
        } catch {
            setError(true);
            setBusy(false);
        }
    }
    return (
        <div>
            {error && <Alert type="error" title={errorLabel} role="alert" />}
            <UiButton disabled={busy} onClick={() => void logout()}>
                {label}
            </UiButton>
        </div>
    );
}
