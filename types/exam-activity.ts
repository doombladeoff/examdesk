/** Что студент уже сделал за это проведение экзамена. */
export type ExamActivity = {
    email: string;
    /** Когда впервые открыл страницу идущего экзамена. */
    enteredAt: string | null;
    /** Когда впервые открыл билет. */
    openedAt: string | null;
};
