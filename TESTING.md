# Testing & Quality Assurance

## Automated tests

Run:

```bash
npm test
```

The suite currently has **95 tests**, all passing. It covers the algorithms most likely to
silently break:

### Mastery (`lib/mastery.ts`)
- Fewer than 3 answers → no mastery score (not assessed).
- Difficulty and recency weighting.
- Mastery from seeded real attempts.
- Weak-topic ordering.
- Manual confidence is preserved instead of being overwritten.

### Quiz scoring & generation (`lib/quiz.ts`, `data/questions.ts`)
- Case, whitespace and punctuation normalisation.
- Numeric equivalence, including fractions vs decimals.
- Multiple-answer order-independence.
- Deterministic attempt accuracy and ranked eligibility.
- Easy/custom quizzes are not ranked-eligible.
- Generated quiz has unique prompts, explanations and supported types.

### Study priority (`lib/priority.ts`)
- Budget never exceeds the daily goal.
- Plan stays within budget (allowing the engine’s minimum-block behaviour).
- Reasons are always present.
- Every plan block lists its "Why this?" factors, and a task's factor points add up to its score.
- The budget explanation matches `studyBudget()` and mentions the lighter non-preferred-day plan.
- The "Start here" card ticks steps off from real data; demo accounts lose it when done, signed-up students keep it until they hide it.
- Completing a repeating task adds its next occurrence once; un-ticking removes it, re-ticking never stacks copies, and one-off tasks are never copied.
- Completing tasks gives no XP (the on-time "Deadline Hero" badge is recognition only).
- Urgent science test is prioritised.
- Streak uses real session dates.

### Reminders (`lib/reminders.ts`)
- Multiple reminders per task.
- Due-date change moves scheduled times.
- Completed tasks produce no future reminders.
- Dedupe key prevents duplicate firing.
- Category mapping and overnight quiet hours.
- Younger learners receive gentler pop-quiz defaults.

### Leaderboard (`lib/leaderboard.ts`)
- Duplicate quiz keys count once.
- Below-threshold, short and unranked attempts excluded.
- Accuracy tie-breaker and shared ranks.
- Subject filtering and month filtering.
- Leaderboard opt-out.
- History archive snapshot.

### Coin economy & shop (`lib/economy.ts`, `data/shop.ts`)
- Higher accuracy, difficulty and streak all increase the quiz payout.
- Perfect-score bonus and minimum one-coin payout.
- Streak multiplier growth with no cap.
- Reduced quiz payout constants (score × 3, accuracy × 0.15, 10 perfect bonus).
- Free vs premium avatar ownership and custom-portrait ownership.
- Character, gallery-pass and per-item ownership helpers.
- Every catalogue item has a positive price.
- Daily goal progress by minutes, quiz-earned coins and completed quizzes, with targets capped at 100%.
- Character sets reference real catalogue items and collectively cover every paid outfit, hat, prop and background.
- Focus goals saved by older builds are dropped on load (the parent focus goal was removed).

### Grades (`lib/grades.ts`)
- Weighted average.
- Letter boundaries.
- Transparent upward trend estimate and low-data behaviour.

### Dates
- Local date keys for deadlines.
- UTC month keys for leaderboard periods.

### Task import
- Structured pipe/tab rows.
- Natural-language date, subject, type, duration and priority detection.
- UK dates, relative phrases and time extraction.
- CSV with headers and JSON with automatic parser selection.
- Draft-to-task conversion and a 120-task safety cap.
- Reference image sizing helpers and rejection of unsupported file types.

TypeScript and production build:

```bash
npx tsc --noEmit -p tsconfig.app.json
npm run build
```

The app was also exercised in the in-app Chromium browser during development.
A Lighthouse audit of the student dashboard at the time of testing scored **100 Accessibility,
100 Best Practices and 100 SEO** in desktop mode. Re-run it for your own deployment because
scores vary with browser and data.

---

### Sign-in (`lib/auth.ts`)
- SHA-256 matches known test vectors.
- The PIN is never stored; only the right PIN signs in; usernames are case-insensitive.
- Five wrong PINs lock the account for 30 seconds.
- Username/PIN validation, demo-account seeding and PIN change.

### Google linking (`lib/auth.ts`)
- Only unexpired tokens issued by Google for this client id are accepted.
- Only a scrambled account id is stored; name, email and photo never are.
- One Google account links to one profile; unlinking removes it.

