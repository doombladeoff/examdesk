// import Image from "next/image";
// import { UserRound } from "lucide-react";
import { getSession } from "@/lib/session";
// import { cn } from "@/utils/cn";
import { DashboardNav } from ".";
import styles from "./dashboard-nav.module.css";

export async function DashboardNavServer() {
  const session = await getSession();
  if (!session) return null;

  return (
    <aside className={styles.nav}>
      {/* Профиль приходит после скелетона: появляется через fade, без прыжка */}
      {/*<div className={cn(styles.profile, "fade-in")}>
        <div className={styles.avatar}>
          {session.picture ? (
            <Image
              src={session.picture}
              width={56}
              height={56}
              quality={75}
              alt="Фото профиля"
              className={styles.avatarImage}
              loading="eager"
            />
          ) : (
            <UserRound size={26} aria-hidden />
          )}
        </div>

        <div className={styles.profileInfo}>
          <p className={styles.name}>{session.name || "Пользователь"}</p>
          {session.email && <p className={styles.email}>{session.email}</p>}
        </div>
      </div>*/}

      <DashboardNav isAdmin={session.isAdmin} />
    </aside>
  );
}
