# StudyPilot AI — Your Smart Study Space

A complete, working, grade-adaptive study platform built for **GlenTech Summit I AI Hackathon**.
StudyPilot combines a personal AI study assistant, subject and workload management, adaptive
practice, spaced revision, focus tools, optional community competition and three genuinely
different student / teacher / parent experiences.

> **All learners, teachers, parents, classrooms and marks are fictional demonstration data.**
> No real names, photographs or sensitive personal information are required. Sign-in uses a
> made-up username and a practice PIN that never leaves the browser.

**Try it online, no install needed: https://aazanibrahim.github.io/studypilot-ai/**
Sign in with a demo account (for example `maya`) and PIN `1234`. The online copy has no server,
so the AI assistant runs on the offline engine and email-code sign-in is unavailable; run it
locally (below) for live AI. Your data stays in your own browser.

---

## Quick start (under one minute)

```bash
npm install
npm run dev:live
```

Open the URL Vite prints (normally `http://localhost:5173`).

`dev:live` starts both the local Ollama-backed AI proxy and the frontend. For the fully offline
engine without the proxy, use `npm run dev` instead.

On first launch you see the **sign-in screen**:

1. **Sign in with a demo account** — tap one of the fictional accounts and enter PIN **1234**.

   | Username | Profile |
   |---|---|
   | `maya` | Maya Chen · Student · Grade 8 (best for the demo) |
   | `leo` | Leo Chen · Student · Grade 3 |
   | `aisha` | Aisha Bello · Student · Grade 11 |
   | `daniel` | Daniel Rivera · Teacher |
   | `jordan` | Jordan Chen · Parent |

2. **Create an account** — pick a username and a 4–32 character PIN, then complete the 5-step
   onboarding (grade, subjects, learning preferences, reminders, pop quizzes, theme, privacy).

Switch accounts or sign out from the **avatar menu** in the top-right; switching asks for that
account's PIN. Sign-in is **device-local**: accounts live in this browser only, PINs are stored as
salted, stretched SHA-256 hashes, and five wrong PINs lock an account for 30 seconds. It protects
profiles on a shared device; it is not an online account system.

### Commands

```bash
npm run dev          # development server (offline AI unless proxy running)
npm run dev:live     # local Ollama AI proxy + frontend together
npm run build        # TypeScript check + production build
npm run preview      # preview the production build
npm test             # 95 automated tests (algorithms, sign-in, Google + email, accounts)
npm run server       # optional secure live-AI proxy (port 8787)
```

---

## Optional extras

### Sign in with Google

1. In Google Cloud Console → APIs & Services → Credentials, create an **OAuth client ID** of type
   **Web application**. Add `http://localhost:5173` and `http://localhost` as Authorized
   JavaScript origins.
2. Put the client ID in `.env.local`: `VITE_GOOGLE_CLIENT_ID=…apps.googleusercontent.com`, then
   restart `npm run dev`.
3. Sign in with username + PIN, open **Settings → Account & profile → Google account** and link.
   After that, “Sign in with Google” on the sign-in screen opens that account.

StudyPilot keeps only a scrambled Google account id. The name, email and photo Google provides are
discarded and never stored, which keeps the app within the hackathon's sample-data rule.

### Sign in with an email code

1. Run the app with `npm run dev:live`. It starts a local **MailDev** mail provider: SMTP on
   `127.0.0.1:1025`, inbox at **http://127.0.0.1:1080**. The app sends a real SMTP message and the
   page links to that inbox — no code is shown inside the app.
2. Sign in with username + PIN, open **Settings → Account & profile → Email sign-in**, enter an
   address and type the 6-digit code from the inbox. After that, **Email code** on the sign-in
   screen opens that account without the PIN.
3. To deliver to a real Gmail inbox, run `npm run setup:gmail`. It asks for the Gmail address and a
   Google **App Password** (2-Step Verification → App passwords), verifies SMTP, sends a test email
   and writes the settings to the git-ignored `.env.local`. Then restart with `npm run dev:live`.
   You can also configure any SMTP provider (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
   `SMTP_PASSWORD`, `SMTP_FROM`) or Resend (`RESEND_API_KEY`, `EMAIL_FROM`) manually. Without a
   transport, email signup/sign-in is disabled and the page says so — no code is shown on screen.

Codes expire after 10 minutes, can be requested once a minute (4 per 15 minutes per address) and
are kept hashed in the server's memory only. The verified email is stored only in that browser's
account list, never in study-data exports. For the hackathon demo use a team test address: the
guide asks teams not to collect real personal data.

## What is included

