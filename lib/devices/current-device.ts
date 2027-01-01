import "server-only";
import { cookies, headers } from "next/headers";
import type { StoredDevice } from "@/utils/devices/devices";
import { readLoginSource } from "@/utils/logins/login-source";

/** Случайная метка браузера. Ставится при входе и переживает выход, о человеке ничего не говорит. */
export const DEVICE_COOKIE = "device";
export const DEVICE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

const MARK = /^[a-f0-9-]{36}$/;

/** Метка из cookie. Пустая строка, если её нет или её подменили. */
export async function readDeviceMark() {
    const mark = (await cookies()).get(DEVICE_COOKIE)?.value ?? "";
    return MARK.test(mark) ? mark : "";
}

/** Устройство, с которого пришёл этот запрос. Вызывать до ответа: внутри after заголовки недоступны не везде. */
export async function currentDevice(): Promise<StoredDevice> {
    const [id, source] = await Promise.all([readDeviceMark(), headers().then(readLoginSource)]);
    const { browser, system, ip } = source;
    return { id, browser, system, ip, at: new Date().toISOString() };
}
