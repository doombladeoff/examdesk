import type { ExamDevice } from "@/types/exam-activity";

/** Устройство в базе. id: случайная метка браузера, пустая у тех, кто вошёл до её появления. */
export type StoredDevice = ExamDevice & { id: string };

/** Больше не хранится: для вывода «устройства разные» хватает и двух. */
const MAX_DEVICES = 5;

/** Без метки в одном из двух случаев остаётся сравнить браузер и систему. */
function isSame(a: StoredDevice, b: StoredDevice) {
    return a.id && b.id ? a.id === b.id : a.browser === b.browser && a.system === b.system;
}

/** Список с новым устройством. null: менять нечего. */
export function addDevice(known: StoredDevice[], device: StoredDevice): StoredDevice[] | null {
    // Сначала по метке: одинаковый браузер без метки может быть чужим
    const index = known.findIndex(item => item.id && item.id === device.id);
    if (index >= 0) return null;
    const similar = known.findIndex(item => isSame(item, device));
    if (similar < 0) return known.length < MAX_DEVICES ? [...known, device] : null;
    if (known[similar].id || !device.id) return null;
    // Браузер получил метку при новом входе: запоминаем её, чтобы следующий такой же не сошёл за него
    return known.map((item, i) => i === similar ? { ...item, id: device.id } : item);
}

/** Устройства из документа базы. Метка браузера на страницу не попадает. */
export function readDevices(value: unknown): ExamDevice[] {
    if (!Array.isArray(value)) return [];
    const text = (item: unknown) => typeof item === "string" ? item : "";
    return value.map(item => ({ browser: text(item?.browser), system: text(item?.system), ip: text(item?.ip), at: text(item?.at) }));
}
