import Link from "next/link";
import { UserX } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { getTranslator } from "@/i18n/server";

export default async function StudentNotFound() {
    const { t } = await getTranslator();

    return (
        <section className="card">
            <EmptyState
                icon={UserX}
                title={t("profile.notFound.title")}
                action={<Link href="/admin/students" className="btn btn-secondary">{t("profile.notFound.back")}</Link>}
            />
        </section>
    );
}
