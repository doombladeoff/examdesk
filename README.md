<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
  <img src="docs/images/logo-light.svg" width="88" height="88" alt="">
</picture>

# ExamDesk

**Екзаменаційні білети без паперу: викладач починає іспит, а кожен студент відкриває свій білет.**

[![Next.js 16](https://img.shields.io/badge/Next.js-16-1d1d1f?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-1d1d1f?logo=react&logoColor=white)](https://react.dev)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-1d1d1f?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-1d1d1f?logo=firebase&logoColor=white)](https://firebase.google.com)
[![Vercel](https://img.shields.io/badge/Vercel-deployed-1d1d1f?logo=vercel&logoColor=white)](https://vercel.com)

[English](README.en.md)

[Можливості](#можливості) ·
[Швидкий старт](#швидкий-старт) ·
[Архітектура](#архітектура)

</div>

## Як це працює

Усі білети лежать в одному PDF на Google Drive, де **номер сторінки = номер білета**. ExamDesk призначає кожному студентові номер і, поки триває іспит, показує йому лише цю сторінку.

```mermaid
flowchart LR
    A["Імпорт студентів<br/>Excel або Moodle"] --> B["Призначення білетів<br/>вручну чи випадково"]
    B --> C["Перевірка<br/>і початок"]
    C --> D["Студенти відкривають<br/>свої білети"]
    D --> E["Завершення<br/>доступ закрито"]
```

## Можливості

### Для викладачів

| Можливість | Що робить |
|---|---|
| **Іспити** | Створення, редагування, копіювання, розклад, початок і завершення. Старі іспити можна перенести в архів і повернути. |
| **Групи студентів** | Імпорт сторінки учасників із Moodle, об'єднання груп, редагування складу. Групу можна вибрати в будь-якому іспиті. |
| **Випадкові білети** | Без повторів у межах групи або в усьому списку. Уже призначені білети можна залишити. |
| **Перевірка перед початком** | Знаходить студентів без пошти, відсутні й повторні білети, а також PDF, який не відкривається або має замало сторінок. |
| **Хід іспиту** | Показує, хто увійшов і хто відкрив свій білет. |
| **Огляд** | Поточні та найближчі іспити, іспити, які потребують уваги, та історія проведених. |
| **Звіт про іспит** | Для кожного завершеного іспиту: підсумки, список студентів і стрічка подій, хто й коли увійшов та відкрив білет. |

### Для студентів

- Вхід через Google: іспити знаходяться за поштою, нічого заповнювати не треба.
- Сторінка іспиту сама помічає його початок, оновлювати її не потрібно.
- Білет відкривається на сторінці, на весь екран або в новій вкладці.

### Для всіх

Українська, російська та англійська мови · світла й темна теми · вигляд для телефона та комп'ютера

## Швидкий старт

Потрібні **Node.js 20.9 або новіший** і проєкт у [Firebase](https://console.firebase.google.com).

**1. Встановіть**

```bash
git clone https://github.com/doombladeoff/examdesk.git
cd examdesk
npm install
```

**2. Налаштуйте Firebase**

- Authentication: увімкніть вхід через **Google**.
- Google Cloud → Credentials → вебклієнт OAuth: додайте `https://localhost:3000/__/auth/handler` до дозволених адрес перенаправлення (Authorized redirect URIs).
- Firestore: створіть базу даних.
- Project settings → Service accounts: створіть приватний ключ.

**3. Створіть `.env.local`**

```dotenv
# Вебзастосунок: Project settings → General
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=localhost:3000
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Сервісний акаунт: лише для сервера
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

> [!WARNING]
> Ключ сервісного акаунта дає повний доступ до проєкту. Не додавайте його в git: файли `.env*` уже в `.gitignore`.

**4. Запустіть**

```bash
npm run dev:https
```

Відкрийте <https://localhost:3000>. Вхід через Google проходить через адресу самого застосунку, тому HTTPS потрібен і локально.

**5. Надайте собі права викладача**

Увійдіть один раз, щоб акаунт з'явився, а потім виконайте:

```bash
node --env-file=.env.local scripts/set-admin.mjs teacher@example.com
```

Увійдіть знову, щоб отримати нові права. Щоб забрати їх, додайте `remove` після пошти.

## Підготовка файлів

**Білети.** Один PDF на Google Drive, один білет на сторінку, доступ *Усі, хто має посилання*. Скопіюйте посилання кнопкою **Поділитися**.

**Студенти.** Перший аркуш файлу Excel (`.xlsx`, `.xls`) або збережена сторінка учасників Moodle (`.html`). Назви стовпців можуть бути українською, російською чи англійською:

| Дані | Стовпець |
|---|---|
| Прізвище | `Прізвище` · `Фамилия` · `Last name` |
| Ім'я | `Ім'я` · `Имя` · `First name` |
| Пошта | `Електронна пошта` · `Адрес электронной почты` · `Email address` |
| Група | `Група` · `Группа` · `Groups` |
| Номер білета, необов'язково | `Вибір` |

> [!IMPORTANT]
> Пошта має збігатися з акаунтом Google, через який входить студент. Без неї він не побачить іспит.

## Архітектура

```mermaid
flowchart LR
    S["Студент або викладач"] -->|"cookie сесії"| N["Next.js на Vercel"]
    S -->|"вхід через Google"| A["Firebase Auth"]
    N -->|"перевіряє сесію"| A
    N -->|"Admin SDK"| F[("Firestore")]
    N -->|"завантажує PDF"| D["Google Drive"]
    N -->|"лише одна сторінка"| S
```

```text
app/          маршрути, макети й обробники API
components/   інтерфейс за призначенням: іспити, студенти, викладачі, білети, ui
lib/          серверний код: вхід, Firestore, іспити, PDF, серверні дії
utils/        чисті функції, більшість із тестами
i18n/         тексти uk, ru та en; основна мова uk
scripts/      інструменти командного рядка
types/        спільні типи TypeScript
```

<details>
<summary><b>Колекції Firestore</b></summary>

<br>

| Колекція | Що зберігає |
|---|---|
| `users` | Акаунти, які входили в систему, і дані їхніх профілів |
| `exam` | Іспити з підколекціями `students` та `activity` |
| `examRuns` | Історія проведених іспитів |
| `examRunReports` | Списки студентів і їхня активність на проведених іспитах |
| `studentGroups` | Імпортовані групи |
| `ticketSets` | Збережені посилання на PDF із білетами |
| `studentNotes` | Нотатки викладачів про студентів |
| `leaveEvents` | Журнал виходів із вікна іспиту |

Відстеження виходів зараз вимкнено. Перемикач: `LEAVE_TRACKING_ENABLED` у файлі [`utils/tracking/leave-tracking.ts`](utils/tracking/leave-tracking.ts).

</details>

### Доступ і приватність

- Студент отримує лише свою сторінку і лише поки триває іспит. Якщо вказано звичайне посилання на файл Google Drive (`drive.google.com/file/d/…`), саме посилання студентові не передається. Будь-яке інше посилання відкривається напряму, тож використовуйте саме такий вигляд.
- Кожна серверна дія і кожен маршрут API самі перевіряють права. Права викладача зберігаються в Firebase Auth (custom claim), а не в базі даних.
- Браузер ніколи не звертається до Firestore напряму, тому правила безпеки можуть забороняти клієнтам будь-який доступ.
- Сайт просить пошукові системи не індексувати його.

## Команди

| Команда | Що робить |
|---|---|
| `npm run dev:https` | Сервер розробки через HTTPS, потрібен для входу |
| `npm run dev` | Те саме через HTTP |
| `npm run build` | Збірка для продакшену |
| `npm start` | Запуск готової збірки |
| `npm test` | Тести (Vitest) |
| `npm run typecheck` | Перевірка TypeScript |
| `npm run lint` | Перевірка ESLint |
| `npm run format` | ESLint з автоматичними виправленнями |

## Розгортання

Проєкт працює на [Vercel](https://vercel.com) без додаткових налаштувань:

1. Імпортуйте репозиторій.
2. Додайте змінні з `.env.local` у налаштування проєкту. У `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` вкажіть домен сайту.
3. У Firebase додайте домен у **Authentication → Settings → Authorized domains**.
4. У Google Cloud додайте `https://<домен>/__/auth/handler` до дозволених адрес перенаправлення. Застосунок передає `/__/auth` до Firebase.