### Email sign-in (`lib/auth.ts`, `lib/emailApi.ts`)
- Addresses are validated and normalised; a verified email is stored on the account and found case-insensitively.
- Delivery uses SMTP (including the local MailDev inbox started by `npm run dev:live`) or Resend. Without a configured transport the UI disables sending. No code is displayed on screen.

### Hard Mode timer (`lib/quiz.ts`)
- Hard Mode is always timed, at 70% of the normal limit and never under 60 seconds.

### Sound effects (`lib/sfx.ts`)
- Every effect is short (≤ 1 s), quiet and in an audible range; right and wrong answers sound different.
- Effects play only when switched on and the volume is above zero; old saved profiles without the setting load with effects on.
- The click tick is the shortest and quietest sound, and needs both Sound effects and Click sounds on.
- Playing never throws when there is no audio device.
- Only one effect plays at a time (a click never blocks one); errors sound lower than successes.

### Reward features (`lib/features.ts`)
- Shop, Leaderboard and XP start off for grade 8+, on for younger students; students can switch them on.
- A linked parent's block wins over the child's switch; only linked parents can change controls.
- Old saved data gets grade-based defaults and an empty parent-control map.

### Syllabus photos (`lib/syllabus.ts`)
- OCR noise lines are dropped and spacing/dashes tidied.
- Topic names match case-insensitively and ignore plurals; multi-word topics need every meaningful word.
- Empty or unrelated text matches nothing.

## Manual QA checklist

### Sign-in
- Wrong PIN shows "Wrong PIN. N tries left."; five wrong PINs lock for 30 s.
- Demo account + PIN 1234 opens that profile; avatar menu → Sign out returns to sign-in.
- Avatar menu → another account asks for its PIN before switching.
- Email-code signup sends a real SMTP message to the local MailDev inbox at `http://127.0.0.1:1080`; the app links to the inbox and never shows the code.
- Email-code sign-in works after linking a verified address in Settings.
- Create an account: username, PIN and repeat PIN are required before onboarding continues.
- After Grade & subjects, **Skip the rest** creates the account with recommended settings (steps 3-5 are optional).

### Focus controls
- As Maya (grade 8): Reward Shop, Leaderboard, coin counter and level card are hidden; Settings → Gamification → Rewards and focus switches them back on and they reappear in the sidebar.
- As Jordan (parent): Children → Focus controls → block the shop for a child; that child no longer sees the shop and their switch says "Turned off by your parent". `#/shop` redirects home.

### Simple forms
- New task shows only title, subject, type, due date (Today / Tomorrow / In a week) and importance; **More options** opens time, minutes, repeats, description, pictures, reminders and fill-from-text.
- Quiz studio shows subject, syllabus photo and topics; **More quiz options** holds difficulty, count, timer and question types.
- A syllabus photo is read in the browser; **Pick topics from this syllabus** selects matching topics, and Generate can use the text as study material.
- Settings → Profile → Sign-in & PIN changes the PIN.


Sign in as **maya** (PIN 1234) first. Reset data from Settings afterward if needed.

### Onboarding
- [x] Skip opens the fictional demo with Maya active.
- [x] New profile flow works for student, teacher and parent roles.
- [x] Name, avatar, grade, subjects, learning preferences, goals, days, weak topics,
      reminder offsets, pop-quiz settings, privacy and theme are saved.
- [x] Created profile receives its own preferences and a welcome notification.
- [x] Onboarding is not forced again after completion; Personal data remains fictional.

### Grade adaptation
- [x] Grades 1–12 map to junior/explorer/scholar/senior stages.
- [x] Grade 3 (Leo) uses playful spacing, big controls, star language and fewer nav items.
- [x] Grade 8 uses the scholar sidebar and detail level.
- [x] Grade 11 uses the senior professional labels (Workload, Analytics, Deep focus) and
      grid-pattern professional styling.
- [x] Changing Maya from 8 → 3 updates stage, nav language and default widgets while preserving
      12 quiz attempts and all subjects.
- [x] Changing back to 8 restores scholar layout without losing data.
- [x] Design-pack override is available and persists.

### Subjects & work
- [x] Add/edit/delete subject; colour, icon, difficulty and goal.
- [x] Chips, chapters and (custom) topics add correctly.
- [x] Add task with subject, description, due/start dates, estimate, priority, recurrence,
      past-paper reference and multiple reminders.
- [x] Bulk import: paste plain-language lines, CSV with headers or JSON; preview, edit or remove
      rows, then import with category reminder defaults.
- [x] Single-task “paste details → Fill” shortcut extracts title, subject, type, due date, time,
      duration and priority; all fields remain editable.
