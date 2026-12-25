import { Typography } from "@/components/ui/typography";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { getDriveFileId, parseTicketLink } from "@/lib/ticketPreview";
import TicketPreview from "@/components/tickets/pdf-viewer/ticket-preview";
import type { Student } from "@/types/student";
import { StudentDetails } from "./student-details";
import { StudentHero } from "./student-hero";
import { StudentTicket } from "./student-ticket";
import { StudentPreview, TicketSessionProvider } from "./ticket-session";
import { StudentExamStatus } from "./exam-availability";
import styles from "./student-profile.module.css";

type Props = {
    /** Фото из аккаунта Google лежит в student.photo. */
    student: Student;
    /**
   * admin: страница студента в админке, с управлением билетом.
   * student: личный кабинет, только просмотр своих данных.
   */
    mode?: "admin" | "student";
    /**
   * Включает режим экзамена: студент открывает билет кнопкой (предпросмотр на странице),
   * после чего контролируется активность окна. Для администратора не включается.
   */
    monitored?: boolean;
    /** Компоновка личного кабинета на главной. */
    home?: boolean;
};

/** Страница студента: шапка, список данных, панель билета и его предпросмотр. */
export async function StudentProfile({
    student,
    mode = "admin",
    monitored = false,
    home,
}: Props) {
    const { t } = await getTranslator();
    const admin = mode === "admin";

    // Предпросмотр есть только у назначенного билета со ссылкой на файл в Drive.
    // Проверка на сервере: иначе просмотрщик и запрос PDF были бы напрасными.
    const assigned = student.ticketNumber != null || !!student.choice;
    const fileId = assigned ? getDriveFileId(student.ticketUrl) : null;

    // Режим экзамена: только студент с предпросмотром (иначе контролировать нечего)
    const exam = !admin && monitored && !!fileId;
    const examHref = exam ? parseTicketLink(student.ticketUrl)?.href : undefined;

    const content = (
        <div className={home ? `${styles.root} ${styles.home}` : styles.root}>
            <StudentHero student={student} admin={admin} home={!!home} />
            {home && !admin && <StudentExamStatus assignedName={student.examName} />}

            <div className={home ? `${styles.layout} ${styles.homeLayout}` : styles.layout}>
                {home
                    ? (
                            <>
                                <StudentTicket student={student} admin={admin} exam={exam} home />
                            </>
                        )
                    : (
                            <>
                                <StudentDetails student={student} admin={admin} />
                                <StudentTicket student={student} admin={admin} exam={exam} />
                            </>
                        )}
            </div>

            {exam && examHref && (
            // Студент: предпросмотр появляется после «Открыть билет», с него начинается контроль окна
                <StudentPreview fileId={fileId!} pageNumber={student.ticketNumber ?? 0} />
            )}
            {!(exam && examHref) && (
                fileId && !admin && (
                    <section className={styles.previewSection} aria-labelledby="ticket-preview">
                        <Typography type="body-xs" as="h2" id="ticket-preview" className="eyebrow">
                            {t("profile.preview.title")}
                        </Typography>
                        {/* Администратор смотрит билет студента, а не свой: передаём id документа */}
                        <TicketPreview fileId={fileId} uid={admin ? student.id : undefined} pageNumber={student.ticketNumber ?? 0} />
                    </section>
                )
            )}
        </div>
    );

    return (
        <Messages ns={["profile", "home"]}>
            {exam ? <TicketSessionProvider>{content}</TicketSessionProvider> : content}
        </Messages>
    );
}