### Optional secure live AI

The default app is fully usable offline. It can also use a local Ollama model — no paid API key
required. This development machine is already configured with **llama3.2:1b** and `.env.local`:

```env
VITE_LIVE_AI=true
AI_API_KEY=ollama-local
AI_BASE_URL=http://127.0.0.1:11434/v1
AI_MODEL=llama3.2:1b
```

Start Ollama (the desktop app normally runs it), then start both the secure proxy and frontend
with one command:

```bash
npm run dev:live
```

The assistant badge should say **Live AI connected · llama3.2:1b**. The API key never reaches the
browser. Without Ollama running, the app falls back to the offline engine automatically.

To use a hosted OpenAI-compatible provider instead, set `AI_API_KEY`, `AI_BASE_URL` and
`AI_MODEL` in `.env.local`, then run `npm run server` and `npm run dev` in separate terminals.

### Level 1 — required features

- **My Subjects** — add/edit/delete subjects, colours, icons, chapters, topics, difficulty,
  goals, mastery, subject-specific work, notes, cards, quizzes and grades.
- **My Work** — homework, assignments, tests, exams and revision with start/due dates,
  priorities, recurring tasks, reminders, search, filters, sorting, calendar, task board,
  exam countdowns, bulk **paste/import** (plain text, CSV or JSON), a “paste details”
  quick-fill inside the single-task editor, and pasted/dropped/uploaded reference screenshots.
- **My Learning** — notes by subject and chapter, spaced-repetition flashcards, deterministic
  quizzes, reviewed material-to-learning generator, quiz history and mastery evidence.
- **Working AI features** — an offline evidence-based assistant, generated quizzes, summaries,
  flashcards, mistake analysis, weak-topic detection and exam plans. A secure live-AI proxy is
  optional; the interface always labels which engine answered.
- **Three or more working screens** — there are 20+ routes.
- **One-minute instructions** — this README plus the onboarding itself.

### Level 2 — bonus

- Persistence in `localStorage`, including a debounced write and export/import.
- Deep personalisation from actual academic evidence.
- Designed light/dark themes with contrast warnings.
- Progress tracking, grade tracker, weighted trend **estimates** (never guarantees).
- Study-habit charts and topic mastery.
- Focus Mode, Hard Mode, achievements, pop quizzes, notifications, leaderboard.
- **Reward Shop** — quiz coins scale with score, accuracy, difficulty and streak; buy profile
  pictures, unlock and customise a hand-drawn layered character (outfits, hats, glasses, props
  and backgrounds), recolour skin, hair, outfit and accent, apply coordinated sets, and buy a
  pass to view fictional peer characters.
- **Explainable plan** — every block in Today’s study plan has a **Why this?** list of the
  scored reasons behind it, and **How was this chosen?** explains the time budget and the limits.
- **Start here card** — a new student sees three steps (add subjects, add homework, take a quiz)
  that tick off from their real data. It stays (saying “You’re all set”) until they hide it, and
  Settings → Dashboard can bring it back.
- **Flexible daily goals** — track the dashboard goal by study minutes, coins earned or quizzes
  completed. The planner still uses the study-time window independently.

### Level 3 — stretch

- **Separate student, teacher and parent experiences**, each with its own dashboard, navigation,
  widgets, notifications, theme and settings.
- Parent settings cover linked children and report delivery.
- Teacher settings cover default classroom, task type, due offset/time and whether students are notified.
- Teacher assignment publishing flows into linked demonstration students’ **My Work**.
- Parent views are read-only: progress, workload, study time and weekly/monthly reports.
- Multiple AI/evidence features work together through one shared learning profile.
- Accessibility options, keyboard shortcuts (`Ctrl/Cmd + K`), responsive layouts and lazy routes.
- Device-local sign-in (username + PIN), navigation grouped into Plan · Learn · Track ·
  Rewards & community · Account, and an in-app **Credits** page.

---

## Demonstration profiles

| Profile | Role | Grade | Highlights |
|---|---|---|---|
| Maya Chen | Student | 8 | Strong geometry, weaker algebra, upcoming science test, 12 quiz attempts |
| Leo Chen | Student | 3 | Playful interface, stars, short tasks, gentler pop quizzes |
| Aisha Bello | Student | 11 | Exam-focused senior dashboard, dense analytics, chemistry mock |
| Daniel Rivera | Teacher | — | Three fictional classrooms, rosters, analytics, assignment publishing |
| Jordan Chen | Parent | — | Read-only family view of Maya and Leo and their reports |

