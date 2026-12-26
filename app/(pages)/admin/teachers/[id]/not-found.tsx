import Link from "next/link";
import { UserX } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { getTranslator } from "@/i18n/server";

export default async function TeacherNotFound() {
    const { t } = await getTranslator();

    return (
        <section className="card">
            <EmptyState
                icon={UserX}
                title={t("teachers.notFound")}
                action={<Link href="/admin/teachers" className="btn btn-secondary">{t("teachers.back")}</Link>}
            />
        </section>
    );
}
