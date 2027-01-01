<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
  <img src="docs/images/logo-light.svg" width="88" height="88" alt="">
</picture>

# ExamDesk

**Exam tickets without paper: a teacher starts the exam, and each student opens their own ticket.**

[![Next.js 16](https://img.shields.io/badge/Next.js-16-1d1d1f?logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React 19](https://img.shields.io/badge/React-19-1d1d1f?logo=react&logoColor=white)](https://react.dev)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-1d1d1f?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-1d1d1f?logo=firebase&logoColor=white)](https://firebase.google.com)
[![Vercel](https://img.shields.io/badge/Vercel-deployed-1d1d1f?logo=vercel&logoColor=white)](https://vercel.com)

[Українською](README.md)

[Features](#features) ·
[Getting started](#getting-started) ·
[Architecture](#architecture)

</div>

## How it works

All tickets live in one PDF on Google Drive, where **page number = ticket number**. ExamDesk gives each student a number and, while the exam is running, shows them that single page.

```mermaid
flowchart LR
    A["Import students<br/>Excel or Moodle"] --> B["Assign tickets<br/>by hand or at random"]
    B --> C["Check<br/>and start"]
    C --> D["Students open<br/>their tickets"]
    D --> E["Finish<br/>access closes"]
    E --> F["Grades<br/>and the score table"]
```

## Features

### For teachers

| Feature | What it does |
|---|---|
| **Exams** | Create, edit, copy, schedule, start and finish exams. Current and finished ones are listed separately, old ones can go to an archive and come back. |
| **Student groups** | Import a Moodle participants page, merge groups, edit the members, reuse them in any exam. |
| **Random tickets** | No repeats within a group, or none in the whole list. Tickets already assigned can stay. |
| **Check before starting** | Finds missing emails, missing or repeated tickets, and a PDF that does not open or is too short. Can give a random ticket to students who have none. |
| **Live progress** | Shows who has entered the exam and who has opened their ticket. Grades can be entered while the exam is still running. Marks students who opened their ticket on different devices: a reason to check, not proof of cheating. |
| **Overview** | Running and upcoming exams, exams that need attention, and the history of past ones. |
| **Exam report** | For every finished exam: details, the student list with grades and a timeline of who entered and opened a ticket, and when. |
| **Grades** | From 0 to 100, saved automatically. A student sees their grade only after the teacher shows it. |
| **Grade table** | One for each exam held: semester scores, the exam grade and the total. More [below](#grade-table). |
| **Student view** | Opens a student's cabinet from their profile the way they see it, read-only. |
| **Access** | Lets in single emails and whole domains besides the university one. All sessions of a person can be ended from their profile. |

### Grade table

It lives on the page of an exam that has been held and works much like Excel:

- **`.xlsx` import and export.** Values, formulas and cell colors come over from the file. A formula the site does not support becomes its value. Students are matched by name, the rest can be picked by hand.
- **Formulas.** References to cells and ranges, and the functions `SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `ROUND` and `IF`. There are hints while typing, and cells can be picked with the mouse.
- **Filling.** A formula can be dragged to the rows next to it, or repeated in the whole column or only in the selected cells.
- **Columns.** Add, rename, move, delete and resize them.
- **Right-click menu.** Copy, paste, clear and color cells, and the column actions.

Changes are saved automatically. The table has no undo.

### For students

- Sign in with Google: exams are matched by email, there is nothing to fill in.
- The exam page notices the start by itself, no reloading needed.
- The ticket opens on the page, in full screen or in a new tab.
- Finished exams are listed separately, and grades the teacher has shown appear in the student's cabinet.

### For everyone

Ukrainian, Russian and English · light and dark themes · phone and desktop layouts

## Getting started

You need **Node.js 22.13 or newer** and a [Firebase](https://console.firebase.google.com) project.

**1. Install**

```bash
git clone https://github.com/doombladeoff/examdesk.git
cd examdesk
npm install
```

**2. Set up Firebase**

- Authentication: turn on the **Google** provider.
- Google Cloud → Credentials → the OAuth web client: add `https://localhost:3000/__/auth/handler` to the authorized redirect URIs.
- Firestore: create a database.
- Project settings → Service accounts: generate a private key.

**3. Create `.env.local`**

```dotenv
# Web app: Project settings → General
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=localhost:3000
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Service account: server only
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

> [!WARNING]
> The service account key gives full access to the project. Keep it out of git: `.env*` files are already ignored.

**4. Run**

```bash
npm run dev:https
```

Open <https://localhost:3000>. Google sign-in goes through the app's own address, so it needs HTTPS locally too.

**5. Make yourself a teacher**

Try to sign in once so that the account exists (with an email outside `@nure.ua` it is refused at this point), then run:

```bash
node --env-file=.env.local scripts/set-admin.mjs teacher@example.com
```

Sign in again to get the new rights. Add `remove` after the email to take them away.

**6. Let in another email (optional)**

Only a verified `@nure.ua` email or an account with teacher rights can sign in. To let in a student with another address, add it on the **Access** page. A whole domain such as `@khnu.ua` can be allowed there too: everyone with an email on it can sign in. The account does not have to exist yet, and it gets no teacher rights. The university domain is set in [`utils/auth/allowed-email.ts`](utils/auth/allowed-email.ts).

## Preparing the files

**Tickets.** One PDF on Google Drive, one ticket per page, shared as *Anyone with the link*. Copy the link with the **Share** button.

**Students.** The first sheet of an Excel file (`.xlsx`, `.xls`) or a saved Moodle participants page (`.html`). Column names can be in Ukrainian, Russian or English:

| Data | Column |
|---|---|
| Last name | `Прізвище` · `Фамилия` · `Last name` |
| First name | `Ім'я` · `Имя` · `First name` |
| Email | `Електронна пошта` · `Адрес электронной почты` · `Email address` |
| Group | `Група` · `Группа` · `Groups` |
| Ticket number, optional | `Вибір` |

> [!IMPORTANT]
> The email must be the Google account the student signs in with. Without it they will not see the exam.

**Scores.** An Excel file (`.xlsx`, `.xls`) for the grade table. If it has several sheets, you can choose one. Columns named like `Іспит` (exam) and `Разом` (total) are not duplicated: the site's own columns replace them.

## Architecture

```mermaid
flowchart LR
    S["Student or teacher"] -->|"session cookie"| N["Next.js on Vercel"]
    S -->|"Google sign-in"| A["Firebase Auth"]
    N -->|"checks the session"| A
    N -->|"Admin SDK"| F[("Firestore")]
    N -->|"downloads the PDF"| D["Google Drive"]
    N -->|"one page only"| S
```

```text
app/          routes, layouts and API handlers
components/   UI by purpose: exams, grades, students, teachers, tickets, ui
lib/          server code: auth, Firestore, exams, grades, PDF, server actions
utils/        pure functions, most of them with tests
i18n/         uk, ru and en texts; uk is the reference
scripts/      command-line tools
types/        shared TypeScript types
```

<details>
<summary><b>Firestore collections</b></summary>

<br>

| Collection | What it stores |
|---|---|
| `users` | Accounts that have signed in, with their profile data |
| `userLogins` | The last 10 sign-ins of each person: time, device, IP address and approximate place |
| `trustedEmails` | Emails and domains besides `@nure.ua` that may sign in |
| `exam` | Exams, with `students` and `activity` subcollections (when a student entered, when and on which devices they opened the ticket) |
| `examRuns` | History of past exams |
| `examRunReports` | Student lists and activity of past exams |
| `examGrades` | Exam grades and whether the student can see them |
| `examGradeTables` | Grade tables of past exams |
| `studentGroups` | Imported groups |
| `ticketSets` | Saved links to ticket PDFs |
| `studentNotes` | Teachers' notes about students |
| `leaveEvents` | Log of leaving the exam window |

Leave tracking is off now. The switch is `LEAVE_TRACKING_ENABLED` in [`utils/tracking/leave-tracking.ts`](utils/tracking/leave-tracking.ts).

</details>

### Access and privacy

- A student gets only their own page, and only while the exam is running. With a regular Google Drive file link (`drive.google.com/file/d/…`) they never receive the link itself. Any other link is opened directly, so use that form.
- Every server action and API route checks the rights itself. Teacher rights are a Firebase Auth claim, not a database field.
- The browser never talks to Firestore, so its security rules can deny all client access.
- Every sign-in is stored with its time, device, IP address and approximate place. Only teachers see them, on the person's page.
- For an opened ticket the device and IP address are stored, and only teachers see them too. A random mark in a cookie, set at sign-in, tells browsers apart.
- When an email or a domain is no longer allowed, the open sessions of those people end. Teachers and people allowed in another way keep theirs.
- The site asks search engines not to index it.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev:https` | Development server over HTTPS, needed for sign-in |
| `npm run dev` | The same over HTTP |
| `npm run build` | Production build |
| `npm start` | Runs the production build |
| `npm test` | Tests (Vitest) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint check |
| `npm run format` | ESLint with automatic fixes |

## Deployment

The project runs on [Vercel](https://vercel.com) with no extra configuration:

1. Import the repository.
2. Add the variables from `.env.local` to the project settings, with the site's domain as `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`.
3. In Firebase, add the domain to **Authentication → Settings → Authorized domains**.
4. In Google Cloud, add `https://<domain>/__/auth/handler` to the authorized redirect URIs. The app forwards `/__/auth` to Firebase.
