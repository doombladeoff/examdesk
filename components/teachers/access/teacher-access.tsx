import { StatusPill } from "@/components/ui/feedback/status-pill";
import { getTranslator } from "@/i18n/server";

/** Может ли преподаватель управлять экзаменами. */
export async function TeacherAccess({ granted }: { granted: boolean }) {
    const { t } = await getTranslator();
    return <StatusPill tone={granted ? "ok" : "neutral"}>{t(granted ? "teachers.access" : "teachers.noAccess")}</StatusPill>;
}
