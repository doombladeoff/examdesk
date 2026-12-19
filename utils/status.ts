import {
  CircleCheck,
  Clock,
  Minus,
  TriangleAlert,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { cn } from "./cn";

export type StatusState = "ok" | "missing" | "error" | "skipped" | "pending";

export const STATUS_LABEL: Record<StatusState, string> = {
  ok: "Обновлён",
  missing: "Не найден в базе",
  error: "Ошибка",
  skipped: "Пропущен",
  pending: "Ожидает",
};

// Классы .badge-* лежат в globals.css
const TONE: Record<StatusState, string> = {
  ok: "badge-ok",
  missing: "badge-warn",
  error: "badge-danger",
  skipped: "",
  pending: "",
};

export function badgeClass(state: StatusState) {
  return cn("badge", TONE[state]);
}

export const STATUS_ICON: Record<StatusState, LucideIcon> = {
  ok: CircleCheck,
  missing: UserX,
  error: TriangleAlert,
  skipped: Minus,
  pending: Clock,
};
