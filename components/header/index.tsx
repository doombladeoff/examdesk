import Link from "next/link";
import { getSession } from "@/lib/session";
import { signOutAction } from "@/app/actions";
import { getIsAdmin } from "@/lib/auth";

export async function SiteHeader() {
  const session = await getSession();
  const admin = session ? await getIsAdmin(session.uid) : false;

  return (
    <header className="bar">
      <Link href="/" className="brand">
        ExamDesk
      </Link>

      <nav aria-label="Основная навигация">
        {admin && (
          <Link href="/admin" className="nav-link">
            Админ-панель
          </Link>
        )}

        {session ? (
          <form action={signOutAction}>
            <button className="ghost-btn" type="submit">
              Выйти
            </button>
          </form>
        ) : (
          <Link href="/login?next=/" className="ghost-btn">
            Войти
          </Link>
        )}
      </nav>
    </header>
  );
}
