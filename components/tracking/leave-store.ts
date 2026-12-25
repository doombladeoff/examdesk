import { useSyncExternalStore } from "react";
import type { LeaveEvent } from "@/types/leave-event";

/**
 * Лента событий «студент покинул окно» для администратора. Модуль держит одно
 * общее состояние и один опрос на всё приложение: уведомления (toast) и список
 * на главной читают одни и те же данные, а страницы можно менять без потери ленты.
 *
 * Данные приходят опросом /api/exam/leave-events: права проверяются на сервере,
 * правила Firestore для браузера не нужны.
 */

export type LeaveFeed = {
    status: "idle" | "loading" | "ready" | "error";
    /** Новые сверху. */
    events: LeaveEvent[];
};

const POLL_MS = 10_000;
/** Без активного экзамена новых уходов нет: сервер только проверяет, не начался ли он. */
const IDLE_POLL_MS = 60_000;
const MAX_BACKOFF_MS = 30_000;
/** Запас назад от курсора: событие могло стать видимым позже, чем получило время. */
const OVERLAP_MS = 10_000;
const MAX_EVENTS = 100;
const EPOCH = "1970-01-01T00:00:00.000Z";

const SERVER_FEED: LeaveFeed = { status: "idle", events: [] };

let feed: LeaveFeed = SERVER_FEED;
const listeners = new Set<() => void>();
const arrivalListeners = new Set<(events: LeaveEvent[]) => void>();

const seen = new Set<string>();
let cursor = EPOCH;
let initialized = false; // первая загрузка не показывает уведомлений
let users = 0; // сколько компонентов запросили опрос
let timer: ReturnType<typeof setTimeout> | undefined;
let inFlight = false;
let examActive = true; // пока сервер не ответил иначе
let checkAgain = false; // во время запроса попросили проверить ещё раз
let denied = false; // 401/403: дальше не опрашиваем
let failures = 0;
let generation = 0; // растёт при очистке: ответ, запрошенный до неё, уже неверен

function setFeed(next: LeaveFeed) {
    feed = next;
    for (const listener of listeners) listener();
}

/** Новые записи добавляются, известные заменяются свежей версией. */
export function mergeLeaveEvents(known: LeaveEvent[], incoming: LeaveEvent[]) {
    const byId = new Map(known.map(e => [e.id, e]));
    for (const event of incoming) byId.set(event.id, event);
    return [...byId.values()];
}

async function poll() {
    if (inFlight) return;
    inFlight = true;
    const started = generation;

    try {
        const url
            = cursor === EPOCH && !initialized
                ? "/api/exam/leave-events"
                : `/api/exam/leave-events?${new URLSearchParams({
                    since: new Date(Math.max(0, Date.parse(cursor) - OVERLAP_MS)).toISOString(),
                    ...(examActive ? {} : { idle: "1" }),
                })}`;

        const res = await fetch(url, { cache: "no-store" });
        if (res.status === 401 || res.status === 403) {
            denied = true;
            setFeed({ ...feed, status: "error" });
            return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const { active, events } = (await res.json()) as { active: boolean; events: LeaveEvent[] };
        if (started !== generation) return; // курсор не сдвинут, следующий опрос всё догонит
        failures = 0;
        examActive = active;

        // Возвращение приходит как та же запись с заполненным returnedAt. Если самой записи
        // в ленте нет, она старая: в список попадёт, но это не повод для уведомления
        const since = new Date(Date.parse(cursor) - OVERLAP_MS).toISOString();
        const fresh = events.filter(e => !seen.has(e.id) && e.at > since);
        for (const e of events) {
            seen.add(e.id);
            for (const time of [e.at, e.returnedAt]) if (time && time > cursor) cursor = time;
        }

        const merged = mergeLeaveEvents(feed.events, events)
            .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
            .slice(0, MAX_EVENTS);

        const hadData = initialized;
        initialized = true;
        setFeed({ status: "ready", events: merged });

        if (hadData && fresh.length) {
            const oldestFirst = [...fresh].sort((a, b) => (a.at < b.at ? -1 : 1));
            for (const listener of arrivalListeners) listener(oldestFirst);
        }
    }
    catch {
        failures++;
        // Уже есть данные: молча повторяем. Данных нет: показываем ошибку
        setFeed({ ...feed, status: feed.events.length ? "ready" : "error" });
    }
    finally {
        inFlight = false;
    }
}

/** Убирает из ленты события, удалённые из базы (не новее cutoff). */
export function dropLeaveEvents(cutoff: string) {
    generation++;
    setFeed({ ...feed, events: feed.events.filter(e => e.at > cutoff) });
}

function nextDelay() {
    const delay = examActive ? POLL_MS : IDLE_POLL_MS;
    return failures ? Math.max(delay, Math.min(POLL_MS * 2 ** failures, MAX_BACKOFF_MS)) : delay;
}

async function tick() {
    // Скрытая вкладка администратора не опрашивает сервер; вернётся и догонит сразу
    if (document.visibilityState === "visible") await poll();
    // Пока шёл запрос, мог появиться другой таймер: опрос должен остаться один
    clearTimeout(timer);
    if (users > 0 && !denied) timer = setTimeout(tick, checkAgain && !inFlight ? 0 : nextDelay());
    if (!inFlight) checkAgain = false;
}

/** Проверить сразу, не дожидаясь очереди: вкладку открыли снова или экзамен запустили в ней. */
export function pollLeavesNow() {
    if (document.visibilityState !== "visible" || users === 0 || denied) return;
    if (inFlight) {
        checkAgain = true;
        return;
    }
    clearTimeout(timer);
    void tick();
}

/** Запускает опрос (счётчик подписчиков). Возвращает функцию остановки. */
export function startLeavePolling() {
    users++;
    if (users === 1) {
        denied = false;
        if (feed.status === "idle") setFeed({ ...feed, status: "loading" });
        document.addEventListener("visibilitychange", pollLeavesNow);
        void tick();
    }

    return () => {
        users--;
        if (users === 0) {
            clearTimeout(timer);
            document.removeEventListener("visibilitychange", pollLeavesNow);
        }
    };
}

/** Подписка на события, пришедшие после первой загрузки (для уведомлений). Старые сначала. */
export function onLeaveArrivals(callback: (events: LeaveEvent[]) => void) {
    arrivalListeners.add(callback);
    return () => {
        arrivalListeners.delete(callback);
    };
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function useLeaveFeed(): LeaveFeed {
    return useSyncExternalStore(subscribe, () => feed, () => SERVER_FEED);
}
