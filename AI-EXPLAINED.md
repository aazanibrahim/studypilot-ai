# AI, Adaptive Learning & Study Prioritisation — Explained

This is the document to read if a judge asks, **“How does the AI actually work?”**

StudyPilot uses two clearly separate systems:

1. **Offline evidence engine** — deterministic TypeScript rules, verified question templates,
   stored performance data and spaced repetition. This is the default and works with no API key.
2. **Optional live AI** — an OpenAI-compatible model behind a server proxy. It is only active
   when configured. The UI labels every reply **Live AI** or **Offline rule/evidence engine**.

Neither mode is allowed to invent a mastery score. The interface states that AI can make
mistakes and generated content requires review.

---

## 1. What the assistant can do offline

`lib/ai.ts` uses intent detection on the learner’s message and builds replies from actual data:

| Intent | What is used |
|---|---|
| “What should I study?” | `computePriorities()` — real tasks, deadlines, mastery, budget |
| “Explain algebra / cells / fractions…” | A curated concept library with simpler/grade/advanced explanations |
| “Quiz me” | Verified question bank + weak-topic selection + grade difficulty |
| “Analyse my mistakes” | Incorrect answers grouped by topic from recent attempts |
| “What are my weak topics?” | `weakTopics()` from mastery evidence only |
| “Summarise my notes” | Deterministic extractive summary (term frequency) |
| “Build an exam plan” | Real exam date, days remaining, weak topics and study budget |
| “I feel overwhelmed” | Task broken into five concrete steps |
| “How am I doing?” | Real attempt accuracy, study minutes, streak and grade average |

If the request is outside the verified library, the assistant says so instead of pretending to
know. This is deliberate: a small, honest system is more trustworthy than a fake chatbot.

**Tone and detail settings** change the offline answer style. Explanation level
(`simpler`/`grade`/`advanced`) selects different concept text.

### Live AI

`AssistantPage` checks `VITE_LIVE_AI === 'true'` before calling `/api/ai/health`.
`server/index.mjs`:

- reads `AI_API_KEY`, `AI_BASE_URL` and `AI_MODEL` from the server environment or `.env.local`,
- exposes no key to the browser,
- caps message/context size, rate limits, times out and validates responses,
- builds a system prompt that forbids invented grades and requests no personal data.

This development setup uses **Ollama + `llama3.2:1b`** via the OpenAI-compatible endpoint at
`http://127.0.0.1:11434/v1`. Start both sides with `npm run dev:live`. The app badge reads
**Live AI connected · llama3.2:1b** when the proxy and Ollama are available.

If the server or Ollama is absent, or returns an error, the UI falls back to the offline engine
with a visible warning. The app **does not** pretend an offline answer came from a language model.

---

## 2. Verified question generation

`data/questions.ts` contains:

- hand-written factual questions across mathematics, science, English, history, geography,
  computing, biology, chemistry, physics, Spanish and literature,
- procedural mathematics generators for algebra, geometry, fractions, percentages, statistics
  and calculus,
- multi-answer and short-answer banks,
- variants across difficulty 1–3.

`buildQuiz()`:

- takes a topic list, question count, question types, difficulty and the profile’s grade,
- maps grade to a target difficulty (younger learners start gentler),
- uses seeded pseudo-randomness so tests can be repeatable,
- generates prompt variants so a quiz is not a repeated screenshot,
- prefers question IDs the learner has not recently seen (`seenQuestionIds`),
- avoids duplicate prompts within an attempt,
- falls back honestly: if a topic/type combination has no verified coverage, the returned quiz
  can be shorter. The UI displays the actual number of available questions.

**Human review:** content generated from pasted notes is shown as a summary, draft cards and
draft quiz. Nothing is saved or practised until the learner ticks “I reviewed this content”.
Generated practice is explicitly unranked and does not claim topic mastery, because free-text
answers cannot be reliably mapped to the verified topic taxonomy.

---

## 3. Adaptive mastery

Implementation: `lib/mastery.ts`.

Each answered question is evidence for its topic. Mastery is **not** a permanent label and is
not based on one score.

### Evidence rule

A topic needs **at least 3 answers** before it gets a mastery number. With fewer, it is
**“Not assessed yet”** with low confidence. This prevents a lucky guess or a single bad day from
defining a learner.

### Score

Each answer receives a weight:

```text
recencyWeight = 0.5 ^ (ageInDays / 30)       // 30-day half-life
difficultyWeight = 0.8 + 0.2 × difficulty    // difficulty 1–3
answerWeight = recencyWeight × difficultyWeight
```

The mastery estimate is the weighted proportion correct:

```text
mastery = round(100 × Σ(correct × answerWeight) / Σ(answerWeight))
```

This means recent work matters more, and correctly answering a harder question contributes more
than an easy one. Older evidence fades but is not deleted.

### Confidence and trend

- `confidence` rises with evidence count, capped below 1. It is an estimate, not certainty.
- `trend` compares the last 14 days with older evidence and is shown as ↑/↓ points.
- `lastPractised` drives spaced revision.

