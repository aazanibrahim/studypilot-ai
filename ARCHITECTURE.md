# Architecture

StudyPilot is a single-page React application. There is no mandatory backend: all academic
data and settings are stored in the browser. An optional Node server proxies live AI requests
so an API key never reaches the client.

This document is written for students who need to explain the app confidently.

---

## 1. High-level picture

```text
Browser
├── React app
│   ├── Onboarding + routes (HashRouter)
│   ├── AppProvider (single source of truth)
│   │   ├── profiles + role-specific preferences
│   │   ├── per-student academic data
│   │   ├── fictional community + classrooms + history
│   │   └── actions (CRUD, quiz submit, reminders, import/export)
│   ├── Engines (pure TypeScript)
│   │   ├── mastery.ts        evidence → topic mastery
│   │   ├── priority.ts       deadlines + mastery → daily plan
│   │   ├── leaderboard.ts    attempts → monthly ranks
│   │   ├── grades.ts         grades → weighted average/prediction
│   │   ├── reminders.ts      task reminders + dedupe/quiet hours
│   │   ├── achievements.ts   evidence → badges/levels/challenges
│   │   ├── quiz.ts           responses → deterministic score
│   │   └── ai.ts             offline assistant + content extraction
│   ├── question bank + maths generators (data/questions.ts)
│   ├── theme presets + token resolution
│   └── components/pages
└── localStorage  (studypilot:v1)

Optional:
Browser → /api/ai/* → local Node proxy → AI provider
                         (API key stays on the server)
```

No charts or pages call a backend to display academic analytics. All calculations are local and
repeatable.

---

## 2. Source map

```text
src/
├── App.tsx                 routing, theme application, guards, error boundary
├── main.tsx                React entry
├── index.css               design tokens, components, patterns, accessibility CSS
├── types.ts                the complete data model
├── data/
│   ├── themes.ts           12 presets + grade/role design defaults
│   ├── questions.ts        verified facts, maths generators, quiz builder
│   └── seed.ts             fictional demonstration profiles and data
├── store/
│   └── AppStore.tsx        state, actions, persistence, reminder engine
├── lib/
│   ├── mastery.ts          adaptive mastery + revision due topics
│   ├── priority.ts         explainable study priority + daily plan
│   ├── leaderboard.ts      monthly ranking + privacy + archive
│   ├── grades.ts           weighted average + trend estimate
│   ├── reminders.ts        schedules, dedupe, quiet hours, sound
│   ├── achievements.ts     badges, levels, challenges
│   ├── quiz.ts             deterministic scoring, ranked eligibility
│   ├── ai.ts               offline assistant, extractor, live client
│   ├── parent.ts           parent summary/report derivation
│   ├── storage.ts          load/normalise/save/export
│   └── utils.ts            dates, contrast, answer matching, helpers
├── components/
│   ├── AppShell.tsx        grouped navigation, bell, account menu (switch/sign out), command palette
│   ├── ui.tsx              buttons, cards, modals, toggles, tabs, skeletons…
│   ├── WidgetGrid.tsx      drag/resize/hide dashboard layout
│   ├── overlays.tsx        toasts, confetti, pop-quiz scheduler
│   └── study.tsx           mastery bars, tasks, mini calendar
└── pages/
    ├── Onboarding.tsx
    ├── QuizPage.tsx
    ├── Notifications.tsx
    ├── Settings.tsx
    ├── student/            dashboard, subjects, work, learning, assistant, progress, focus,
    │                       community, leaderboard, achievements, pop-quiz settings
    ├── teacher/            dashboard, classroom, assignments, analytics, announcements
    └── parent/             dashboard, children, reports
```

---

## 3. Data model

`AppState` contains:

- `profiles[]` — identity + independent preferences for every role.
- `students{profileId → StudentData}` — academic data for students (and notification-only
  records for demonstration teacher/parent profiles).
- `community[]` — fictional public profiles for the community/leaderboard.
- `classrooms[]`, `assignments[]`, `announcements[]` — teacher demonstration data.
- `history[]` — archived monthly leaderboards.
- `firedReminders[]` — dedupe keys so a reminder never fires twice.
- `lastLeaderboardMonth` — used for rollover.

`StudentData` contains subjects → chapters → topics, tasks, notes, flashcards, attempts,
grades, sessions, mastery snapshots, notifications, achievements, seen question IDs, pop-quiz
runtime and XP.

Preferences are stored per profile and include appearance, dashboard layout, study, AI,
notifications, pop quizzes, privacy and gamification.

