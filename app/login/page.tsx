import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { safeNextPath } from "@/lib/paths";
import { LoginButton } from "./login-button";
import styles from "./login.module.css";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  const target = safeNextPath(next, "/");

  const session = await getSession();
  if (session) redirect(target);

  return (
    <main className={styles.login}>
      <h1>Вход</h1>
      <p>Войдите аккаунтом Google, чтобы продолжить.</p>

      <LoginButton next={target} />
    </main>
  );
}
