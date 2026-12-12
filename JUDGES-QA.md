# Judges' Q&A — Beginner-Friendly Explanations

These answers are intentionally short and easy for any team member to deliver.

---

### 1. What problem does StudyPilot solve?

Students juggle separate homework, notes, timetable, revision and productivity apps. StudyPilot
combines them and uses evidence from a student’s own quiz answers to decide what to study next.
The key loop is:

> real work → quiz evidence → updated mastery → new plan → new quiz.

### 2. What makes this different from a pretty dashboard?

The plan is not hardcoded. Completing a task, finishing a quiz, changing an exam date, adding a
grade or recording a focus session changes the recommendation. Every recommendation displays its
reason. The weekly demo data even shows the weaker algebra topic being prioritised over stronger
geometry.

### 3. Is the AI real?

There are two modes, and the UI labels both:

- **Offline evidence engine** — deterministic rules, verified templates and actual stored data.
  This is the default and is not a language model.
- **Live AI** — optional, through a secure Node proxy with the API key on the server only.

We do not show a hardcoded chat answer and call it AI. The assistant says when a request is
outside its offline knowledge.

### 4. How does mastery work?

Every answered question is evidence. StudyPilot needs at least three answers before it shows a
score. Correct answers on harder and more recent questions count more. A 30-day half-life lets
older evidence fade. Mastery updates after every quiz. A topic is never permanently weak.

Formula:

```text
weight = recency weight × (0.8 + 0.2 × difficulty)
mastery = weighted correct answers ÷ total weight × 100
```

Confidence and trend are shown separately. “Not assessed yet” is used deliberately.

### 5. How are weak topics identified?

They are the lowest **assessed** mastery topics, with spaced-revision timing and manual
“tricky” flags considered. Topics without three answers are excluded. The dashboard explains that
these labels are temporary.

### 6. How does the daily plan work?

It considers:

- exam/test/homework deadlines and priority,
- available time today and the student’s daily goal,
- weak-topic mastery and days since practice,
- subject difficulty, current grades, preferred subjects and learning style.

It budgets minutes to fit the day. The output always includes a plain-language reason.

### 7. How do quizzes adapt?

`buildQuiz()` uses the student’s grade to choose a difficulty range, filters verified questions by
the selected subject/topics/types, prefers questions not seen recently and avoids repeated prompts
in the same quiz. Hard Mode increases difficulty and grants bonus XP but does not change ranked
scoring rules.

### 8. Are quiz answers marked fairly?

Yes. Answers are checked deterministically: text is normalised, multiple-answer order does not
matter, numeric equivalence and simple fractions are accepted. Accuracy is computed from stored
answer correctness. There is no “AI decided your mark” step.

### 9. How is the leaderboard protected from cheating?

- Unique quiz keys count once, so repeating the same quiz cannot farm ranks.
- At least 5 questions are required.
- Standard/Hard eligible quizzes only; custom/generated practice is unranked.
- 80%+ accuracy is required (configurable only at platform level).
- Accuracy is the tie-breaker; equal records share a rank.
- Scores come from answers, not an editable number.
- Month boundaries are UTC and history is archived.

For a real deployment, server-side validation and authentication would additionally be required;
we say that honestly.

### 10. How are reminders scheduled?

Each task has an array of minute offsets. The next fire time is `due − offset`. The engine checks
while the page is open, respects quiet hours/DND, uses dedupe keys such as
`taskId:offset:due`, and persists fired keys. Multiple reminders can exist per event. Changing the
due date generates new times; completing/deleting a task cancels future nudges.

### 11. Do notifications work when the browser is closed?

No. We explicitly do not claim that. Closed-browser push needs a service worker, push
subscriptions and a push service. The app explains this limitation in the Notification Centre and
the docs.

### 12. How is data stored?

In browser `localStorage`, saved automatically, with JSON export/import. It is device-local, not a
database and not cross-device sync. The demo reset restores fictional seed data.

### 13. How do student, teacher and parent share data?

They share one in-memory/storage state but render different role interfaces. The teacher can
publish tasks into linked demo students’ data. The parent reads linked children’s data. Each
profile has independent appearance, settings, notifications and widgets. Teacher/parent cannot
change a child’s private notes or theme.

### 14. How does grade adaptation work?

Grade 1–3 is playful with large controls and simple language; 4–6 is gamified; 7–9 is a modern
scholar dashboard; 10–12 is dense/professional with exam focus. Changing grade updates navigation
labels, default widgets, typography, spacing and difficulty while preserving academic data. A
manual design-pack override is available.

### 15. Where is accessibility handled?

Keyboard focus styles, labelled buttons, an accessible command palette, contrast warnings,
high-contrast mode, reduced-motion/reduced-animation settings, responsive layouts, semantic
headings and native inputs. We are honest that a formal screen-reader and physical-device audit
would still be needed before a school rollout.

### 16. What happens if the live AI server is down?

The UI falls back to the offline engine with a visible warning. The student’s tasks, notes and
data are unaffected.

### 17. Is any real personal data collected?

No. The app asks for a fictional display name, an emoji avatar, a made-up username and a practice
PIN. The PIN stays in the browser as a salted hash and is never sent anywhere. It does not ask for
photographs, addresses or contact details. Community uses fictional sample profiles. Live AI, if
configured, receives only a compact academic summary.

### 18. What is the biggest limitation?

This is a single-device hackathon demonstration. Closed-browser push, real cross-device accounts
and real multiplayer would require a secure backend database, authentication and push
infrastructure. We implemented and tested a smaller honest product rather than pretending those
exist.

### 19. What would you build next?

- A server-backed version with authenticated guardian/teacher relationships and school SSO.
- Push notifications and downloadable reports.
- A larger, curriculum-mapped verified question bank with teacher review.
- More localisation, after proper translation work.
- Classroom pilots to validate the mastery and priority heuristics.

### 20. How would you explain the project in one sentence?

“StudyPilot turns a student’s real learning evidence into an explainable plan, adaptive quizzes
and a calm study space — with separate teacher and parent views and no fake AI claims.”
