import { redirect } from "next/navigation";
import { getSession, safeNextPath } from "@/lib/session";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { LogoMark } from "@/components/ui/logo-mark";
import { cn } from "@/utils/cn";
import styles from "./login.module.css";

type Props = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  const target = safeNextPath(next, "/");

  const session = await getSession();
  if (session) redirect(target);

  return (
    <div className={styles.login}>
      <LogoMark size="lg" />
      <h1 className={styles.title}>Вход</h1>
      <p className={cn("muted", styles.text)}>
        Войдите аккаунтом Google, чтобы продолжить.
      </p>

      <GoogleAuthButton next={target} />
    </div>
  );
}
