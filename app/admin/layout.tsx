import { requireAdmin } from "@/lib/auth";
import { SiteHeader } from "@/components/header";
import { AdminNav } from "./admin-nav";
// import styles from "./layout.module.css";
import styles from "../home.module.css";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.page}>
      <section className={styles.content}>{children}</section>
    </div>
  );
}
