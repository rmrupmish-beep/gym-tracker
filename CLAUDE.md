# Gym Tracker: project spec

A personal gym-logging app for one user (me), used on my iPhone **in the gym**.
Its only job: show me what I did last time for each exercise so I can do
**progressive overload**, and let me log today's session in a few taps.

Simple, fast and one-handed matters more than having lots of features.

---

## 1. Platform & tech stack

- Target device: **iPhone 13 Pro** (390×844 viewport).
- **Progressive Web App (PWA)** that must work equally well in **Safari and Chrome on iOS**
  and when added to the Home Screen from either browser.
  It must open full-screen (`display: standalone`), have an app icon, and
  **work 100% offline** after the first load.
- **Vite + React + TypeScript**.
- **vite-plugin-pwa** for the manifest and service worker (precache everything).
- **IndexedDB via Dexie** for all data. Call `navigator.storage.persist()` on start-up.
  No backend, no accounts, no network calls at runtime.
- **Vitest** for unit tests (data logic). **Playwright** for end-to-end tests
  using the `iPhone 13 Pro` device profile, run in **two projects: WebKit and Chromium**.
  Both must pass.
- Use only web features supported by iOS Safari. On iPhone, Chrome also runs on
  Apple's WebKit engine, so this covers both. Don't rely on Chrome-only APIs.
- **Prettier** for formatting. **ESLint** with the Vite defaults.
- Deploy to **GitHub Pages** via a GitHub Actions workflow (set the Vite `base`
  to the repo name).
- Keep dependencies minimal. Ask me before adding any library not listed here.

## 2. Design rules (non-negotiable)

- Designed for an iPhone held in **one hand, with sweaty fingers, between sets**.
- Tap targets at least **48×48 px**; primary actions in the **bottom half** of the screen.
- Respect iPhone safe areas (notch / home indicator).
- Large, high-contrast numbers. Dark theme by default.
- **No typing for normal use.** Numbers change with − / + steppers and quick buttons.
  Typing is only allowed in the exercise editor and notes.
- Every log screen is **prefilled with last time's numbers**, so the most common
  action ("same as last time") is a single tap.
- Secondary info (notes, dates, full history) is hidden behind a tap and never
  shown by default.
- Auto-save everything immediately. Closing the app mid-workout must lose nothing,
  and reopening it resumes the session in progress.

## 3. Core concepts & data model

### Exercise
| Field | Meaning |
|---|---|
| `name` | e.g. "Face pulls" |
| `day` | `upper`, `lower`, or `both` (abs) |
| `role` | `core` (I do it every session), `swap` (rotates in and out), or `abs` (once at the end of every session) |
| `structure` | `normal`, `dropset`, or `circuit` (see below) |
| `weightMode` | `same` (one weight for all sets) or `perSet` (each set has its own weight). **Fixed per exercise**, editable in the editor |
| `loadType` | `weight` (more is progress), `assist` (assisted machine: **less is progress**), or `bodyweight` |
| `weightStep` | the machine's increment in kg (e.g. 2.5, 1.25, 7). Used by the quick buttons |
| `parts` | for `dropset`/`circuit`: the ordered list of parts that make up ONE set (label, plus `loadType` and the unit `reps` or `pulses`) |
| `variants` | optional, e.g. Hip thrust → "Machine" / "Smith". **Each variant has its own history and its own weightStep.** I pick the variant when I start the exercise |
| `notes` | free text (machine settings etc.), hidden behind an ⓘ button |
| `baseline` | starting numbers, used only to prefill until the first real log exists |
| `archived` | hidden from lists but history is kept |

### Set structure: every set is made of 1+ parts
One model handles everything:
- **normal**: a set has 1 part → `21 kg × 8`
- **dropset**: a set has several parts with dropping weight → `35 kg × 10 → 10 kg × 8 → BW × 6`
- **circuit**: a set has fixed parts done in a row → `12 full → 6 mini → 4 lower → hold 20 pulses`

Each part logs `{ weight?: number, reps: number }`. The unit for `reps` is either
**reps** or **pulses**.

### Session
`{ id, date, day: 'upper'|'lower', entries[], finishedAt? }`
Each entry is `{ exerciseId, variantId?, sets: [{ parts: [{ weight?, reps }] }] }`.

**"Last time"** for an exercise = the most recent finished session entry for that
`exerciseId` + `variantId`. Different exercises **never** share history. (For example, the
upper and lower back extensions are two separate exercises.)

## 4. Screens & flow

1. **Home.** Two big buttons: **Upper** / **Lower**. If a session is in progress,
   show **"Resume session"** instead. Small links: History, Exercises, Backup.
2. **Session screen.** One list for the chosen day:
   - **Core** exercises first, then **Swap** exercises, then **Abs** at the bottom.
   - Each row shows the name and a compact **last-time summary**
     (e.g. `21 kg · 8/9/10`, or for drop sets `35→10→BW · 10/8/6 ×3`).
   - Swap rows also show a subtle "last done 9 days ago". The swap exercises I've
     done least recently get a small "due" dot, because I usually do **4–5
     exercises + abs** per session and want to rotate the swaps.
   - Tapping a row opens the logger. Logged rows get a ✓ and show today's numbers.
   - Exercise order doesn't matter; I can do any of them in any order.
   - A **Finish session** button at the bottom. Unlogged exercises are simply skipped.
