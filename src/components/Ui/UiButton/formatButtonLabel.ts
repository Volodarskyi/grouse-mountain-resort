import { Children, cloneElement, isValidElement, type ReactNode } from "react";

/** Capitalize each word in two/three-word labels, otherwise use sentence case. */
export function formatButtonLabel(label: ReactNode): ReactNode {
    function textOf(node: ReactNode): string {
        if (typeof node === "string") return node;
        if (Array.isArray(node)) return node.map(textOf).join("");
        if (
            isValidElement<{ children?: ReactNode }>(node) &&
            node.type !== "svg"
        ) {
            return textOf(node.props.children);
        }
        return "";
    }
    const wordCount =
        textOf(label).match(/\p{L}[\p{L}\p{M}\d'’-]*/gu)?.length ?? 0;
    const capitalizeWords = wordCount === 2 || wordCount === 3;
    let hasLetter = false;
    let withinWord = false;

    function visit(node: ReactNode): ReactNode {
        if (typeof node === "string") {
            return Array.from(node.toLowerCase(), (character) => {
                if (/\p{L}/u.test(character)) {
                    const uppercase =
                        !hasLetter || (capitalizeWords && !withinWord);
                    hasLetter = true;
                    withinWord = true;
                    return uppercase ? character.toUpperCase() : character;
                }
                if (!/[\p{M}\d'’-]/u.test(character)) withinWord = false;
                return character;
            }).join("");
        }
        if (Array.isArray(node)) return Children.map(node, visit);
        if (
            isValidElement<{ children?: ReactNode }>(node) &&
            node.type !== "svg" &&
            node.props.children !== undefined
        ) {
            return cloneElement(node, {}, visit(node.props.children));
        }
        return node;
    }

    return visit(label);
}
