import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { Messages } from "@/i18n/messages-provider";
import { getTranslator } from "@/i18n/server";
import { Typography } from "@/components/ui/typography";
import { LeaveEventsList } from "@/components/alerts/leave-events-list";
import styles from "@/components/exams/exams.module.css";

export default async function TrackingPage() {
    if (!(await getSession())?.isAdmin) redirect("/");
    const { t } = await getTranslator();
    return (
        <Messages ns={["shell", "common"]}>
            <div className={styles.page}>
                <Typography type="h1">{t("shell.nav.tracking")}</Typography>
                <LeaveEventsList />
            </div>
        </Messages>
    );
}