3. **Logger** (bottom sheet or full screen, one-handed):
   - Prefilled with last time (or the baseline).
   - Quick buttons in one row:
     - **Same as last time** (logs it immediately and closes)
     - **+ weight** (adds this exercise's `weightStep` to every set's weight;
       for `assist` it is shown as **− assist** and subtracts)
     - **+1 rep** (adds a rep to the set with the fewest reps; ties go to the first one)
     - **+1 set** (copies the last set)
   - Below: each set as a row with − / + steppers for weight (by `weightStep`)
     and reps. In `same` mode there is one shared weight stepper and per-set
     reps. Drop sets and circuits show their parts indented under each set.
   - Variant picker at the top for exercises with variants (defaults to the last used one).
   - ⓘ button reveals notes and "last done on <date>".
   - **Save** button at the bottom.
   - Show a small "↑ progress" badge when today beats last time
     (more weight, reps or sets, or less assistance).
4. **History.** List of past sessions; tap one to see what I did. Per-exercise
   history is reachable from the logger's ⓘ panel. No charts in v1.
5. **Exercises (editor).** Add / edit / archive / reorder exercises, with all fields
   from §3. Plain forms are fine here.
6. **First-run setup.** On first launch, load the seed list (§6) and show a
   "Set your machine steps" screen: every exercise with a `weightStep` input
   (the seed values are prefilled guesses I confirm or change).
7. **Backup.**
   - **Export**: creates `gym-backup-YYYY-MM-DD.json` and opens the iOS share
     sheet (Web Share API with a file; fall back to a download).
   - **Import**: opens the file picker, validates the file, shows a summary
     ("42 sessions, 17 exercises") and asks to confirm before **replacing** all data.
   - Show a gentle banner on Home if the last export was over 14 days ago.

## 5. Out of scope for v1
Charts, rest timer, cloud sync, accounts, Apple Health, plate calculators,
workout templates beyond upper/lower. (Ideas for later, don't build them now.)

## 6. Seed data (my current routine)

Baselines are my current numbers. Reps are listed per set.
Weight steps are **guesses**; I'll confirm them on the first-run screen.

**Upper: core**
- Face pulls: normal, same weight, 21 kg, reps 8/9/10, step 1.5 (guess)
- Back extension (back focus): dropset, 3 sets, each set = 35 kg × 10 → 10 kg × 8 → bodyweight × 6, step 5 (guess)
- Wide-grip seated row: normal, same weight, 10 kg, reps 8/9/10, step 2.5 (guess)

**Upper: swap**
- Tricep pushdown: normal, same weight, 11 kg, reps 6/7/7, step 1.5 (guess)
- Bicep curl: normal, same weight, 6 kg, reps 6/7/7, step 1 (guess)
- Assisted pull-ups: normal, loadType **assist** (less = progress), no baseline yet, step 5 (guess)
- Bent-over row: normal, same weight, 14 kg, reps 6/7/8, step 2 (guess)

**Lower: core**
- Hip thrust: normal, same weight, reps 7/8/9, **variants**: Machine 110 kg (step 10, guess), Smith 75 kg (step 2.5, guess)
- Back extension (glute focus): dropset, 3 sets, each set = 35 kg × 10 → 10 kg × 8 → bodyweight × 6, step 5 (guess). **Separate exercise from the upper one.**
- Glute kickback: normal, same weight, 52 kg, reps 6/7/8, step 5 (guess)

**Lower: swap**
- Hamstring curl: normal, same weight, 10 kg, reps 6/7/7, step 2.5 (guess)
- Step-ups: normal, same weight, 16 kg, reps 9/9/11, step 2 (guess)

**Abs: every session (day = both)**
- Decline crunches: circuit, same weight, 10 kg, 3 sets, each set =
  12 full crunches → 6 mini crunches → 4 lower crunches → hold (logged in **pulses**,
  no baseline yet), step 2.5 (guess)

Some exercises may switch to `perSet` weights later (e.g. 2 sets at one weight and
a heavier last set). This must be possible from the editor without losing history.

## 7. How to work in this repo

- **Build in the phases below, one at a time.** Start each phase in plan mode;
  wait for my approval before writing code.
- Keep data logic (last-time lookup, progression buttons, progress detection,
  backup validation) in plain TypeScript modules with **Vitest tests**.
- After each phase:
  1. All tests pass and the app builds.
  2. Use the **Playwright MCP** to open the app at iPhone 13 Pro size, click through
     the new feature, and take screenshots. Fix anything that looks cramped or broken.
  3. Run the **spec-reviewer** subagent and fix what it finds (or tell me why not).
  4. Commit with a clear message.
- Never delete or reset my stored data in code paths other than a confirmed Import.
- Data schema changes must include a Dexie migration.
- Explain anything I need to do myself (GitHub, Safari steps) in plain language.
  I'm not a professional developer.

### Build phases
0. **Scaffold**: Vite/React/TS, Prettier, ESLint, Vitest, Playwright, PWA plugin,
   GitHub Pages deploy workflow, an `npm test` script that runs Vitest. Deploy an
   empty shell early so I can add it to my Home Screen and confirm it works offline.
1. **Data layer**: Dexie schema, seed data, last-time lookup, progression logic, with tests.
2. **Home + Session screen**: day picker, exercise list with last-time summaries, swap "due" dots, resume session.
3. **Logger**: steppers, quick buttons, drop sets, circuits, variants, assist, notes panel, progress badge.
4. **Finish + History**.
5. **Exercise editor + first-run weight-step setup**.
6. **Backup**: export/import, reminder banner, offline re-check.
