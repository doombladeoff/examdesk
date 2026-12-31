"use client";

import { useState } from "react";
import { publishGrades, saveGrade, setGradePublished } from "@/lib/actions/grades";
import type { Grade, GradedRun } from "@/types/grade";

/** Что произошло с оценкой после последнего действия. conflict: её уже изменил другой преподаватель. */
export type GradeStatus = { kind: "saving" | "saved" | "failed" } | { kind: "conflict"; by: string };

/** Сколько видна галочка после сохранения. */
const SAVED_MS = 1500;

/** Оценки для списка, который ещё не за что оценивать. */
export const NO_GRADES: RunGrades = { run: { runId: "", examId: "" }, items: [] };

export type RunGrades = { run: GradedRun; items: Grade[] };
export type Grades = ReturnType<typeof useGrades>;

/** Оценки одного проведения. Изменённые здесь важнее загруженных со страницей. */
export function useGrades({ run, items }: RunGrades) {
    const [changed, setChanged] = useState<ReadonlyMap<string, Grade>>(new Map());
    const [statuses, setStatuses] = useState<ReadonlyMap<string, GradeStatus>>(new Map());
    const loaded = new Map(items.map(item => [item.email, item]));

    const get = (email: string) => changed.get(email) ?? loaded.get(email);
    const keep = (grades: Grade[]) => setChanged(known => new Map([...known, ...grades.map(grade => [grade.email, grade] as const)]));
    const mark = (email: string, status: GradeStatus) => setStatuses(known => new Map(known).set(email, status));
    const markSaved = (email: string) => {
        const saved: GradeStatus = { kind: "saved" };
        mark(email, saved);
        // За это время оценку могли изменить снова: её новый статус остаётся
        setTimeout(() => setStatuses(known => known.get(email) === saved ? new Map([...known].filter(([key]) => key !== email)) : known), SAVED_MS);
    };

    /** false: оценка не сохранена, введённое должно остаться в поле. */
    async function save(email: string, value: number | null) {
        mark(email, { kind: "saving" });
        try {
            const result = await saveGrade(run, email, value, get(email)?.value ?? null);
            keep([result.grade]);
            if (result.ok) markSaved(email);
            else mark(email, { kind: "conflict", by: result.by });
            return true;
        }
        catch {
            mark(email, { kind: "failed" });
            return false;
        }
    }

    async function show(email: string, published: boolean) {
        mark(email, { kind: "saving" });
        try {
            keep([await setGradePublished(run, email, published)]);
            markSaved(email);
        }
        catch { mark(email, { kind: "failed" }); }
    }

    return {
        get,
        status: (email: string) => statuses.get(email),
        saving: [...statuses.values()].some(status => status.kind === "saving"),
        save,
        show,
        showAll: async () => keep(await publishGrades(run)),
    };
}
