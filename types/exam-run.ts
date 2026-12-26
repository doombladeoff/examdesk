export type RunPerson = { uid: string; name: string; email: string };

/** Одно проведение экзамена. null: записано до появления истории. */
export type ExamRun = {
    id: string;
    name: string;
    startedAt: string | null;
    finishedAt: string;
    startedBy: RunPerson | null;
    finishedBy: RunPerson | null;
    students: number | null;
};