- [x] Reference images can be pasted from the clipboard, dropped or uploaded in the task editor;
      they are compressed, previewed, removable and saved locally with the task.
- [x] Search, subject filter, status filter, sorting, list/board/calendar/exam views.
- [x] Complete task updates counts, recommendations and achievements.
- [x] Overdue tasks are labelled and prioritised.
- [x] Recurring task creates the next occurrence on completion.
- [x] Teacher-published task appears in linked Maya profile.

### Learning
- [x] Notes create/edit/delete, subject + chapter.
- [x] Flashcards review updates interval; due counts change.
- [x] Quiz studio selects subject/topics/types/count/difficulty/timer.
- [x] Preview count reflects verified availability.
- [x] Quiz completes with immediate explanations and final review.
- [x] Generated material shows summary, cards and quiz only after review tick.
- [x] Saved generated cards appear in the deck and generated practice is unranked.
- [x] Quiz history and accuracy trend update.

### Quiz page
- [x] Multiple choice, true/false, short answer, maths and multiple answer render.
- [x] Answer checking is deterministic; feedback appears before Next.
- [x] Timer counts down and auto-submit logic is implemented.
- [x] Exit warns that answers will not be saved.
- [x] Result screen shows score, accuracy, XP, ranked status, mastery note, achievements and
      per-question explanations.
- [x] Repeated identical quiz key does not inflate leaderboard count.
- [x] Pop quiz mode link carries `mode=pop` and schedules the next prompt after completion.

### Coin economy & Reward Shop
- [x] Completing a quiz adds coins and a ledger entry; the result screen shows the calculation.
- [x] Higher accuracy, difficulty and streak each raise the payout.
- [x] Free avatars can be applied without buying; premium avatars require a purchase.
- [x] Purchasing a premium avatar changes the balance and applies it.
- [x] Custom portrait unlock accepts a PNG/JPG upload, crops it, and applies the stored image.
- [x] Character creator unlock is required before character items can be bought.
- [x] Owned character items appear in My Character; unowned options are locked.
- [x] Saved character survives a reload.
- [x] Gallery tab is locked without a pass and shows fictional peer characters with one.
- [x] Insufficient balance blocks a purchase with a visible message.
- [x] Older saved profiles without a shop are given a wallet on load.
- [x] Daily goal can be switched between study time, coins earned and quizzes completed.
- [x] Dashboard ring and labels show the chosen metric and correct today-only progress.
- [x] Parent report shows the chosen goal type.
- [x] Matching sets show a full preview, buy only missing items, and apply the whole look.
- [x] Skin, hair, outfit and accent colours save and persist across reload.
- [ ] With `VITE_GOOGLE_CLIENT_ID` set: Settings → link Google → sign out → “Sign in with Google”
  opens the same account.
- [x] Parent settings show linked children and report delivery toggles.
- [x] Teacher settings set assignment defaults and the student-notification choice.
- [x] New assignments use the teacher’s default classroom, type, due offset and due time.
- [x] The child sees the goal and blocked list but cannot edit them.
- [x] StudyPilot social/reward routes show the focus-lock gate while the goal is incomplete.
- [x] Completing the goal unlocks those routes for the rest of the day.
- [x] The UI plainly states that device-wide app blocking needs an OS/browser control.

### Assistant
- [x] No API request is made when live AI is not configured (env gate).
- [x] Offline replies use real tasks/mastery/attempts.
- [x] Live AI verified end-to-end through the secure proxy with local Ollama `llama3.2:1b`.
- [x] Live badge shows the model name; API key remains server-side.
- [x] Suggestion chips work.
- [x] Actions navigate to relevant pages.
- [x] Flashcards from note summary can be saved.
- [x] Visible mode labels and AI caution.
- [x] Context sidebar shows real profile data.

### Progress & grades
- [x] Study activity chart respects 7/30/90-day range.
- [x] Subject performance, accuracy trend, radar and strongest/weakest lists.
- [x] Add/delete grades; weighted average updates.
- [x] Grade trend estimate, confidence and method explanation.
- [x] “Not assessed” is clearly distinct from zero.

### Focus mode
- [x] Start, pause, resume, reset.
- [x] Subject/task selection.
- [x] Focus/break switching, custom durations.
- [x] Immersive view/fullscreen.
- [x] Theme, accent and ambient generated sound controls.
- [x] Completing a block records a session, XP and a focus notification (verified by advancing
      the clock in the browser test environment).
- [x] Pop-quiz scheduler is blocked on `/focus`.

