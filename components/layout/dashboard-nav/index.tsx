"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, LayoutDashboard, Menu, ShieldCheck, Ticket, Users, type LucideIcon } from "lucide-react";
import { useI18n } from "@/i18n/client";
import { Avatar } from "@/components/ui/avatar";
import type { MessageKey } from "@/i18n/types";
import styles from "./dashboard-nav.module.css";

type Item = { href: string; label: MessageKey; icon: LucideIcon };
const profile: Item = { href: "/", label: "shell.nav.profile", icon: LayoutDashboard };
const assignment: Item = { href: "/admin/assign-tickets", label: "shell.nav.assign", icon: Ticket };
const students: Item = { href: "/admin/students", label: "shell.nav.students", icon: Users };

export function DashboardNav({ isAdmin, account }: {
  isAdmin: boolean; account: { name?: string; email?: string; photo?: string };
}) {
  const { t } = useI18n();
  const pathname = usePathname();
  const onAssignment = pathname === assignment.href;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(onAssignment);
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (onAssignment) setAssignOpen(true);
  }, [onAssignment]);

  useEffect(() => {
    if (!onAssignment) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const second = document.getElementById("step-2");
      const headerHeight = document.querySelector("header")?.getBoundingClientRect().height ?? 64;
      const atBottom = window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      setStep(second && (second.getBoundingClientRect().top <= headerHeight + 32 || atBottom) ? 2 : 1);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [onAssignment]);

  function link({ href, label, icon: Icon }: Item) {
    const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
    return <Link href={href} className={styles.link} data-active={active}
      aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)}>
      <span className={styles.linkIcon}><Icon size={19} aria-hidden /></span>
      <span className={styles.linkLabel}>{t(label)}</span>
    </Link>;
  }

  return <nav className={styles.nav} aria-label={t("shell.nav.aria")} data-nav>
    <div className={styles.navHeading}>
      <span className={styles.headingIcon} aria-hidden><ShieldCheck size={20} /></span>
      <span>{t("shell.nav.admin")}</span>
    </div>
    <button type="button" className={styles.mobileToggle} aria-expanded={mobileOpen}
      onClick={() => setMobileOpen(value => !value)}>
      <Menu size={19} aria-hidden /> <span>{t("shell.nav.menu")}</span>
      <ChevronDown className={styles.chevron} size={17} aria-hidden />
    </button>
    {isAdmin && <div className={styles.items} data-open={mobileOpen}>
      <div className={styles.primary}>{link(profile)}</div>
      <div className={styles.section}>
        <p className={styles.sectionLabel}>{t("shell.nav.management")}</p>
        <div className={styles.group}>
          <div className={styles.parent} data-active={onAssignment}>
            {link(assignment)}
            <button type="button" className={styles.expand} aria-label={t("shell.nav.assign")}
              aria-expanded={assignOpen} aria-controls="assignment-submenu" onClick={() => setAssignOpen(value => !value)}>
              <ChevronDown className={styles.chevron} size={16} aria-hidden />
            </button>
          </div>
          <div id="assignment-submenu" className={styles.subLinks} hidden={!assignOpen}>
            {([1, 2] as const).map(n => <Link key={n} href={`/admin/assign-tickets#step-${n}`}
              data-active={onAssignment && step === n}
              aria-current={onAssignment && step === n ? "location" : undefined}
              onClick={() => { setStep(n); setMobileOpen(false); }}>
              {t(n === 1 ? "shell.nav.assignAnswers" : "shell.nav.assignLinks")}
            </Link>)}
          </div>
          {link(students)}
        </div>
      </div>
      <div className={styles.account}>
        <Avatar name={account.name ?? ""} email={account.email} photo={account.photo} eager />
        <div className={styles.accountText}>
          <strong>{account.name || account.email || t("shell.nav.admin")}</strong>
          {account.name && account.email && <span>{account.email}</span>}
        </div>
      </div>
    </div>}
  </nav>;
}
