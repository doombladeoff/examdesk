import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "./admin-nav";
import { SiteHeader } from "@/components/header";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="shell shell-wide">
      <SiteHeader />

      <div className="admin">
        <AdminNav />
        <section className="admin-content">{children}</section>
      </div>
    </div>
  );
}
