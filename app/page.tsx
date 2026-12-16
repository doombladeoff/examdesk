import { SiteHeader } from "@/components/header";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const { error } = await searchParams;
  const session = await getSession();

  return (
    <div className="shell">
      <SiteHeader />

      <main className="home">
        {error === "forbidden" && (
          <p className="notice" role="alert">
            У вашего аккаунта нет доступа к админ-панели.
          </p>
        )}

        <h1>Главная</h1>
        <p>
          {session
            ? `Здравствуйте, ${session.name ?? session.email}.`
            : "Войдите, чтобы продолжить."}
        </p>
      </main>
    </div>
  );
}
