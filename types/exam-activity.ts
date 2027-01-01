/** Устройство, с которого открывали билет. Пустая строка: определить не удалось. */
export type ExamDevice = {
    browser: string;
    system: string;
    ip: string;
    /** Когда билет открыли с него впервые. */
    at: string;
};

/** Что студент уже сделал за это проведение экзамена. */
export type ExamActivity = {
    email: string;
    /** Когда впервые открыл страницу идущего экзамена. */
    enteredAt: string | null;
    /** Когда впервые открыл билет. */
    openedAt: string | null;
    /** С каких устройств открывал билет. Пусто у записей, сделанных раньше, чем они появились. */
    devices: ExamDevice[];
};
