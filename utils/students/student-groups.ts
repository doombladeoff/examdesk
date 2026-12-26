/** Группы студента. В профиле группы может не быть: тогда она известна только из списков экзаменов. */
export function studentGroups(own: string, exams: readonly { student: { group: string } }[]) {
    return own ? [own] : [...new Set(exams.map(exam => exam.student.group).filter(Boolean))];
}