Settings are stored **per profile**. Shared academic data remains consistent between connected
roles (Jordan sees Maya and Leo; Daniel’s published work appears in linked students’ accounts).

---

## Honest capabilities and limitations

- **Focus controls:** hiding the Reward Shop, Leaderboard or XP only changes what this app shows on this
  device. It is not device-level parental control, and nothing is deleted.
- **Syllabus photos:** text is read in the browser with Tesseract.js OCR; the photo is not saved or
  uploaded. The first use downloads the OCR engine (needs internet once). OCR can misread words, so
  the text is shown for checking before it picks quiz topics or becomes study material. Topic picking
  only matches topic names already in the question bank.
- **AI:** The offline engine is deterministic and rule-based. It is not a general-purpose
  language model. Live AI is only enabled when a server key is configured and
  `VITE_LIVE_AI=true`; the key never reaches the browser. AI can make mistakes and generated
  study content must be reviewed before use.
- **Notifications:** reminders work while the page is open. A closed browser cannot receive
  reminders without a service worker and a push provider. This build does not pretend otherwise.
- **Google sign-in:** optional and off until `VITE_GOOGLE_CLIENT_ID` is set. It is for linking an
  existing account, not creating one. Without a server the Google token's signature is not
  verified, so it is as trustworthy as the device-local PIN, no more.
- **Sign-in:** without cloud sync, accounts and PINs exist only in this browser, with no PIN reset
  or cross-device login. With the optional Supabase cloud (see [SUPABASE.md](SUPABASE.md)) the
  same username + PIN also work on other devices. A 4–32 character PIN stops casual access on a shared device; it is not strong
  security.
- **Multiplayer / sync:** off by default (single browser). With the optional Supabase cloud
  ([SUPABASE.md](SUPABASE.md)) one fictional demo school is shared live across devices: teacher
  assignments, parent controls and study data sync within seconds. The last change to a document
  wins, and every signed-in user of the space can see its demo data. The community and leaderboard
  still use stored fictional profiles.
- **Storage:** a copy always lives in browser `localStorage`. Export regularly. Without cloud sync,
  clearing browser data deletes it.
- **Attachments:** reference screenshots are resized/compressed and stored locally as data URLs
  (up to 3 per task). They are references only — the app does not OCR them or send them to AI.
  Background images are local data URLs; no copyrighted image assets are bundled.
- **Language:** the interface is English only. The language setting is intentionally limited to
  avoid claiming unfinished translations.

---

## Documentation map

- [ARCHITECTURE.md](ARCHITECTURE.md) — how the code and data fit together.
- [AI-EXPLAINED.md](AI-EXPLAINED.md) — assistant, adaptive mastery and ranking algorithms.
- [SETTINGS.md](SETTINGS.md) — every settings category and theme customisation.
- [NOTIFICATIONS.md](NOTIFICATIONS.md) — reminder scheduling and its limits.
- [LEADERBOARD.md](LEADERBOARD.md) — ranking maths, monthly reset and anti-cheat rules.
- [TESTING.md](TESTING.md) — automated tests and a complete manual QA checklist.
- [SUPABASE.md](SUPABASE.md) — optional live shared data: setup and limits.
- [CREDITS.md](CREDITS.md) — libraries, assets and AI assistance.
- [PRESENTATION.md](PRESENTATION.md) — a three-minute demonstration script.
- [JUDGES-QA.md](JUDGES-QA.md) — beginner-friendly answers to likely judge questions.

## Judge-friendly demo path

1. Sign in as **maya** (PIN 1234) and stay on **Maya’s dashboard**.
2. Use **Next best move** → Practise this, complete a quiz, and inspect the mastery change.
3. Open **My Progress** to see the evidence, grade trend and labelled estimate.
4. Open **Focus Mode**, start a short block, pause and resume.
5. Visit **Settings → Appearance** and try a preset, dark/light and accessibility options.
6. Change Maya’s grade in **Settings → Study preferences**; observe the layout, language and
   density change without losing data.
7. Switch to **Daniel Rivera**, publish an assignment, then switch back to Maya and open
   **My Work** to see the teacher task.
8. Switch to **Jordan Chen** and read the family report.
9. Open **Pop Quiz Settings → Preview now** to inspect the personalised pop quiz without waiting.
10. Read the **Offline evidence engine** labels and limitations in the UI.

---

## Technology

React 18 · TypeScript · Vite 5 · Tailwind CSS 3 · Lucide icons · Recharts ·
React Router · Vitest · CSS variables/design tokens · localStorage · optional Node AI proxy.

See [CREDITS.md](CREDITS.md) for licence notes.
