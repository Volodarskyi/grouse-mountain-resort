"use client";

import { Alert, Checkbox, Input, Select } from "antd";
import { useId, useRef, useState, type FormEvent } from "react";
import { getDictionary } from "@/i18n/getDictionary";
import { useStores } from "@/store/hooks/useStores";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import { parseModuleSettings } from "../lib/moduleSettingsValidation";
import "./ModuleSettings.Styles.scss";

export default function ModuleSettingsModal({
    locale,
    module,
    locationTypes,
    departments,
    onSaved,
}: ModalPropsMap["MODULE_SETTINGS"]) {
    const dictionary = getDictionary(locale);
    const t = dictionary.moduleSettings;
    const common = dictionary.ownerDashboard;
    const { modalStore } = useStores();
    const id = useId();
    const [values, setValues] = useState({
        locale,
        name: module.name,
        description: module.description,
        submodules: module.submodules.map((row) => ({ ...row })),
        allLocationTypes: module.allLocationTypes,
        locationTypeIds: [...module.locationTypeIds],
        allDepartments: module.allDepartments,
        departmentIds: [...module.departmentIds],
    });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const pending = useRef(false);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending.current) return;
        let input;
        try {
            input = parseModuleSettings(module.slug, values);
        } catch {
            setError(common.errors.invalid);
            return;
        }
        pending.current = true;
        setBusy(true);
        setError("");
        modalStore.setModalOptions({
            confirmLoading: true,
            confirmDisabled: true,
            cancelDisabled: true,
            maskClosable: false,
            keyboard: false,
        });
        try {
            const response = await fetch(`/api/owner/modules/${module.slug}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(input),
            });
            const result = await response.json();
            if (response.status === 401) {
                window.location.replace(`/login?lang=${locale}`);
                return;
            }
            if (!response.ok) {
                setError(
                    common.errors[result.error as keyof typeof common.errors] ??
                        common.errors.unavailable,
                );
                return;
            }
            onSaved(result);
            modalStore.closeModal();
        } catch {
            setError(common.errors.unavailable);
        } finally {
            pending.current = false;
            setBusy(false);
            if (modalStore.activeModal === "MODULE_SETTINGS") {
                modalStore.setModalOptions({
                    confirmLoading: false,
                    confirmDisabled: false,
                    cancelDisabled: false,
                    maskClosable: true,
                    keyboard: true,
                });
            }
        }
    }

    return (
        <form
            id="module-settings-form"
            className="module-settings-form"
            onSubmit={submit}
            aria-busy={busy}
        >
            {error && <Alert type="error" title={error} role="alert" />}
            <div className="module-settings-form__field">
                <label htmlFor={`${id}-name`}>{t.name}</label>
                <Input
                    id={`${id}-name`}
                    value={values.name}
                    onChange={(event) =>
                        setValues({ ...values, name: event.target.value })
                    }
                    maxLength={150}
                    required
                    disabled={busy}
                    autoFocus
                />
            </div>
            <div className="module-settings-form__field">
                <label htmlFor={`${id}-description`}>{t.description}</label>
                <Input.TextArea
                    id={`${id}-description`}
                    value={values.description}
                    onChange={(event) =>
                        setValues({
                            ...values,
                            description: event.target.value,
                        })
                    }
                    rows={3}
                    maxLength={2000}
                    disabled={busy}
                />
            </div>
            <fieldset disabled={busy}>
                <legend>{t.submodules}</legend>
                {values.submodules.length === 0 && <p>{t.noSubmodules}</p>}
                {values.submodules.map((submodule, index) => (
                    <div
                        className="module-settings-form__submodule"
                        key={submodule.slug}
                    >
                        <div className="module-settings-form__field">
                            <label htmlFor={`${id}-${submodule.slug}-name`}>
                                {t.submoduleName}
                            </label>
                            <Input
                                id={`${id}-${submodule.slug}-name`}
                                value={submodule.name}
                                maxLength={150}
                                required
                                disabled={busy}
                                onChange={(event) =>
                                    setValues({
                                        ...values,
                                        submodules: values.submodules.map(
                                            (row, i) =>
                                                i === index
                                                    ? {
                                                          ...row,
                                                          name: event.target
                                                              .value,
                                                      }
                                                    : row,
                                        ),
                                    })
                                }
                            />
                        </div>
                        <div className="module-settings-form__field">
                            <label
                                htmlFor={`${id}-${submodule.slug}-description`}
                            >
                                {t.description}
                            </label>
                            <Input.TextArea
                                id={`${id}-${submodule.slug}-description`}
                                value={submodule.description}
                                rows={2}
                                maxLength={2000}
                                disabled={busy}
                                onChange={(event) =>
                                    setValues({
                                        ...values,
                                        submodules: values.submodules.map(
                                            (row, i) =>
                                                i === index
                                                    ? {
                                                          ...row,
                                                          description:
                                                              event.target
                                                                  .value,
                                                      }
                                                    : row,
                                        ),
                                    })
                                }
                            />
                        </div>
                    </div>
                ))}
            </fieldset>
            <fieldset disabled={busy}>
                <legend>{t.locationTypes}</legend>
                <Checkbox
                    checked={values.allLocationTypes}
                    disabled={busy}
                    onChange={(event) =>
                        setValues({
                            ...values,
                            allLocationTypes: event.target.checked,
                            locationTypeIds: event.target.checked
                                ? []
                                : values.locationTypeIds,
                        })
                    }
                >
                    {t.allLocationTypes}
                </Checkbox>
                <Select
                    id={`${id}-location-types`}
                    aria-label={t.locationTypes}
                    mode="multiple"
                    allowClear
                    value={values.locationTypeIds}
                    disabled={busy || values.allLocationTypes}
                    options={locationTypes.map((row) => ({
                        value: row.id,
                        label: row.name,
                    }))}
                    onChange={(locationTypeIds) =>
                        setValues({ ...values, locationTypeIds })
                    }
                    optionFilterProp="label"
                    notFoundContent={t.noLocationTypes}
                />
            </fieldset>
            <fieldset disabled={busy}>
                <legend>{t.departments}</legend>
                <Checkbox
                    checked={values.allDepartments}
                    disabled={busy}
                    onChange={(event) =>
                        setValues({
                            ...values,
                            allDepartments: event.target.checked,
                            departmentIds: event.target.checked
                                ? []
                                : values.departmentIds,
                        })
                    }
                >
                    {t.allDepartments}
                </Checkbox>
                <Select
                    id={`${id}-departments`}
                    aria-label={t.departments}
                    mode="multiple"
                    allowClear
                    value={values.departmentIds}
                    disabled={busy || values.allDepartments}
                    options={departments.map((row) => ({
                        value: row.id,
                        label: row.name,
                    }))}
                    onChange={(departmentIds) =>
                        setValues({ ...values, departmentIds })
                    }
                    optionFilterProp="label"
                    notFoundContent={t.noDepartments}
                />
            </fieldset>
        </form>
    );
}
