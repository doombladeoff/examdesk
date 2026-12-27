const digits = (value: string, max: number) => value.replace(/\D/g, "").slice(0, max);

/** Двоеточие ставится само: «1030» становится «10:30», «930» становится «9:30». */
export function typeTime(raw: string) {
    const [head, ...rest] = raw.split(/[:.]/);
    if (rest.length) {
        return `${digits(head, 2)}:${digits(rest.join(""), 2)}`;
    }
    const value = digits(raw, 4);
    if (value.length <= 2) return value;
    const hours = Number(value.slice(0, 2)) > 23 ? 1 : 2;
    return `${value.slice(0, hours)}:${value.slice(hours, hours + 2)}`;
}

/** Когда ввод закончен: «9» становится «09:00», «9:30» становится «09:30». */
export function completeTime(value: string) {
    const [hours, minutes = ""] = value.split(":");
    if (!hours) return "";
    return `${hours.padStart(2, "0")}:${minutes.padEnd(2, "0")}`;
}
