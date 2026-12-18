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

Automated tests live in `src/lib/__tests__/` (mostly `algorithms.test.ts`; `explain.test.ts` covers plan explanations and the Start here card) and cover the pure engines in `src/lib/` and `src/data/`. Seed data is dated relative to the real clock while tests use a fixed `now`, so don't assume seed records fall on or off the test's "today". Vitest globals are enabled (`types: ["vitest/globals"]`). There is no linter configured.

## Live AI configuration

Live AI is opt-in: `VITE_LIVE_AI=true` (client flag, safe to expose) plus `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` in `.env.local` (server-only — never put the key in a `VITE_*` variable). Any OpenAI-compatible endpoint works, including local Ollama (`http://127.0.0.1:11434/v1`). The proxy exposes only `GET /api/ai/health` and `POST /api/ai/chat`, with rate limiting, request-size caps and timeouts. When the proxy or model is unavailable, `src/lib/ai.ts` falls back to the deterministic offline engine; the UI must always label which engine answered.

## Architecture

- **Single store**: `src/store/AppStore.tsx` (`AppProvider` / `useApp()`) is the single source of truth and holds all actions (CRUD, `submitQuiz`, `addTeacherAssignment`, `completeOnboarding`, reminders, import/export). Pages read state and call actions; derived data (plans, mastery, recommendations) is recomputed from state, not stored and manually refreshed.
- **Data model**: `src/types.ts`. `AppState` has `profiles[]` (each with its own independent preferences — appearance, layout, study, AI, notifications, privacy…), `students{profileId → StudentData}` (subjects → chapters → topics, tasks, notes, flashcards, attempts, grades, etc.), plus shared `community`, `classrooms`, `assignments`, `announcements`, `history`, `firedReminders`.
- **Persistence**: `src/lib/storage.ts`. Key `studypilot:v1` (onboarding flag `studypilot:onboarded:v1`); saves are debounced (~180 ms) and flushed on unload. `normaliseState()` deep-merges loaded data over defaults, recomputes mastery and repairs stale fields — **when adding a field to `AppState`/`Profile`/`StudentData`, update the seed defaults and `normaliseState()` so old saved data still loads.**
- **Pure engines** in `src/lib/` (mastery, priority, leaderboard, grades, reminders, achievements, quiz, economy, ai, parent, taskImport, taskImages, sfx — generated Web Audio sound effects for every kind of action, gated by `preferences.notifications.effects`, played through `emitSound()` + the root `SoundEffects` listener; features — Reward Shop / Leaderboard / XP access) are deterministic, framework-free TypeScript — keep logic here (and testable) rather than in components.
- **Content/data**: `src/data/questions.ts` (verified question bank + maths generators + `buildQuiz`), `seed.ts` (demo profiles: Maya/Leo/Aisha students, Daniel teacher, Jordan parent), `themes.ts` (presets + grade/role design defaults), `shop.ts`, `avatars.ts`, `focusTargets.ts`.
- **Sign-in**: `src/lib/auth.ts` (pure: SHA-256 PIN hashing, lockout, demo accounts with PIN 1234) + `src/store/AuthStore.tsx` (`useAuth()`, nested inside `AppProvider`). Accounts/session live in separate localStorage keys (`studypilot:accounts:v1`, `studypilot:session:v1`) so exports never include PIN hashes. `AuthenticatedApp` in `App.tsx` shows `LoginPage` when signed out and `Onboarding` for sign-up; the session drives `activeProfileId`. Switching profiles goes through `signIn` (PIN required), not `setActiveProfile`. Deleting an account (`deleteAccount` in AuthStore, PIN-checked) calls `deleteProfile`, which uses pure `removeProfile()` in `lib/profiles.ts` to drop the profile, its `students` entry and links in classrooms, `linkedChildren` and leaderboard history; the last profile cannot be deleted.
- **Google linking**: optional, enabled by `VITE_GOOGLE_CLIENT_ID`. `components/GoogleSignIn.tsx` loads Google Identity Services; `parseGoogleCredential()` checks aud/iss/exp (no signature check — there is no server) and only `googleIdHash(sub)` is stored on the account. Never store the token's name, email or picture (hackathon sample-data rule).
- **Email codes**: `server/index.mjs` serves `/api/auth/email/{health,request,verify}`: 6-digit codes, hashed in server memory for 10 minutes, sent through Resend when `RESEND_API_KEY` is set (server-only), otherwise returned to the page as a labelled dev code. `lib/emailApi.ts` + `components/EmailCodeForm.tsx` drive Settings → Email sign-in and Login → Email code; the verified address is stored only on the browser's account (`Account.email`, `findByEmail`).
- **Live shared data (optional)**: Supabase, on only when `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` are set (anon/publishable key is public by design; never the service_role key). `lib/cloudDocs.ts` (pure, tested) splits shared state into `profile:<id>`, `classrooms`, `assignments`, `announcements`, `community`, `parentControls`, `leaderboard` documents; `store/useCloudSync.ts` (used by `AppProvider`, exposes `cloudStatus`/`applyCloudDocs`) syncs them, last change wins; `lib/cloud.ts` maps username + PIN to a Supabase login (`<username>@studypilot.test`). `AuthStore` connects the cloud after a local PIN check and `signInFromCloud` handles accounts made on another device. When adding a shared field to `AppState`, add it to `splitState`/`applyDocs` too. Schema/RLS: `supabase/schema.sql`; guide: `SUPABASE.md`.
- **Navigation**: `navFor()` in `AppShell.tsx` lists each role's pages; `navSections()` groups them (Plan · Learn · Track · Rewards & community · Account) for the sidebar, drawer and top bar. New pages need an entry in both, plus `PAGE_TITLES` (and `DOCK_LABELS` if in the mobile dock).
- **Routing**: `src/App.tsx` uses `HashRouter` with lazily loaded pages split by role (`pages/student`, `pages/teacher`, `pages/parent`), role guards, and `ThemeSync`, which writes the active profile's theme tokens as CSS custom properties (`--bg`, `--primary`, `--radius`, …) on the document root. Tailwind utilities map to those variables (`tailwind.config.js`, `src/index.css`).
- **Grade adaptation**: `gradeToStage()` maps grades to junior/explorer/scholar/senior, which drives nav labels, default widgets, typography/density and tone. Changing grade must never lose academic data.
- **Cross-role flows**: teacher `addTeacherAssignment()` writes a `Task` into each linked student's data; parent pages only read children's data (`buildParentSummary()` in `lib/parent.ts`) and never write back. The one exception is focus controls: `setParentControl()` writes `AppState.parentControls[childId]` (never the child's own data) to block the shop, leaderboard or XP. `featuresFor()` in `lib/features.ts` combines that with the student's own `preferences.gamification` switches (off by default for grade 8+); off features leave the sidebar (`navFor` filter) and their routes redirect home.

## Conventions

- Honesty is a product requirement (see README "Honest capabilities and limitations"): don't simulate features that don't exist (closed-browser push, real multiplayer, OS-level app blocking, cross-device sync), and label estimates as estimates.
- Docs (`ARCHITECTURE.md`, `AI-EXPLAINED.md`, `SETTINGS.md`, `NOTIFICATIONS.md`, `LEADERBOARD.md`, `TESTING.md`) describe algorithms and behaviour in detail; keep them in sync when changing those systems.
