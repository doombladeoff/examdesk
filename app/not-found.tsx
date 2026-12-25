import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { EmptyState } from "@/components/ui/feedback/empty-state";
import { getTranslator } from "@/i18n/server";

export default async function NotFound() {
    const { t } = await getTranslator();

    return (
        <section className="card">
            <EmptyState
                icon={FileQuestion}
                title={t("shell.notFound.title")}
                action={<Link href="/" className="btn btn-secondary">{t("shell.notFound.home")}</Link>}
            >
                {t("shell.notFound.text")}
            </EmptyState>
        </section>
    );
}
