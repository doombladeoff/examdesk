import Link from "next/link";
import { UserX } from "lucide-react";
import styles from "@/components/ui/empty-state/empty-state.module.css";
import { getTranslator } from "@/i18n/server";

export default async function StudentNotFound() {
  const { t } = await getTranslator();

  return (
    <section className="card">
      <div className={styles.root} role="status">
        <UserX className={styles.icon} aria-hidden />
        <p className={styles.title}>{t("profile.notFound.title")}</p>
        <p className={styles.text}>
          <Link href="/admin/students" className="btn btn-secondary">
            {t("profile.notFound.back")}
          </Link>
        </p>
      </div>
    </section>
  );
}