---

## 4. Application flows

### Onboarding

`Onboarding.tsx` builds an `OnboardingInput`. `completeOnboarding()` creates a new profile and
student data, applies settings, chooses the theme and makes the profile active. The demo
skip path simply uses the seeded fictional profiles.

### Grade-adaptive experience

`gradeToStage()` maps 1–3 → junior, 4–6 → explorer, 7–9 → scholar, 10–12 → senior. Stage changes:

- navigation labels and icon density,
- default widgets and dashboard layout,
- typography, radius, spacing and shadow from the design pack,
- language/tone (`My Den` vs `Overview`),
- study-plan budget from the profile’s daily goal.

A design pack override allows any learner to choose playful, minimal, professional or focus
without changing grade. Changing grade keeps academic data; when the pack is `Auto`, appearance
and default widgets adapt on a stage change.

### Quiz flow

1. `Learning` / assistant / pop quiz builds a `QuizConfig`.
2. `buildQuiz()` selects verified templates/generators, filters by topic, type and grade-based
   difficulty, and prefers unseen question IDs.
3. `QuizPage` collects answers, checks them deterministically (`answersMatch`) and explains
   every answer.
4. `buildAttempt()` computes score, accuracy and ranked eligibility.
5. `submitQuiz()` stores the attempt, updates XP, recomputes mastery, evaluates achievements and
   schedules the next pop quiz.
6. Every recommendation/plan derives fresh data from the new state — no manual refresh.

### Teacher → student flow

`addTeacherAssignment()` stores an `Assignment` and writes a `Task` into every linked
demonstration student in that classroom. Teacher attribution, notifications and reminders are
included. A teacher cannot change a student’s theme, private notes or preferences.

### Parent flow

Parent pages **read** the linked children’s student data. `buildParentSummary()` derives wins,
attention points, suggestions and metrics. Reports respect the parent’s own report toggles;
nothing is written back to the child.

---

## 5. Persistence

- `localStorage` key: `studypilot:v1`.
- Onboarding flag: `studypilot:onboarded:v1`.
- Accounts: `studypilot:accounts:v1` (username, salt, salted SHA-256 PIN hash, lockout state, optional scrambled Google id and verified email) and
  session `studypilot:session:v1`. Kept apart from study data so exports never contain PIN hashes.
  `lib/auth.ts` holds the pure logic; `store/AuthStore.tsx` (`useAuth()`) wraps it and keeps the
  active profile in step with the signed-in account.
- Saves are debounced by ~180 ms and also flushed on unload.
- `normaliseState()` protects against missing fields, recomputes mastery, resets stale daily pop
  quiz counters and validates the active profile.
- Full JSON export/import is available in Settings → Data management.
- Optional live shared data (Supabase, off unless `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` are
  set): `lib/cloudDocs.ts` (pure) splits the shared state into per-profile and per-collection JSON
  documents; `store/useCloudSync.ts` downloads them on connect (cloud wins), uploads changed documents
  ~0.7 s after edits and applies other devices' changes live via Supabase Realtime (last change wins);
  `lib/cloud.ts` holds the client and the username + PIN → Supabase login mapping. Schema and RLS:
  `supabase/schema.sql`. Details and limits: [SUPABASE.md](SUPABASE.md).

**Why localStorage?** It is simple, available on school devices, requires no server secrets, and
keeps the hackathon demo reliable offline. The trade-off is device-local data and browser
storage limits.

---

## 6. Theming architecture

Themes are CSS custom properties on the document root. Each profile stores independent light
and dark token sets. `ThemeSync` chooses `light`, `dark` or the `prefers-color-scheme` value,
then writes tokens such as `--bg`, `--surface`, `--primary`, `--radius`, `--font-display` and
`--shadow-card`. Components use Tailwind utilities mapped to those variables or plain CSS
classes. See [SETTINGS.md](SETTINGS.md).

---

## 7. Security and honesty

- No API keys in source or client bundles.
- The optional server caps request size, rate-limits, times out upstream calls and returns safe
  errors.
- All AI content is labelled live or offline.
- Closed-browser push is not simulated.
- Sign-in is device-local (username + PIN hash in localStorage) and labelled as such.
- No real personal data is requested.

See [AI-EXPLAINED.md](AI-EXPLAINED.md), [NOTIFICATIONS.md](NOTIFICATIONS.md) and
[LEADERBOARD.md](LEADERBOARD.md) for algorithm detail.
