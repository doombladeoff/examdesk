/** Один вход на сайт. Пустая строка: определить не удалось. */
export type Login = {
    /** ISO. */
    at: string;
    browser: string;
    system: string;
    ip: string;
    /** Город по адресу в сети, латиницей. Приблизительно: это может быть город провайдера. */
    city: string;
    /** Код страны, например UA. */
    country: string;
};
