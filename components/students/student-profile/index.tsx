import { Messages } from "@/i18n/messages-provider";
import type { Student } from "@/types/student";
import { StudentDetails } from "./student-details";
import { StudentHero } from "./student-hero";
import { StudentTicket } from "./student-ticket";
import styles from "./student-profile.module.css";

/** Страница студента у администратора: шапка, данные и управление билетом. */
export function StudentProfile({ student }: { student: Student }) {
    return (
        <Messages ns={["profile"]}>
            <div className={styles.root}>
                <StudentHero student={student} />
                <div className={styles.layout}>
                    <StudentDetails student={student} />
                    <StudentTicket student={student} />
                </div>
            </div>
        </Messages>
    );
}
