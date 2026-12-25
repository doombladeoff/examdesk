# Optimize the code and polish the design

Status: waiting for the owner's approval. No application code has been changed.

## Current state

Next.js 16.5.2 (App Router, Turbopack), React 19, Firebase Auth + Firestore,
CSS Modules over global tokens, own i18n (uk / ru / en), hosted on Vercel.

Measured on 2026-12-25, on the working tree with the owner's uncommitted edits:

- `tsc --noEmit`: clean. `next build`: passes.
- `eslint`: 72 errors, all formatting, all in `components/ui/button/index.tsx`.
- 25 files (about 2,160 lines) are not reachable from any route.
- `npm audit`: 1 high (`xlsx`), with no fix on npm.
- `/login` loads about 234 KB of compressed JS.
- There are no tests and no test runner.

Only `/login` was viewed in a browser. Findings about signed-in screens come
from reading the code.

### Bugs

1. "Clear log" on `/exam/tracking` only closes the dialog. Nothing is deleted
   (`components/alerts/leave-events-list.tsx`).
2. Login times in the student list and profile are shown in UTC; the tracking
   log uses local time. For Ukraine the first two are 2-3 hours behind.
3. `/exam/*` and `/student/exam/*` have no loading state, and there is no
   `error.tsx` anywhere, so a Firestore failure shows the default error page.

### Cost and performance

4. An open student exam page polls the status every 5 s, and each poll reads
   two Firestore documents. 100 students for one hour is up to 144,000 reads.
5. The student list re-renders every row on each checkbox change.
6. `proxy.ts` and `lib/roles.ts` log user ids and admin documents in production.
7. `bodySizeLimit: "12mb"` is above Vercel's 4.5 MB request limit, so it has no
   effect there.
8. `tailwindcss` and `@tailwindcss/turbopack` are installed but not used.

### Structure and design

9. Reusable code lives in `app/` (home, server actions), and shared pieces are
   repeated: back link (3 pages), exam status pill (3 variants), page header,
   icon tile, email and exam-id validation, Firestore batches of 400.
10. Radii, type sizes and status colours are hard-coded in many modules. An
    exam's active state looks different in the admin and student lists.
11. In the exam list, "Finish" and "Delete" are both solid red, so the
    destructive action does not stand out.
12. The login page relies on a glow and a gradient strip and does not say what
    the product is.

## Tasks

One branch, `refactor/optimize-and-polish`; one commit per task. Each task is
checked with `tsc`, `eslint` on the changed files, and the related tests.

1. **Baseline.** Commit the owner's 12 modified files first, as their own
   commit, then fix the formatting of `button/index.tsx`.
2. **Test runner.** Add Vitest. Cover `utils/answers`, `utils/date`,
   `lib/ticketPreview`, `safeNextPath` and the new validators.
3. **Remove dead code.** Delete the 25 unreachable files (the old
   `components/assign-tickets` flow, `app/exam-control`, `app/rename-exam`,
   `app/exam-actions`, ...), then unused CSS classes, translations, and the
   unused student branches of `StudentProfile`. Redirects from old URLs stay.
4. **Structure.** Move `app/home*` to `components/home` and server actions to
   `lib/actions`. Extract `BackLink`, `PageHeader`, `IconTile`, `StatusPill` to
   `components/ui`; validators to `utils`; batch writes to `lib/firebase`.
5. **Bugs.** Make "Clear log" really delete events (admin-only, in batches);
   show times in the viewer's time zone without hydration errors; add
   `loading.tsx` and `error.tsx`.
6. **Firestore reads.** Cache the exam and the assignment for a few seconds
   and invalidate them when an admin starts, stops, edits or deletes an exam.
   Access checks for the PDF itself stay uncached.
7. **Rendering and Vercel.** Memoize student rows, remove noisy logs, correct
   the config, and drop Tailwind.
8. **xlsx.** Replace the npm build with the patched release that SheetJS
   publishes on its own CDN (`cdn.sheetjs.com`), pinned by version.
9. **Design.** Keep the blue identity and both themes.
   - One scale for radii, type and status colours in `globals.css`.
   - One typeface with full Ukrainian support through `next/font`, so Windows
     and macOS look the same.
   - Exam list: clear status, one primary action per row, quiet delete button.
   - Exam form: tidier steps, a usable student table on phones, errors beside
     the field they belong to.
   - Student home and ticket: the exam and its state first, then the ticket.
   - Login: product name and purpose, no glow.
   - Phone: touch targets of at least 44 px, 16 px inputs, safe areas.
10. **Final check.** Tests, full lint, build, `/code-review`, and a browser
    pass at 1440 px and 390 px in both themes.

## Needed from the owner

- Signed-in screens can be checked only after the owner signs in to the local
  app in the browser pane. It uses the Firebase project from `.env.local`, so
  checks there will be read-only: no exams created, stopped or deleted.
- The Firestore region, to choose the matching Vercel function region.

## Skills

`SKILLS-SETUP.md` installs third-party skills into `.claude/skills` from
`vercel-labs/agent-skills`, `vercel-labs/skills`, `emilkowalski/skills` and
`coreyhaines31/marketingskills`, installs `@playwright/cli` globally, and
enables the `superpowers` plugin. The marketing set is not useful here: the
app is private and sets `noindex`. Proposed: install everything except that set.

Used for this work: `superpowers`, `vercel-react-best-practices`,
`vercel-composition-patterns`, `emil-design-eng`, `mobile-native`, `break-ui`,
`web-design-guidelines`, `playwright-cli`.

## Out of scope

Changing the Firestore data model, pushing, opening a PR, and deploying.
