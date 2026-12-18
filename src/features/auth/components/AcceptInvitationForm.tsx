"use client";

import { Alert, Form, Input } from "antd";
import { useEffect, useRef, useState } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import type { Dictionary } from "@/i18n/getDictionary";
import {
    invitationAcceptSchema,
    invitationTokenSchema,
} from "../lib/invitationValidation";

type Profile = {
    email: string;
    firstName: string;
    secondName: string;
    jobTitle: string;
    accessLevel: string;
};
type Labels = Dictionary["ownerSetup"];

export function AcceptInvitationForm({ labels }: { labels: Labels }) {
    const [form] = Form.useForm();
    const token = useRef("");
    const pending = useRef(false);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activated, setActivated] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        // Fragment tokens are never sent in page URLs, server logs or Referer headers.
        if (!token.current) {
            token.current = window.location.hash.slice(1);
            window.history.replaceState(
                window.history.state,
                "",
                window.location.pathname + window.location.search,
            );
        }
        if (!invitationTokenSchema.safeParse(token.current).success) {
            setError(labels.errors.expired);
            setLoading(false);
            return;
        }
        const controller = new AbortController();
        async function load() {
            try {
                const response = await fetch("/api/auth/invitation/preview", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ token: token.current }),
                    signal: controller.signal,
                });
                const data = await response.json();
                if (!response.ok) {
                    setError(
                        labels.errors[data.error as keyof Labels["errors"]] ??
                            labels.errors.unavailable,
                    );
                } else {
                    setProfile(data);
                }
            } catch {
                if (!controller.signal.aborted)
                    setError(labels.errors.unavailable);
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }
        void load();
        return () => controller.abort();
    }, [labels]);

    async function submit(values: { password: string; confirmation: string }) {
        if (pending.current) return;
        const input = {
            token: token.current,
            password: values.password,
            confirmation: values.confirmation,
        };
        if (!invitationAcceptSchema.safeParse(input).success) {
            setError(labels.passwordHint);
            return;
        }
        pending.current = true;
        setSaving(true);
        setError("");
        try {
            const response = await fetch("/api/auth/invitation/accept", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(input),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(
                    labels.errors[data.error as keyof Labels["errors"]] ??
                        labels.errors.unavailable,
                );
            } else {
                token.current = "";
                form.resetFields();
                setActivated(true);
                const lang =
                    new URLSearchParams(window.location.search).get("lang") ===
                    "fr"
                        ? "fr"
                        : "en";
                window.location.replace(`/dashboard?lang=${lang}`);
            }
        } catch {
            setError(labels.errors.unavailable);
        } finally {
            pending.current = false;
            setSaving(false);
        }
    }

    if (loading) return <p role="status">{labels.loading}</p>;
    if (activated)
        return (
            <Alert
                type="success"
                title={labels.activated}
                showIcon
                role="status"
            />
        );
    return (
        <>
            {error && (
                <Alert type="error" title={error} showIcon role="alert" />
            )}
            {profile && (
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={submit}
                    requiredMark={false}
                    disabled={saving}
                >
                    <Form.Item label={labels.email}>
                        <Input value={profile.email} readOnly disabled />
                    </Form.Item>
                    <Form.Item label={labels.firstName}>
                        <Input value={profile.firstName} readOnly disabled />
                    </Form.Item>
                    <Form.Item label={labels.secondName}>
                        <Input value={profile.secondName} readOnly disabled />
                    </Form.Item>
                    <Form.Item label={labels.jobTitle}>
                        <Input
                            value={
                                profile.jobTitle === "owner"
                                    ? labels.owner
                                    : profile.jobTitle
                            }
                            readOnly
                            disabled
                        />
                    </Form.Item>
                    <Form.Item label={labels.accessLevel}>
                        <Input
                            value={
                                profile.accessLevel === "super_admin"
                                    ? labels.superAdmin
                                    : labels.employee
                            }
                            readOnly
                            disabled
                        />
                    </Form.Item>
                    <Form.Item
                        name="password"
                        label={labels.password}
                        extra={labels.passwordHint}
                        rules={[
                            { required: true, message: labels.passwordHint },
                            {
                                validator: (_, value: string) => {
                                    const valid =
                                        typeof value === "string" &&
                                        value.length >= 12 &&
                                        new TextEncoder().encode(value)
                                            .length <= 72;
                                    return valid
                                        ? Promise.resolve()
                                        : Promise.reject(
                                              new Error(labels.passwordHint),
                                          );
                                },
                            },
                        ]}
                    >
                        <Input.Password
                            autoComplete="new-password"
                            maxLength={72}
                        />
                    </Form.Item>
                    <Form.Item
                        name="confirmation"
                        label={labels.confirmation}
                        dependencies={["password"]}
                        rules={[
                            {
                                required: true,
                                message: labels.passwordMismatch,
                            },
                            ({ getFieldValue }) => ({
                                validator: (_, value: string) =>
                                    value === getFieldValue("password")
                                        ? Promise.resolve()
                                        : Promise.reject(
                                              new Error(
                                                  labels.passwordMismatch,
                                              ),
                                          ),
                            }),
                        ]}
                    >
                        <Input.Password
                            autoComplete="new-password"
                            maxLength={72}
                        />
                    </Form.Item>
                    <UiButton
                        type="submit"
                        disabled={saving}
                        aria-busy={saving}
                    >
                        {saving ? labels.saving : labels.setPassword}
                    </UiButton>
                </Form>
            )}
        </>
    );
}
