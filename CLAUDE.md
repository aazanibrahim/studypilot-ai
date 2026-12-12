# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

StudyPilot AI — a grade-adaptive study platform (React 18 + TypeScript + Vite 5 + Tailwind 3) built for a hackathon. It is a client-only SPA: all data lives in browser `localStorage`. An optional Node proxy (`server/index.mjs`) forwards live-AI requests so API keys never reach the browser. All profiles and data are fictional demo data; role switching is a demo feature, not authentication.

## Commands

```bash
npm run dev          # Vite dev server on :5173 (offline AI engine; proxies /api → :8787)
npm run dev:live     # AI proxy (loads .env.local) + Vite together, via scripts/dev-live.mjs
npm run server       # AI proxy alone on :8787
npm run build        # tsc -b type-check, then vite build (this is the type-check step)
npm test             # vitest run (all tests)
npx vitest run -t "name of test"   # single test by name
npm run test:watch
```

All automated tests are in `src/lib/__tests__/algorithms.test.ts` and cover the pure engines in `src/lib/` and `src/data/`. Seed data is dated relative to the real clock while tests use a fixed `now`, so don't assume seed records fall on or off the test's "today". Vitest globals are enabled (`types: ["vitest/globals"]`). There is no linter configured.

## Live AI configuration

Live AI is opt-in: `VITE_LIVE_AI=true` (client flag, safe to expose) plus `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` in `.env.local` (server-only — never put the key in a `VITE_*` variable). Any OpenAI-compatible endpoint works, including local Ollama (`http://127.0.0.1:11434/v1`). The proxy exposes only `GET /api/ai/health` and `POST /api/ai/chat`, with rate limiting, request-size caps and timeouts. When the proxy or model is unavailable, `src/lib/ai.ts` falls back to the deterministic offline engine; the UI must always label which engine answered.

## Architecture

- **Single store**: `src/store/AppStore.tsx` (`AppProvider` / `useApp()`) is the single source of truth and holds all actions (CRUD, `submitQuiz`, `addTeacherAssignment`, `completeOnboarding`, reminders, import/export). Pages read state and call actions; derived data (plans, mastery, recommendations) is recomputed from state, not stored and manually refreshed.
- **Data model**: `src/types.ts`. `AppState` has `profiles[]` (each with its own independent preferences — appearance, layout, study, AI, notifications, privacy…), `students{profileId → StudentData}` (subjects → chapters → topics, tasks, notes, flashcards, attempts, grades, etc.), plus shared `community`, `classrooms`, `assignments`, `announcements`, `history`, `firedReminders`.
- **Persistence**: `src/lib/storage.ts`. Key `studypilot:v1` (onboarding flag `studypilot:onboarded:v1`); saves are debounced (~180 ms) and flushed on unload. `normaliseState()` deep-merges loaded data over defaults, recomputes mastery and repairs stale fields — **when adding a field to `AppState`/`Profile`/`StudentData`, update the seed defaults and `normaliseState()` so old saved data still loads.**
- **Pure engines** in `src/lib/` (mastery, priority, leaderboard, grades, reminders, achievements, quiz, economy, ai, parent, taskImport, taskImages) are deterministic, framework-free TypeScript — keep logic here (and testable) rather than in components.
- **Content/data**: `src/data/questions.ts` (verified question bank + maths generators + `buildQuiz`), `seed.ts` (demo profiles: Maya/Leo/Aisha students, Daniel teacher, Jordan parent), `themes.ts` (presets + grade/role design defaults), `shop.ts`, `avatars.ts`, `focusTargets.ts`.
- **Sign-in**: `src/lib/auth.ts` (pure: SHA-256 PIN hashing, lockout, demo accounts with PIN 1234) + `src/store/AuthStore.tsx` (`useAuth()`, nested inside `AppProvider`). Accounts/session live in separate localStorage keys (`studypilot:accounts:v1`, `studypilot:session:v1`) so exports never include PIN hashes. `AuthenticatedApp` in `App.tsx` shows `LoginPage` when signed out and `Onboarding` for sign-up; the session drives `activeProfileId`. Switching profiles goes through `signIn` (PIN required), not `setActiveProfile`. Deleting an account (`deleteAccount` in AuthStore, PIN-checked) calls `deleteProfile`, which uses pure `removeProfile()` in `lib/profiles.ts` to drop the profile, its `students` entry and links in classrooms, `linkedChildren` and leaderboard history; the last profile cannot be deleted.
- **Google linking**: optional, enabled by `VITE_GOOGLE_CLIENT_ID`. `components/GoogleSignIn.tsx` loads Google Identity Services; `parseGoogleCredential()` checks aud/iss/exp (no signature check — there is no server) and only `googleIdHash(sub)` is stored on the account. Never store the token's name, email or picture (hackathon sample-data rule).
- **Email codes**: `server/email.mjs` (nodemailer; `SMTP_USER`/`SMTP_PASS` in `.env.local`, server-only) exposes `GET /api/email/health`, `POST /api/email/send-code`, `POST /api/email/verify`. Codes are hashed in server memory (10 min, 5 tries, rate limited); without SMTP it runs in local mode and returns `devCode` for the UI to show. The browser (`lib/emailApi.ts`, `components/EmailCodeForm.tsx`) stores the verified email on the device-local account (`linkEmail`/`resetPinByEmail` in `lib/auth.ts`); `findAccount` accepts an email when the input contains `@`. Used for Settings → Email and Login → Forgot PIN.
- **Focus Guard**: `extension/` is a Manifest V3 Chrome extension. `components/FocusBridge.tsx` posts the signed-in child's status (`lib/focusBridge.ts`) via `window.postMessage`; the extension's content script relays it and `background.js` blocks domains with `declarativeNetRequest`. `shouldBlock()` is duplicated in `background.js` — keep them in sync. Target → domain mapping lives in `data/focusTargets.ts`.
- **Navigation**: `navFor()` in `AppShell.tsx` lists each role's pages; `navSections()` groups them (Plan · Learn · Track · Rewards & community · Account) for the sidebar, drawer and top bar. New pages need an entry in both, plus `PAGE_TITLES` (and `DOCK_LABELS` if in the mobile dock).
- **Routing**: `src/App.tsx` uses `HashRouter` with lazily loaded pages split by role (`pages/student`, `pages/teacher`, `pages/parent`), role guards, and `ThemeSync`, which writes the active profile's theme tokens as CSS custom properties (`--bg`, `--primary`, `--radius`, …) on the document root. Tailwind utilities map to those variables (`tailwind.config.js`, `src/index.css`).
- **Grade adaptation**: `gradeToStage()` maps grades to junior/explorer/scholar/senior, which drives nav labels, default widgets, typography/density and tone. Changing grade must never lose academic data.
- **Cross-role flows**: teacher `addTeacherAssignment()` writes a `Task` into each linked student's data; parent pages only read children's data (`buildParentSummary()` in `lib/parent.ts`) and never write back except parent focus-goal settings.

## Conventions

- Honesty is a product requirement (see README "Honest capabilities and limitations"): don't simulate features that don't exist (closed-browser push, real multiplayer, OS-level app blocking, cross-device sync), and label estimates as estimates.
- Docs (`ARCHITECTURE.md`, `AI-EXPLAINED.md`, `SETTINGS.md`, `NOTIFICATIONS.md`, `LEADERBOARD.md`, `TESTING.md`) describe algorithms and behaviour in detail; keep them in sync when changing those systems.