### Reminders & notifications
- [x] Bell unread count and popover.
- [x] Mark read / mark all read / dismiss / snooze.
- [x] Multiple scheduled reminders displayed.
- [x] Quiet hours/DND messages.
- [x] Sound test.
- [x] Browser permission control appears and explains support.
- [x] History toggle shows dismissed items.
- [x] Reminder schedule persists; duplicates prevented by keys.

### Pop quizzes
- [x] Enabled with grade-appropriate defaults.
- [x] Preview button immediately opens a personalised quiz.
- [x] Start/remind later/skip.
- [x] Allowed hours, daily cap, minimum gap, frequency/random bounds stored.
- [x] Subjects/types/question count/difficulty/time customisation.
- [x] Never appears on quiz/focus route or over an open dialog.
- [x] Preview does not consume daily quota.

### Leaderboard, community & achievements
- [x] Overall/grade/classroom/subject categories.
- [x] Top-three podium, current rank and distance to next rank.
- [x] 80% threshold, 5+ questions, unique keys, shared ranks.
- [x] Monthly reset countdown and archived history.
- [x] Privacy opt-out, anonymous, hidden stats/XP/streak/achievements.
- [x] Community fictional profile modal with public-only data.
- [x] No messaging/contact feature.
- [x] Achievement XP/level/challenges, optional gamification and animations.
- [x] Celebration respects settings.

### Teacher
- [x] Separate teacher nav/dashboard/widgets.
- [x] Three fictional classrooms, rosters and class mastery.
- [x] Support signals are clearly evidence-based, not diagnoses.
- [x] Publish assignment, announcement and target weak topics.
- [x] Record a class mark in a linked demo student’s shared data.
- [x] Analytics teaching brief generated, editable, downloadable.
- [x] No student private notes exposed.

### Parent
- [x] Separate parent nav/dashboard/widgets.
- [x] Switch Maya/Leo; read-only workload and progress.
- [x] Weekly/monthly report, grade trend, study activity and suggestions.
- [x] Report preferences persist on the parent profile.
- [x] Parent cannot change child tasks, theme or grades.
- [x] Important seeded notifications present.

### Appearance & settings
- [x] 12 presets apply immediately.
- [x] Light/dark/system toggles; top-bar sun/moon.
- [x] Independent light/dark token editing.
- [x] Contrast warnings.
- [x] Fonts, radius, shadows, transparency, blur, animation, spacing, icon style.
- [x] High contrast and reduced motion.
- [x] Background pattern and safe local image upload.
- [x] Save/rename/duplicate/delete/export/import custom themes.
- [x] Per-profile settings survive refresh.
- [x] Settings category search.
- [x] Reset each category, restore defaults, clear history, reset demo data, restart onboarding.
- [x] Export/import all data and settings JSON.

### Responsive/accessibility
- [x] Desktop sidebar and mobile drawer/bottom dock are implemented.
- [x] Main layout collapses to one/two columns on smaller widths.
- [x] Keyboard Cmd/Ctrl+K command palette.
- [x] Visible focus outlines and labelled controls.
- [x] Reduced motion support.
- [x] Charts have readable tick colours via CSS tokens.
- [ ] A formal screen-reader audit and device-lab screenshot matrix remain recommended before a
      real school rollout (not available in the hackathon environment).

### Persistence
- [x] Refresh preserves academic data, settings, theme, notifications, pending quiz history.
- [x] Export downloads JSON; import validates and normalises.
- [x] No hidden network dependency for core study features (fonts may load online; system
      fallbacks exist).

---

## Known limitations (honest)

1. **No real backend database or cross-device accounts.** Single-browser demonstration only.
2. **No closed-browser push.** In-app reminders require the page to be open.
3. **Live AI requires configuration.** Offline mode is the tested default.
4. **Language is English-only.** No unsupported translation claims.
5. **Custom user topics have no verified question-bank coverage.** Their practice button is
   disabled; they can still be tracked and manually adjusted.
6. **Some UI copy uses local date formats; the leaderboard uses UTC months.** Both are explained
   in the UI/docs.
7. **Background images use localStorage**, so very large images are rejected to avoid storage
   failure.
8. **The parent report is in-app only**; no email delivery.
9. **Browser tests were performed on desktop Chromium.** Mobile layouts use responsive CSS but a
   physical-device test matrix is still recommended.
10. **Fictional class topic mastery** is seed data; individual student evidence comes from real
    in-browser quiz attempts.

---

## Reproduce the build

```bash
npm ci
npm test
npm run build
npm run preview
```

Expected: 95 passing tests, TypeScript passes, Vite production build completes.
