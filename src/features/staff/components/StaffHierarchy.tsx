"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
    staffHierarchy,
    type ReportingNode,
    type ReportingPerson,
} from "../lib/staffHierarchy";
import "./StaffHierarchy.Styles.scss";

export function StaffHierarchy<T extends ReportingPerson>({
    people,
    label,
    emptyText,
    employeeHref,
    renderActions,
}: {
    people: T[];
    label: string;
    emptyText: string;
    employeeHref: (person: T) => string;
    renderActions?: (person: T) => ReactNode;
}) {
    const roots = staffHierarchy(people);
    function branch(node: ReportingNode<T>): ReactNode {
        const { person, children } = node;
        const fullName = `${person.firstName} ${person.secondName}`;
        return (
            <li className="staff-hierarchy__node" key={person.id}>
                <div className="staff-hierarchy__person">
                    <Link
                        className="staff-hierarchy__card"
                        href={employeeHref(person)}
                        aria-label={`${fullName}, ${person.jobTitle}`}
                        title={`${fullName}, ${person.jobTitle}`}
                    >
                        <span
                            className="staff-hierarchy__avatar"
                            aria-hidden="true"
                        >
                            {person.firstName.trim().slice(0, 1)}
                            {person.secondName.trim().slice(0, 1)}
                        </span>
                        <span className="staff-hierarchy__position">
                            {person.jobTitle}
                        </span>
                        <span className="staff-hierarchy__name">
                            {fullName}
                        </span>
                    </Link>
                    {renderActions && (
                        <div className="staff-hierarchy__actions">
                            {renderActions(person)}
                        </div>
                    )}
                </div>
                {children.length > 0 && (
                    <ul className="staff-hierarchy__children">
                        {children.map(branch)}
                    </ul>
                )}
            </li>
        );
    }
    return roots.length ? (
        <div
            className="staff-hierarchy"
            role="region"
            aria-label={label}
            tabIndex={0}
        >
            <ul className="staff-hierarchy__roots">{roots.map(branch)}</ul>
        </div>
    ) : (
        <p className="staff-hierarchy__empty">{emptyText}</p>
    );
}
