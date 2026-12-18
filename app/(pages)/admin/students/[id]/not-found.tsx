import Link from "next/link";
import { UserX } from "lucide-react";
import styles from "@/components/ui/empty-state/empty-state.module.css";

export default function StudentNotFound() {
  return (
    <section className="card">
      <div className={styles.root} role="status">
        <UserX className={styles.icon} aria-hidden />
        <p className={styles.title}>Студент не найден</p>
        <p className={styles.text}>
          <Link href="/admin/students" className="btn btn-secondary">
            К списку студентов
          </Link>
        </p>
      </div>
    </section>
  );
}
