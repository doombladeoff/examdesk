import type { Student } from "./types";

const FIRST = [
  "Олександр",
  "Марія",
  "Андрій",
  "Софія",
  "Дмитро",
  "Анна",
  "Максим",
  "Вікторія",
  "Іван",
  "Олена",
];
const LAST = [
  "Коваленко",
  "Шевченко",
  "Бондаренко",
  "Ткаченко",
  "Мельник",
  "Кравченко",
  "Олійник",
  "Мороз",
  "Лисенко",
  "Руденко",
];
const GROUPS = ["ІК-31", "ІК-32", "КН-21", "КН-22", "ПІ-41", ""]; // пустая группа тоже нужна

export function makeFakeStudents(count = 50): Student[] {
  const now = Date.now();

  return Array.from({ length: count }, (_, i) => {
    const first = FIRST[i % FIRST.length];
    const last = LAST[(i * 3 + 1) % LAST.length];
    // каждый седьмой никогда не входил, остальные входили от минут до ~30 дней назад
    const neverLoggedIn = i % 7 === 0;
    const minutesAgo = ((i * 9301 + 49297) % 43200) + 1;

    return {
      id: `fake-${i + 1}`,
      name: `${last} ${first}`,
      email: `student${i + 1}@example.test`,
      group: GROUPS[i % GROUPS.length],
      lastLoginAt: neverLoggedIn
        ? null
        : new Date(now - minutesAgo * 60_000).toISOString(),
      fake: true,
    };
  });
}
