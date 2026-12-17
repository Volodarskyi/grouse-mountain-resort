"use client";
import { Alert, Form, Input } from "antd";
import { useRef, useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";

export function LoginForm({
    labels,
    locale,
}: {
    labels: Dictionary["ownerDashboard"];
    locale: Locale;
}) {
    const pending = useRef(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    async function submit(values: { email: string; password: string }) {
        if (pending.current) return;
        pending.current = true;
        setBusy(true);
        setError("");
        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values),
            });
            const result = await response.json();
            if (!response.ok) {
                setError(
                    labels.errors[result.error as keyof typeof labels.errors] ??
                        labels.errors.unavailable,
                );
                return;
            }
            window.location.replace(`/dashboard?lang=${locale}`);
        } catch {
            setError(labels.errors.unavailable);
        } finally {
            pending.current = false;
            setBusy(false);
        }
    }
    return (
        <Form
            layout="vertical"
            requiredMark={false}
            onFinish={submit}
            disabled={busy}
        >
            <Form.Item
                name="email"
                label={labels.email}
                rules={[
                    {
                        required: true,
                        type: "email",
                        message: labels.invalidEmail,
                    },
                ]}
                normalize={(value: string) => value.trim()}
            >
                <Input type="email" autoComplete="username" maxLength={254} />
            </Form.Item>
            <Form.Item
                name="password"
                label={labels.password}
                rules={[{ required: true, message: labels.required }]}
            >
                <Input.Password
                    autoComplete="current-password"
                    maxLength={72}
                />
            </Form.Item>
            {error && (
                <Alert type="error" title={error} role="alert" showIcon />
            )}
            <UiButton type="submit" disabled={busy} aria-busy={busy}>
                {busy ? labels.signingIn : labels.signIn}
            </UiButton>
        </Form>
    );
}
