import Link from "next/link";
import { ArrowUpRight, Ticket, Users } from "lucide-react";
import { getTranslator } from "@/i18n/server";
import styles from "./home.module.css";

export async function HomeActions() {
  const { t } = await getTranslator();
  const actions = [
    {
      href: "/admin/assign-tickets",
      icon: Ticket,
      title: t("shell.nav.assign"),
      description: t("home.assignHint"),
    },
    {
      href: "/admin/students",
      icon: Users,
      title: t("shell.nav.students"),
      description: t("home.studentsHint"),
    },
  ];

  return (
    <section className={styles.actions} aria-labelledby="home-admin-title">
      <h2 id="home-admin-title" className={styles.title}>{t("home.adminTitle")}</h2>
      <div className={styles.actionGrid}>
        {actions.map(({ href, icon: Icon, title, description }) => (
          <Link key={href} href={href} className={styles.action}>
            <span className={styles.actionIcon} aria-hidden><Icon size={22} /></span>
            <span className={styles.actionText}>
              <span className={styles.actionTitle}>{title}</span>
              <span className={styles.description}>{description}</span>
            </span>
            <ArrowUpRight className={styles.arrow} size={18} aria-hidden />
          </Link>
        ))}
      </div>
    </section>
  );
}
