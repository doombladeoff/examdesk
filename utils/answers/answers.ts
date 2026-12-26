import type { Answer } from "@/types/answer";

const norm = (s: unknown) =>
    String(s ?? "")
        .replace(/\s+/g, " ")
        .trim();

// Находим значение колонки по имени, игнорируя лишние пробелы и регистр
function pick(row: Record<string, unknown>, ...names: string[]) {
    const keys = Object.keys(row);
    for (const n of names) {
        const k = keys.find(key => norm(key).toLowerCase() === n.toLowerCase());
        if (k) return norm(row[k]);
    }
    return "";
}

export function parseAnswerRows(rows: Record<string, unknown>[]): Answer[] {
    return rows
        .map((row) => {
            const surname = pick(row, "Прізвище", "Фамилия", "Last name");
            const firstName = pick(row, "Ім'я", "Ім’я", "Имя", "First name");
            const choice = pick(row, "Вибір");
            const match = choice.match(/\d+/);
            return {
                name: [surname, firstName].filter(Boolean).join(" "),
                email: pick(row, "Електронна пошта", "Адрес электронной почты", "Email address"),
                group: pick(row, "Група", "Группа", "Групи", "Группы", "Groups"),
                choice,
                ticketNumber: match ? Number(match[0]) : null,
            };
        })
        .filter(a => a.name || a.email);
}
