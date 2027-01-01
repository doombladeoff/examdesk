import { StudentExamList } from "@/components/exams/student/student-exam-list";
import { listStudentExams } from "@/lib/exams/exams";
import { listStudentGrades } from "@/lib/grades/grades";
import { findStudentInGroups } from "@/lib/groups/groups";
import type { Student } from "@/types/student";
import { studentGroups } from "@/utils/students/student-groups";

type Props = {
    /** Подтверждённая почта: по ней ищутся экзамены и оценки. */
    email: string;
    student: Promise<Student>;
    /** Начало адреса страницы экзамена. */
    examPath: string;
};

/** Кабинет студента: свои данные, только просмотр. Его же видит преподаватель, когда смотрит глазами студента. */
export async function StudentCabinet({ email, student: loading, examPath }: Props) {
    const [student, exams, listed, grades] = await Promise.all([
        loading,
        listStudentExams(email),
        findStudentInGroups(email),
        listStudentGrades(email, { publishedOnly: true }),
    ]);
    // В аккаунте часто псевдоним: имя из списков преподавателя точнее
    const name = listed.name || exams.find(exam => exam.student.name)?.student.name || student.name;
    return (
        <StudentExamList
            student={{ ...student, name }}
            groups={studentGroups(student.group || listed.group, exams)}
            exams={exams}
            grades={grades}
            examPath={examPath}
        />
    );
}
