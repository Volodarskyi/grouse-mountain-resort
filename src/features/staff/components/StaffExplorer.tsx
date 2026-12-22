"use client";
import Link from "next/link";
import { Alert } from "antd";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { UiIcon } from "@/components/Ui/UiIcon/UiIcon";
import { UiSpinner } from "@/components/Ui/UiLoading/UiSpinner";
import { useStores } from "@/store/hooks/useStores";
import { getDictionary } from "@/i18n/getDictionary";
import type { Locale } from "@/i18n/config";
import type { ModalPropsMap } from "@/store/reducers/modalStore";
import type { StaffData } from "../model/staffTypes";
import {
    canGrant,
    managesDepartment,
    managesEmployee,
} from "../lib/staffAccess";
import { StaffHierarchy } from "./StaffHierarchy";
import type { StaffDepartment } from "../model/staffTypes";
import { departmentHierarchy } from "../lib/departmentHierarchy";
import { staffHierarchy, type ReportingNode } from "../lib/staffHierarchy";
import "./Staff.Styles.scss";

export function StaffExplorer({
    organizationSlug,
    locale,
    initialData,
    employeeId,
    workArea = false,
}: {
    organizationSlug: string;
    locale: Locale;
    initialData?: StaffData;
    employeeId?: string;
    workArea?: boolean;
}) {
    const t = getDictionary(locale).staff;
    const [storedData, setData] = useState(initialData);
    const data = storedData
        ? {
              ...storedData,
              departments: departmentHierarchy(
                  storedData.departments,
                  storedData.catalog,
              ),
          }
        : undefined;
    const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
    const [error, setError] = useState("");
    const [inviting, setInviting] = useState(false);
    const [notice, setNotice] = useState("");
    const pending = useRef(false);
    const { modalStore } = useStores();
    useEffect(() => {
        if (initialData) return;
        const controller = new AbortController();
        fetch(`/api/org/${organizationSlug}/staff`, {
            cache: "no-store",
            signal: controller.signal,
        })
            .then(async (r) => {
                const result = await r.json();
                if (!r.ok) throw new Error(result.error);
                setData(result);
            })
            .catch((e: Error) => {
                if (!controller.signal.aborted)
                    setError(
                        t.errors[e.message as keyof typeof t.errors] ??
                            t.errors.unavailable,
                    );
            });
        return () => controller.abort();
    }, [initialData, organizationSlug, t]);

    function open(
        kind: ModalPropsMap["STAFF_EDITOR"]["kind"],
        recordId = "",
        parentId = "",
    ) {
        if (!data) return;
        modalStore.openModal(
            "STAFF_EDITOR",
            {
                locale,
                data,
                kind,
                recordId,
                parentId,
                onSaved: (fresh) => {
                    setData(fresh);
                    setNotice(t.saved);
                },
            },
            {
                title: kind.startsWith("delete")
                    ? t.delete
                    : recordId
                      ? t.edit
                      : kind === "department"
                        ? parentId
                            ? t.addSubdepartment
                            : t.addDepartment
                        : t.addEmployee,
                cancelText: t.cancel,
                confirmText: kind.startsWith("delete") ? t.delete : t.save,
            },
        );
    }
    if (!data)
        return (
            <section className="staff-explorer" aria-busy={!error}>
                {error ? (
                    <Alert role="alert" type="error" title={error} />
                ) : (
                    <p role="status">
                        <UiSpinner /> {t.loading}
                    </p>
                )}
            </section>
        );
    const employee = employeeId
        ? data.employees.find((u) => u.id === employeeId)
        : undefined;
    const mayEdit =
        employee &&
        managesEmployee(data.actor, data.departments, employee) &&
        canGrant(
            data.actor,
            data.departments,
            employee.staffAdminRole,
            employee.staffAdminScopeId,
        );
    function actions(
        kind: "department" | "employee",
        id: string,
        enabled: boolean,
    ) {
        return enabled ? (
            <div className="staff-explorer__actions">
                <UiButton
                    variant="secondary"
                    size="s"
                    className="staff-explorer__icon-button"
                    aria-label={t.edit}
                    onClick={() => open(kind, id)}
                >
                    <UiIcon src="/assets/icons/icon-edit.svg" />
                </UiButton>
                <UiButton
                    variant="secondary"
                    size="s"
                    className="staff-explorer__icon-button"
                    aria-label={t.delete}
                    onClick={() =>
                        open(
                            kind === "department"
                                ? "deleteDepartment"
                                : "deleteEmployee",
                            id,
                        )
                    }
                >
                    <UiIcon src="/assets/icons/icon-delete.svg" />
                </UiButton>
            </div>
        ) : null;
    }
    const directory = data;
    function toggleDepartment(id: string) {
        setExpanded((previous) => {
            const next = new Set(previous);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }
    function employeeChart(people: StaffData["employees"]) {
        if (workArea) {
            function row(
                node: ReportingNode<StaffData["employees"][number]>,
            ): ReactNode {
                const { person, children } = node;
                const fullName = `${person.firstName} ${person.secondName}`;
                return (
                    <li className="staff-work-area__person" key={person.id}>
                        <Link
                            className="staff-work-area__employee"
                            href={`/org/${organizationSlug}/staff/${person.id}?lang=${locale}`}
                            aria-label={`${fullName}, ${person.jobTitle}`}
                        >
                            <span
                                className="staff-work-area__avatar"
                                aria-hidden="true"
                            >
                                {person.firstName.trim().slice(0, 1)}
                                {person.secondName.trim().slice(0, 1)}
                            </span>
                            <span className="staff-work-area__identity">
                                <span className="staff-work-area__position">
                                    {person.jobTitle}
                                </span>
                                <span className="staff-work-area__name">
                                    {fullName}
                                </span>
                            </span>
                            <UiIcon
                                className="staff-work-area__profile-arrow"
                                src="/assets/icons/icon-staff-profile-arrow.svg"
                            />
                        </Link>
                        {children.length > 0 && (
                            <ul className="staff-work-area__reports">
                                {children.map(row)}
                            </ul>
                        )}
                    </li>
                );
            }
            return (
                <ul
                    className="staff-work-area__people"
                    aria-label={t.hierarchy}
                >
                    {staffHierarchy(people).map(row)}
                </ul>
            );
        }
        return (
            <StaffHierarchy
                people={people}
                label={t.hierarchy}
                emptyText={t.empty}
                employeeHref={(person) =>
                    `/org/${organizationSlug}/staff/${person.id}?lang=${locale}`
                }
            />
        );
    }
    function renderDepartment(
        department: StaffDepartment,
        ancestors = new Set<string>(),
    ): ReactNode {
        if (ancestors.has(department.id)) return null;
        const path = new Set([...ancestors, department.id]);
        const children = directory.departments.filter(
            (d) => d.parentId === department.id && !path.has(d.id),
        );
        const people = directory.employees.filter(
            (u) => u.departmentId === department.id,
        );
        const isOpen = expanded.has(department.id);
        const canManage = managesDepartment(
            directory.actor,
            directory.departments,
            department.id,
        );
        return (
            <section
                className={`staff-department${workArea && ancestors.size ? " staff-work-area__subdepartment" : ""}`}
                key={department.id}
            >
                <div className="staff-department__header">
                    <button
                        type="button"
                        className="staff-department__toggle"
                        aria-label={department.name}
                        aria-expanded={isOpen}
                        aria-controls={`staff-department-${department.id}`}
                        onClick={() => toggleDepartment(department.id)}
                    >
                        <UiIcon
                            className={`staff-department__chevron${isOpen ? " staff-department__chevron--open" : ""}`}
                            src={
                                workArea
                                    ? "/assets/icons/icon-department-chevron.svg"
                                    : "/assets/icons/icon-arrow-right.svg"
                            }
                        />
                        {!workArea && (
                            <UiIcon
                                className="staff-department__folder"
                                preserveColors
                                src="/assets/icons/horecan/icon-horecan-departments-folder.png"
                            />
                        )}
                        <span className="staff-department__label">
                            <strong>{department.name}</strong>
                            <small>
                                {(!workArea || !ancestors.size) && (
                                    <>
                                        {children.length}{" "}
                                        {workArea
                                            ? t.subdepartments
                                            : t.departments}{" "}
                                        /{" "}
                                    </>
                                )}
                                {people.length} {t.title}
                            </small>
                        </span>
                    </button>
                    {workArea ? (
                        <div className="staff-explorer__actions">
                            {workArea && canManage && (
                                <UiButton
                                    size="s"
                                    variant="secondary"
                                    className="staff-explorer__icon-button staff-work-area__add-department"
                                    aria-label={t.addSubdepartment}
                                    title={t.addSubdepartment}
                                    onClick={() =>
                                        open("department", "", department.id)
                                    }
                                >
                                    <UiIcon src="/assets/icons/icon-add-department.svg" />
                                </UiButton>
                            )}
                            {workArea &&
                                (canManage ||
                                    directory.actor.role === "group_admin") && (
                                    <UiButton
                                        size="s"
                                        variant="secondary"
                                        className="staff-explorer__icon-button staff-work-area__add-employee"
                                        aria-label={t.addEmployee}
                                        title={t.addEmployee}
                                        onClick={() =>
                                            open("employee", "", department.id)
                                        }
                                    >
                                        <UiIcon src="/assets/icons/icon-add-employee.svg" />
                                    </UiButton>
                                )}
                            {actions("department", department.id, canManage)}
                        </div>
                    ) : (
                        actions("department", department.id, canManage)
                    )}
                </div>
                {isOpen && (
                    <div
                        id={`staff-department-${department.id}`}
                        className="staff-department__body"
                        role="region"
                        aria-label={department.name}
                    >
                        {!workArea && (
                            <div className="staff-department__toolbar">
                                {canManage && (
                                    <UiButton
                                        size="s"
                                        variant="secondary"
                                        onClick={() =>
                                            open(
                                                "department",
                                                "",
                                                department.id,
                                            )
                                        }
                                    >
                                        {t.addSubdepartment}
                                    </UiButton>
                                )}
                                {(canManage ||
                                    directory.actor.role === "group_admin") && (
                                    <UiButton
                                        size="s"
                                        onClick={() =>
                                            open("employee", "", department.id)
                                        }
                                    >
                                        {t.addEmployee}
                                    </UiButton>
                                )}
                            </div>
                        )}
                        {workArea && people.length > 0 && employeeChart(people)}
                        {children.length > 0 && (
                            <div className="staff-department__children">
                                {children.map((child) =>
                                    renderDepartment(child, path),
                                )}
                            </div>
                        )}
                        {!workArea && people.length > 0 && (
                            <div className="staff-department__staff">
                                <h3>
                                    {t.title} ({people.length})
                                </h3>
                                {employeeChart(people)}
                            </div>
                        )}
                        {!children.length && !people.length && (
                            <p className="staff-explorer__empty">{t.empty}</p>
                        )}
                    </div>
                )}
            </section>
        );
    }
    async function invite() {
        if (!employee || pending.current) return;
        pending.current = true;
        setInviting(true);
        setError("");
        setNotice("");
        try {
            const r = await fetch(`/api/org/${organizationSlug}/staff`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    kind: "invite",
                    id: employee.id,
                    locale,
                }),
            });
            const result = await r.json();
            if (!r.ok) {
                setError(
                    t.errors[result.error as keyof typeof t.errors] ??
                        t.errors.unavailable,
                );
                return;
            }
            setData(result.data);
            setNotice(getDictionary(locale).ownerDashboard.invitationSent);
        } catch {
            setError(t.errors.unavailable);
        } finally {
            pending.current = false;
            setInviting(false);
        }
    }
    return (
        <section
            className={`staff-explorer${workArea ? " staff-work-area" : ""}`}
        >
            {error && <Alert role="alert" type="error" title={error} />}
            {notice && <p role="status">{notice}</p>}
            {employeeId ? (
                employee ? (
                    <>
                        <Link
                            href={`/org/${organizationSlug}/staff?lang=${locale}`}
                        >
                            {t.back}
                        </Link>
                        <article className="staff-explorer__profile">
                            <div className="staff-explorer__heading">
                                <h2>
                                    {employee.firstName} {employee.secondName}
                                </h2>
                                {actions("employee", employee.id, !!mayEdit)}
                            </div>
                            <p className="staff-explorer__position">
                                {employee.jobTitle}
                            </p>
                            <dl>
                                <dt>{t.email}</dt>
                                <dd>{employee.email}</dd>
                                <dt>{t.parent}</dt>
                                <dd>
                                    {data.departments.find(
                                        (d) => d.id === employee.departmentId,
                                    )?.name ?? t.none}
                                </dd>
                                <dt>{t.groups}</dt>
                                <dd>
                                    {employee.groupIds
                                        .map(
                                            (id) =>
                                                data.groups.find(
                                                    (g) => g.id === id,
                                                )?.name,
                                        )
                                        .filter(Boolean)
                                        .join(", ") || t.none}
                                </dd>
                                <dt>{t.locations}</dt>
                                <dd>
                                    {employee.locationIds
                                        .map(
                                            (id) =>
                                                data.locations.find(
                                                    (l) => l.id === id,
                                                )?.name,
                                        )
                                        .filter(Boolean)
                                        .join(", ") || t.none}
                                </dd>
                                <dt>{t.manager}</dt>
                                <dd>
                                    {data.employees
                                        .filter(
                                            (u) => u.id === employee.managerId,
                                        )
                                        .map(
                                            (u) =>
                                                `${u.firstName} ${u.secondName}`,
                                        )
                                        .join("") || t.none}
                                </dd>
                                <dt>{t.role}</dt>
                                <dd>
                                    {
                                        t.roles[
                                            employee.staffAdminRole ||
                                                "employee"
                                        ]
                                    }
                                </dd>
                                <dt>{t.scope}</dt>
                                <dd>
                                    {employee.staffAdminRole ===
                                    "organization_admin"
                                        ? data.organization.name
                                        : employee.staffAdminRole ===
                                            "department_admin"
                                          ? data.departments.find(
                                                (d) =>
                                                    d.id ===
                                                    employee.staffAdminScopeId,
                                            )?.name
                                          : (data.groups.find(
                                                (g) =>
                                                    g.id ===
                                                    employee.staffAdminScopeId,
                                            )?.name ?? t.none)}
                                </dd>
                            </dl>
                            {!mayEdit && <p>{t.readOnly}</p>}
                            {employee.status === "pending" && (
                                <p>{t.pending}</p>
                            )}
                            {mayEdit && employee.status === "pending" && (
                                <UiButton
                                    loading={inviting}
                                    onClick={() => void invite()}
                                >
                                    {t.invite}
                                </UiButton>
                            )}
                        </article>
                    </>
                ) : (
                    <p>{t.errors.notFound}</p>
                )
            ) : (
                <>
                    <div className="staff-explorer__heading">
                        <h2>
                            {t.departments} ({data.departments.length})
                        </h2>
                        {(data.actor.superAdmin ||
                            data.actor.role === "organization_admin" ||
                            data.actor.role === "group_admin") && (
                            <UiButton onClick={() => open("department")}>
                                {t.addDepartment}
                            </UiButton>
                        )}
                    </div>
                    <div className="staff-explorer__departments">
                        {data.departments
                            .filter(
                                (d) =>
                                    !d.parentId ||
                                    !data.departments.some(
                                        (parent) => parent.id === d.parentId,
                                    ),
                            )
                            .map((d) => renderDepartment(d))}
                        {!data.departments.length && (
                            <p className="staff-explorer__empty">{t.empty}</p>
                        )}
                    </div>
                    {data.employees.some(
                        (person) =>
                            !data.departments.some(
                                (d) => d.id === person.departmentId,
                            ),
                    ) && (
                        <section className="staff-explorer__unassigned">
                            <h3>{t.unassigned}</h3>
                            {employeeChart(
                                data.employees.filter(
                                    (person) =>
                                        !data.departments.some(
                                            (d) => d.id === person.departmentId,
                                        ),
                                ),
                            )}
                        </section>
                    )}
                </>
            )}
        </section>
    );
}
