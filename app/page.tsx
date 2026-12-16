import { SiteHeader } from "@/components/header";
import { getSession } from "@/lib/session";
import { getUserTicket } from "@/lib/user-ticket";
import styles from "./home.module.css";
import TicketCard from "@/components/ticket-card";
import { DashboardNav } from "./dashboard-nav";
import { getIsAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

export default async function Home({ searchParams }: Props) {
  const { error } = await searchParams;
  const session = await getSession();
  const isAdmin = session ? await getIsAdmin(session.uid) : false;
  console.warn("admin", isAdmin);

  const ticket = session
    ? await getUserTicket(session.uid, session.email)
    : null;
  const displayName = session ? (session.name ?? session.email ?? "") : null;

  return (
    <div style={{ flex: 1 }}>
      {!session ? (
        <>
          <main className={styles.page}>
            <p className={styles.email}>
              Войдите, чтобы получить доступ к личному кабинету.
            </p>
          </main>
        </>
      ) : (
        <div className={styles.page}>
          {error === "forbidden" && (
            <p className="notice" role="alert">
              У вашего аккаунта нет доступа к админ-панели.
            </p>
          )}

          <section className={styles.profile}>
            {session.picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className={styles.avatar}
                src={session.picture}
                alt=""
                width={88}
                height={88}
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className={styles.avatar} aria-hidden>
                {initials(displayName) || "?"}
              </span>
            )}

            <div>
              <h1 className={styles.name}>{displayName}</h1>
              {session.email && session.name && (
                <p className={styles.email}>{session.email}</p>
              )}
            </div>
          </section>

          <TicketCard
            loading={false}
            choice={ticket?.choice}
            ticketNumber={ticket?.ticketNumber}
            ticketUrl={ticket?.ticketUrl}
          />
        </div>
      )}
    </div>
  );
}
