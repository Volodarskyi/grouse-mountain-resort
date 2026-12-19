"use client";

import { useRef, useState, type FormEvent } from "react";
import { Footer } from "@/components/layout/Footer/Footer";
import { UiButton } from "@/components/Ui/UiButton/UiButton";
import { useStores } from "@/store/hooks/useStores";
import { getYoutubeEmbedUrl } from "@/features/recipes/lib/recipeUtils";
import { assignmentSchema } from "../lib/knowledgeValidation";
import type { KnowledgeData, KnowledgeRow } from "../model/knowledgeTypes";
import type { Dictionary } from "@/i18n/getDictionary";
import "./KnowledgePage.Styles.scss";

export function KnowledgePage({
    initialData,
    labels,
    apiPath,
    knowledgeHref,
    management = false,
}: {
    initialData: KnowledgeData;
    labels: Dictionary["knowledge"];
    apiPath: string;
    knowledgeHref: string;
    management?: boolean;
}) {
    const { modalStore } = useStores();
    const [data, setData] = useState(initialData);
    const [departmentId, setDepartmentId] = useState("");
    const [employeeId, setEmployeeId] = useState("");
    const [recipeCode, setRecipeCode] = useState("");
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);
    const [pending, setPending] = useState<string | null>(null);
    const busy = useRef(false);
    const employees = data.employees.filter(
        (employee) => !departmentId || employee.departmentId === departmentId,
    );
    const recipe = data.recipes.find((item) => item.code === recipeCode);
    const canManage = data.canManage;

    async function send(
        method: "POST" | "PATCH",
        body: unknown,
    ): Promise<KnowledgeRow> {
        const response = await fetch(apiPath, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
        if (!response.ok) throw new Error(labels.error);
        return (await response.json()).assignment;
    }

    async function assign(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy.current) return;
        const input = assignmentSchema.safeParse({ employeeId, recipeCode });
        setSaved(false);
        if (!input.success) {
            setError(labels.invalid);
            return;
        }
        busy.current = true;
        setPending("assign");
        setError("");
        try {
            const row = await send("POST", input.data);
            setData((previous) => ({
                ...previous,
                assigned: [row, ...previous.assigned],
            }));
            setRecipeCode("");
            setSaved(true);
        } catch {
            setError(labels.error);
        } finally {
            busy.current = false;
            setPending(null);
        }
    }

    async function complete(id: string) {
        if (busy.current) return;
        busy.current = true;
        setPending(id);
        setError("");
        try {
            const row = await send("PATCH", { id });
            setData((previous) => ({
                ...previous,
                own: previous.own.map((item) => (item.id === id ? row : item)),
            }));
        } catch {
            setError(labels.error);
        } finally {
            busy.current = false;
            setPending(null);
        }
    }

    function watch(video: { title: string; videoUrl: string }) {
        const videoUrl = getYoutubeEmbedUrl(video.videoUrl);
        if (!videoUrl) return;
        modalStore.openModal(
            "RECIPE_VIDEO",
            { videoUrl, title: video.title },
            { title: video.title, cancelText: labels.close },
        );
    }

    return (
        <>
            <main className="knowledge-page">
                {management ? (
                    <>
                        <section
                            className="knowledge-page__panel"
                            aria-labelledby="knowledge-assign"
                        >
                            <h2 id="knowledge-assign">{labels.assignTitle}</h2>
                            {data.employees.length === 0 ? (
                                <p>{labels.noEmployees}</p>
                            ) : (
                                <form
                                    className="knowledge-page__form"
                                    onSubmit={assign}
                                >
                                    <label>
                                        {labels.department}
                                        <select
                                            value={departmentId}
                                            onChange={(event) => {
                                                setDepartmentId(
                                                    event.target.value,
                                                );
                                                setEmployeeId("");
                                            }}
                                        >
                                            <option value="">
                                                {labels.allDepartments}
                                            </option>
                                            {data.departments.map(
                                                (department) => (
                                                    <option
                                                        key={department.id}
                                                        value={department.id}
                                                    >
                                                        {department.name}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </label>
                                    <label>
                                        {labels.employee}
                                        <select
                                            required
                                            value={employeeId}
                                            onChange={(event) =>
                                                setEmployeeId(
                                                    event.target.value,
                                                )
                                            }
                                        >
                                            <option value="" disabled>
                                                {labels.selectEmployee}
                                            </option>
                                            {employees.map((employee) => (
                                                <option
                                                    key={employee.id}
                                                    value={employee.id}
                                                >
                                                    {employee.name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label>
                                        {labels.recipe}
                                        <select
                                            required
                                            value={recipeCode}
                                            onChange={(event) =>
                                                setRecipeCode(
                                                    event.target.value,
                                                )
                                            }
                                            disabled={data.recipes.length === 0}
                                        >
                                            <option value="" disabled>
                                                {labels.selectRecipe}
                                            </option>
                                            {data.recipes.map((item) => (
                                                <option
                                                    key={item.code}
                                                    value={item.code}
                                                >
                                                    {item.name}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    {data.recipes.length === 0 && (
                                        <p>{labels.noRecipes}</p>
                                    )}
                                    {recipe && (
                                        <UiButton
                                            variant="secondary"
                                            onClick={() =>
                                                watch({
                                                    title: recipe.name,
                                                    videoUrl: recipe.videoUrl,
                                                })
                                            }
                                        >
                                            {labels.watch}
                                        </UiButton>
                                    )}
                                    <UiButton
                                        type="submit"
                                        loading={pending === "assign"}
                                        disabled={
                                            pending !== null ||
                                            !employeeId ||
                                            !recipe
                                        }
                                    >
                                        {labels.assign}
                                    </UiButton>
                                </form>
                            )}
                            {saved && <p role="status">{labels.saved}</p>}
                        </section>
                        <section aria-labelledby="knowledge-assigned">
                            <h2 id="knowledge-assigned">
                                {labels.assignedVideos}
                            </h2>
                            {data.assigned.length === 0 && (
                                <p className="knowledge-page__empty">
                                    {labels.noAssignments}
                                </p>
                            )}
                            <div className="knowledge-page__grid">
                                {data.assigned.map((row) => (
                                    <article
                                        className="knowledge-page__card"
                                        key={row.id}
                                    >
                                        <h3>{row.title}</h3>
                                        <p>{row.employeeName}</p>
                                        <UiButton
                                            variant="secondary"
                                            onClick={() => watch(row)}
                                        >
                                            {labels.watch}
                                        </UiButton>
                                        <div className="knowledge-page__done">
                                            {row.completedAt
                                                ? labels.done
                                                : labels.pending}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </section>
                    </>
                ) : (
                    <section aria-labelledby="knowledge-own">
                        <h2 id="knowledge-own">{labels.myVideos}</h2>
                        {data.own.length === 0 && (
                            <p className="knowledge-page__empty">
                                {labels.empty}
                            </p>
                        )}
                        <div className="knowledge-page__grid">
                            {data.own.map((row) => (
                                <article
                                    className="knowledge-page__card"
                                    key={row.id}
                                >
                                    <h3>{row.title}</h3>
                                    <UiButton
                                        variant="secondary"
                                        onClick={() => watch(row)}
                                    >
                                        {labels.watch}
                                    </UiButton>
                                    <a
                                        className="knowledge-page__youtube"
                                        href={row.videoUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        {labels.openYoutube}
                                    </a>
                                    <div className="knowledge-page__done">
                                        {row.completedAt ? (
                                            <p role="status">{labels.done}</p>
                                        ) : (
                                            <>
                                                <p>{labels.doneHint}</p>
                                                <UiButton
                                                    onClick={() =>
                                                        complete(row.id)
                                                    }
                                                    loading={pending === row.id}
                                                    disabled={pending !== null}
                                                >
                                                    {labels.markDone}
                                                </UiButton>
                                            </>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                )}
                {error && (
                    <p className="knowledge-page__error" role="alert">
                        {error}
                    </p>
                )}
            </main>
            {(management || canManage) && (
                <Footer position="fixed">
                    <UiButton
                        href={
                            management
                                ? knowledgeHref
                                : knowledgeHref.replace("?", "/manage?")
                        }
                    >
                        {management ? labels.backToKnowledge : labels.manage}
                    </UiButton>
                </Footer>
            )}
        </>
    );
}
