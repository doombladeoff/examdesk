export type ClassValue = string | false | null | undefined;

/** Склеивает классы, пропуская пустые значения: cn("a", cond && "b"). */
export function cn(...values: ClassValue[]) {
    return values.filter(Boolean).join(" ");
}
