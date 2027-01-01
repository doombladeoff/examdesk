import { LoginHistory } from "@/components/profile/logins/login-history";
import profile from "@/components/profile/profile.module.css";
import { Messages } from "@/i18n/messages-provider";
import type { StudentGrade } from "@/lib/grades/grades";
import type { StudentExam } from "@/lib/students/student-exams";
import type { StudentNote as Note } from "@/lib/students/student-notes";
import type { LeaveEvent } from "@/types/leave-event";
import type { Login } from "@/types/login";
import type { Student } from "@/types/student";
import { LEAVE_TRACKING_ENABLED } from "@/utils/tracking/leave-tracking";
import { summarizeAbsence } from "@/utils/tracking/summarize-absence";
import { StudentDetails } from "./student-details";
import { StudentExams } from "./student-exams";
import { StudentHero } from "./student-hero";
import { StudentLeaves } from "./student-leaves";
import { StudentNote } from "./student-note";
import { StudentStats } from "./student-stats";
import { StudentTicket } from "./student-ticket";

type Props = {
    student: Student;
    exams: StudentExam[];
    events: LeaveEvent[];
    note: Note;
    grades: StudentGrade[];
    logins: Login[];
};

/** Страница студента у администратора: кто это, его экзамены, уходы из окна и заметка. */
export function StudentProfile({ student, exams, events, note, grades, logins }: Props) {
    const { total, byExam } = summarizeAbsence(events);
    // Контроль выключен и записей нет: нули выглядели бы как проверенный факт
    const showLeaves = LEAVE_TRACKING_ENABLED || events.length > 0;
    // Билет, назначенный лично, а не в экзамене: остался у старых записей
    const ownTicket = student.ticketNumber != null || !!student.choice || !!student.ticketUrl;

    return (
        <Messages ns={["profile"]}>
            <div className={profile.root}>
                <StudentHero student={student} exams={exams} />
                <StudentStats exams={exams.length} absence={showLeaves ? total : null} lastLoginAt={student.lastLoginAt} />
                <div className={profile.layout}>
                    <div className={profile.column}>
                        <StudentExams uid={student.id} exams={exams} absence={byExam} grades={grades} />
                        {showLeaves && <StudentLeaves events={events} />}
                    </div>
                    <div className={profile.column}>
                        <StudentDetails student={student} exams={exams} />
                        <StudentNote uid={student.id} note={note} />
                        <LoginHistory uid={student.id} logins={logins} />
                        {ownTicket && <StudentTicket student={student} />}
                    </div>
                </div>
            </div>
        </Messages>
    );
}
