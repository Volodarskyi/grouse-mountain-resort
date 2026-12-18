"use client";

import { Alert, Form, Input, Select } from "antd";
import { useRef, useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import type { Dictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";

type Labels = Dictionary["ownerSetup"];

export function OwnerSetupForm({
    labels,
    locale,
}: {
    labels: Labels;
    locale: Locale;
}) {
    const [form] = Form.useForm();
    const pending = useRef(false);
    const [sending, setSending] = useState(false);
    const [result, setResult] = useState<{
        type: "error" | "success";
        message: string;
    } | null>(null);

    async function submit(values: {
        key: string;
        email: string;
        firstName: string;
        secondName: string;
        jobTitle: string;
        accessLevel: string;
    }) {
        if (pending.current) return;
        pending.current = true;
        setSending(true);
        setResult(null);
        try {
            const { key, ...input } = values;
            const response = await fetch("/api/owner/invitation", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-email-test-key": key,
                },
                body: JSON.stringify({ ...input, locale }),
            });
            const data = await response.json();
            if (!response.ok) {
                setResult({
                    type: "error",
                    message:
                        labels.errors[data.error as keyof Labels["errors"]] ??
                        labels.errors.unavailable,
                });
            } else {
                form.setFieldValue("key", "");
                setResult({ type: "success", message: labels.sent });
            }
        } catch {
            setResult({ type: "error", message: labels.errors.unavailable });
        } finally {
            pending.current = false;
            setSending(false);
        }
    }

    const required = [
        { required: true, whitespace: true, message: labels.required },
    ];
    return (
        <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            onFinish={submit}
            disabled={sending}
            initialValues={{
                jobTitle: "owner",
                accessLevel: "super_admin",
            }}
        >
            <Form.Item name="key" label={labels.key} rules={required}>
                <Input.Password autoComplete="off" maxLength={256} />
            </Form.Item>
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
                <Input type="email" autoComplete="email" maxLength={254} />
            </Form.Item>
            <Form.Item
                name="firstName"
                label={labels.firstName}
                rules={required}
            >
                <Input autoComplete="given-name" maxLength={100} />
            </Form.Item>
            <Form.Item
                name="secondName"
                label={labels.secondName}
                rules={required}
            >
                <Input autoComplete="family-name" maxLength={100} />
            </Form.Item>
            <Form.Item name="jobTitle" label={labels.jobTitle} rules={required}>
                <Select options={[{ value: "owner", label: labels.owner }]} />
            </Form.Item>
            <Form.Item
                name="accessLevel"
                label={labels.accessLevel}
                rules={required}
            >
                <Select
                    options={[
                        { value: "super_admin", label: labels.superAdmin },
                    ]}
                />
            </Form.Item>
            {result && (
                <Alert
                    type={result.type}
                    title={result.message}
                    showIcon
                    role="status"
                />
            )}
            <UiButton type="submit" disabled={sending} aria-busy={sending}>
                {sending ? labels.sending : labels.create}
            </UiButton>
        </Form>
    );
}