### Weak and strong topics

Weak topics are the lowest **assessed** mastery values. Topics with no evidence are never
labelled weak. Strong topics get occasional spiral review so knowledge does not fade.

### Manual adjustments

A learner can mark a topic “I know this” (source `manual`) or reset it in the subject page.
Manual confidence is preserved until reset. This keeps the learner in control of their learning
profile.

### What happens after a quiz

`submitQuiz()` appends the attempt, recalculates mastery from every stored answer, awards
achievements, updates XP and sets the next pop-quiz time. There is no cached stale ranking.

---

## 4. Study priority engine

Implementation: `lib/priority.ts`.

### Inputs

- open tasks and type (exam/test/assignment/homework/revision),
- due dates, estimated minutes and priority,
- topic mastery, evidence count, trend and last practised,
- available minutes for today and the learner’s daily goal,
- preferred subjects and manual “I find this tricky” topics,
- adaptive/weak-first preferences, pacing preference and learning style.

### Daily budget

```text
budget = min(availableMinutesToday, dailyGoalMinutes)   // at least 10 minutes
```

This stops a young learner with an open evening from receiving a university-length plan.
A resting day still offers a small minimum.

### Task urgency

Urgency is graded: overdue (highest), <6 hours, today, tomorrow, within three days, this week,
later. Task-type weight adds exam/test importance. Priority and preferred subjects add a small
boost.

### Weak-topic blocks

Weak topics are ranked by low mastery and revision gap. Manual weak topics stay until the learner
changes them. A revision block is labelled according to learning style
(“Read & annotate”, “Diagram & recall”, “Revise”).

### Subject ranking / explanations

For every subject the engine combines deadline urgency, mastery deficit, grade average, subject
difficulty and preference. Reasons are generated in plain language, e.g.:

> “Algebra mastery is 60% and trending down recently. A short revisit is the highest-value use
> of this slot.”

### "Why this?" on the dashboard

Each plan block also carries its **factors**: the scored pieces behind it, shown on the dashboard
under **Why this?** For a task they are the deadline, task type, the student's own priority mark
and a favourite-subject bonus, each with the points it added, so the total matches the score
(e.g. exam due tomorrow: deadline +58, exam +70, high priority +24 = 152). Revision blocks show the
gap to mastery and the number of answers behind it, a falling trend, spaced-revision timing or the
student's own flag. **How was this chosen?** opens a panel that also explains the day's time
budget (`explainBudget()`) and states the limits: the engine only sees what is in StudyPilot.

### Recalculation

The plan is derived on render from current state, so it automatically changes when work is
completed, a quiz is finished, an exam date changes, a grade is added, a session is recorded or a
weak topic improves. There is no independent generic timetable.

### Demo example (Maya)

Maya has a science test in a few days, a weaker Algebra topic and limited Friday time. The plan
first schedules the imminent science test, then a short Algebra retrieval block if budget remains.
That reasoning is visible on the dashboard, in the assistant and in the focus setup — not hidden
inside a black box.

---

## 5. Random pop quizzes

`components/overlays.tsx` runs a scheduler while the app is open:

1. Check enabled, role = student, allowed hours, quiet hours and DND.
2. Never interrupt `/quiz` or `/focus`, an open dialog, or a focused input.
3. Respect `maxPerDay`, `minGapMinutes` and the stored `nextAt` timestamp.
4. Pick a subject from the allowed list.
5. Prefer a low-mastery topic when weak priority is on; occasionally (about 1 in 5) choose a
   strong topic for spaced retrieval.
6. Build a verified quiz at grade-appropriate difficulty.
7. Offer **Start / Remind me later / Skip**. Skipping never costs XP or a streak.

Scheduling is saved in `popQuiz.nextAt`, so refreshing the page does not reset the plan. The
dedicated settings page supports fixed frequency, random min/max intervals, custom question
counts, difficulty, types, subject allow-lists and a preview button.

---

## 6. Grade prediction

Implementation: `lib/grades.ts`.

Grades are converted to percentages. StudyPilot computes a **weighted least-squares trend** over
the recorded assessment dates and projects it two weeks forward:

```text
predicted = trendAtLatest + slope × 2 weeks
```

Confidence is low/medium/high from the number of grades. The UI always labels this an
**estimate**, explains the method and states that it cannot model examiner difficulty, missed
work or future performance. It is never used to classify the learner permanently.

Letter boundaries are customisable in Settings.

---

## 7. Honest limitations

- The offline “AI” is a rule/template engine, not a generative model.
- Mastery is only as good as the evidence. Sparse data stays “not assessed”.
- The question bank is curated but finite; generated practice from free text is not ranked.
- Live AI depends on a configured external provider and can hallucinate; human review is
  required.
- No claims are made about background push, cross-device sync or real user counts.
- The demo uses fictional data, so analytics demonstrate behaviour rather than real-world
  validity.
