import { expect, it } from "vitest";
import {
    staffHierarchy,
    type ReportingPerson,
    type ReportingNode,
} from "./staffHierarchy";
const person = (id: string, managerId = ""): ReportingPerson => ({
    id,
    managerId,
    firstName: id,
    secondName: "Employee",
    jobTitle: "Position",
});
it("places managers above their reports regardless of source order", () => {
    const tree = staffHierarchy([
        person("junior", "lead"),
        person("lead", "director"),
        person("director"),
        person("peer", "director"),
    ]);
    expect(tree.map((node) => node.person.id)).toEqual(["director"]);
    expect(tree[0].children.map((node) => node.person.id)).toEqual([
        "lead",
        "peer",
    ]);
    expect(tree[0].children[0].children[0].person.id).toBe("junior");
});
it("keeps employees whose manager is outside the visible scope as roots", () => {
    expect(staffHierarchy([person("employee", "hidden")])[0].person.id).toBe(
        "employee",
    );
});
it("keeps cyclic legacy records visible exactly once without recursive cycles", () => {
    const tree = staffHierarchy([
        person("a", "b"),
        person("b", "a"),
        person("c", "a"),
        person("self", "self"),
    ]);
    const flatten = (nodes: ReportingNode<ReportingPerson>[]): string[] =>
        nodes.flatMap((node) => [node.person.id, ...flatten(node.children)]);
    expect(flatten(tree).sort()).toEqual(["a", "b", "c", "self"]);
    expect(staffHierarchy([])).toEqual([]);
});
