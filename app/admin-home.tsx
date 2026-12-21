import { LeaveEventsList } from "@/components/alerts/leave-events-list";
import { HomeActions } from "./home-actions";
import styles from "./home.module.css";
import { getExamStatus } from "@/lib/exam-status";
import { ExamControl } from "./exam-control";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";

export async function AdminHome() {
  const { t } = await getTranslator();
  const examStatus = await getExamStatus();

  return (
    <Messages ns={["home"]}>
    <div className={styles.adminHome}>
      <h1 className="sr-only">{t("home.adminHeading")}</h1>
      <ExamControl initialActive={examStatus.active} name={examStatus.name} />
      <HomeActions />
      <LeaveEventsList />
    </div>
    </Messages>
  );
}
