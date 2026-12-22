export type ReportingPerson = {
    id: string;
    managerId: string;
    firstName: string;
    secondName: string;
    jobTitle: string;
};

export type ReportingNode<T> = { person: T; children: ReportingNode<T>[] };

export function staffHierarchy<T extends ReportingPerson>(
    people: T[],
): ReportingNode<T>[] {
    const nodes = new Map(
        people.map((person) => [
            person.id,
            { person, children: [] } as ReportingNode<T>,
        ]),
    );
    const roots: ReportingNode<T>[] = [];
    for (const person of people) {
        const node = nodes.get(person.id)!;
        let manager = nodes.get(person.managerId);
        const seen = new Set([person.id]);
        while (manager && !seen.has(manager.person.id)) {
            seen.add(manager.person.id);
            manager = nodes.get(manager.person.managerId);
        }
        const parent = nodes.get(person.managerId);
        if (parent && !manager) parent.children.push(node);
        else roots.push(node);
    }
    return roots;
}
