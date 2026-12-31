/** Всё, что ещё не дошло до сервера. */
const unsaved = new Set<unknown>();

function warn(event: BeforeUnloadEvent) {
    event.preventDefault();
}

/** Пока хоть что-то не сохранено, браузер переспрашивает перед закрытием вкладки. key: чьё это изменение. */
export function setUnsaved(key: unknown, active: boolean) {
    if (active === unsaved.has(key)) return;
    if (active) unsaved.add(key);
    else unsaved.delete(key);
    // Лишний обработчик мешает браузеру быстро возвращать страницу по кнопке «Назад»
    if (unsaved.size) window.addEventListener("beforeunload", warn);
    else window.removeEventListener("beforeunload", warn);
}
