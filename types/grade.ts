/** Оценка студента за одно проведение экзамена. value null: оценки нет или её убрали. */
export type Grade = {
    email: string;
    value: number | null;
    /** Студент видит оценку. */
    published: boolean;
};

/** Проведение, за которое ставят оценки. */
export type GradedRun = { runId: string; examId: string };
