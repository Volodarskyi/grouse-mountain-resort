"use client";

import { Alert, Form, Input, Typography } from "antd";
import { useRef, useState } from "react";

import { UiButton } from "@/components/Ui/UiButton/UiButton";
import type { Dictionary } from "@/i18n/getDictionary";

export function DevEmailPanel({
    labels,
    requiresKey,
}: {
    labels: Dictionary["devEmail"];
    requiresKey: boolean;
}) {
    const [sending, setSending] = useState(false);
    const pending = useRef(false);
    const [result, setResult] = useState<{
        type: "success" | "error";
        message: string;
    } | null>(null);

    async function submit(values: { to: string; text: string; key?: string }) {
        if (pending.current) return;
        pending.current = true;
        setSending(true);
        setResult(null);
        try {
            const response = await fetch("/api/dev/email", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(requiresKey
                        ? { "x-email-test-key": values.key ?? "" }
                        : {}),
                },
                body: JSON.stringify({ to: values.to, text: values.text }),
            });
            const data = await response.json();
            if (!response.ok) {
                const code = data.error as keyof typeof labels.errors;
                setResult({
                    type: "error",
                    message: labels.errors[code] ?? labels.errors.sendFailed,
                });
                return;
            }
            setResult({ type: "success", message: labels.success });
        } catch {
            setResult({ type: "error", message: labels.errors.sendFailed });
        } finally {
            pending.current = false;
            setSending(false);
        }
    }

    return (
        <section className="dev-section">
            <Typography.Title level={2}>{labels.title}</Typography.Title>
            <p>{labels.description}</p>
            <Form
                layout="vertical"
                onFinish={submit}
                requiredMark={false}
                disabled={sending}
            >
                <Form.Item
                    label={labels.to}
                    name="to"
                    rules={[
                        {
                            required: true,
                            whitespace: true,
                            message: labels.invalidEmail,
                        },
                        { type: "email", message: labels.invalidEmail },
                    ]}
                >
                    <Input type="email" autoComplete="email" maxLength={254} />
                </Form.Item>
                <Form.Item
                    label={labels.text}
                    name="text"
                    rules={[
                        {
                            required: true,
                            whitespace: true,
                            message: labels.requiredText,
                        },
                    ]}
                >
                    <Input.TextArea rows={5} maxLength={10_000} showCount />
                </Form.Item>
                {requiresKey && (
                    <Form.Item
                        label={labels.key}
                        name="key"
                        rules={[
                            { required: true, message: labels.requiredKey },
                        ]}
                    >
                        <Input.Password autoComplete="off" maxLength={256} />
                    </Form.Item>
                )}
                {result && (
                    <Alert
                        className="dev-email-result"
                        type={result.type}
                        title={result.message}
                        showIcon
                        role="status"
                    />
                )}
                <UiButton type="submit" disabled={sending} aria-busy={sending}>
                    {sending ? labels.sending : labels.submit}
                </UiButton>
            </Form>
        </section>
    );
}
