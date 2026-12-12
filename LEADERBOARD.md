# Monthly Quiz Leaderboard

StudyPilot has an optional leaderboard for competitive retrieval practice. It intentionally
ranks **successful practice**, not intelligence, grades or popularity.

---

## Definitions

A **ranked quiz** is an attempt that:

1. was completed (unfinished quizzes are never stored or ranked),
2. used standardised difficulty (Standard or Hard),
3. had at least **5 questions** (`MIN_RANKED_QUESTIONS = 5`),
4. was marked `rankedEligible` by the server-side-style deterministic quiz system,
5. is not a custom-difficulty personal-practice quiz,
6. is not a generated/free-text quiz.

A **successful quiz** additionally meets the default passing threshold of **80% accuracy**
(`RANK_PASS = 80`). Only the platform/competition configuration may change this constant; there
is no learner-facing control to alter ranked scoring.

**Monthly score** = count of unique successful quiz keys completed during the current month.

---

## Ranking rules

For each learner, attempts are deduplicated by quiz key:

```text
subjectId + sorted topic keys + difficulty + question count
```

- A repeated identical quiz is counted **once** even if attempted multiple times.
- If a repeated key has multiple attempts, the best accuracy is used for the display of that
  unique quiz, but it still contributes only one count.
- Below-threshold attempts are excluded.
- Unranked/custom attempts are excluded.
- Short attempts are excluded.
- Editable scores are not accepted; accuracy comes from stored answer correctness.

Sorting:

1. **Quizzes descending** (primary)
2. **Average quiz accuracy descending** (first tie-breaker)
3. Name (deterministic display order only; does **not** break a shared rank)

Shared ranks: if two learners have the exact same quiz count and accuracy, they receive the
**same rank**. The next distinct record skips accordingly. The UI shows `=` beside shared ranks.

Only eligible attempts that have at least one successful quiz appear on the board.

---

## Categories and privacy

- **Overall** — all participating profiles.
- **Same grade** — active learner’s grade.
- **Classroom** — the active learner’s fictional classroom.
- **Subject** — selected subject.

Privacy settings apply before display:

- Leaderboard opt-out removes the active learner entirely.
- Anonymous name replaces the learner’s name.
- Hidden quiz statistics show “—” instead of counts/accuracy.
- Hidden XP, streak and achievements are not displayed.
- Private grades, notes, mistakes and study history are never shown.

Competition can be disabled at any time without affecting learning evidence.

---

## Month boundaries and history

- Month key = UTC `YYYY-MM`.
- The current calendar month is used consistently (`LEADERBOARD_TIMEZONE = UTC`).
- The app checks for a month rollover while running and on load.
- On rollover, the previous board is archived to `history[]`.
- Demonstration community monthly counts reset for the new month; active students’ attempts are
  naturally filtered by completion date.
- The dashboard shows days/hours/minutes until reset.
- Past monthly boards can be expanded on the leaderboard page.
- History entries store the public-safe display fields only.

---

## Podium and visual design

- Top three receive gold/silver/bronze podium treatment and medals.
- Current learner is highlighted.
- Table shows rank, learner, qualified quizzes, accuracy, XP, streak and rank movement versus
  the most recent stored month.
- “Your month” panel shows the distance to the next rank.
- Encouraging copy reminds users that competition is optional and not a measure of worth.

---

## Anti-cheating and fairness decisions

- Quiz accuracy is computed from answers, never from a directly editable number.
- Each unique quiz key counts once.
- Minimum question count prevents one-question farming.
- Personal customised difficulty and generated quizzes do not count.
- Unfinished attempts are not stored.
- Local leaderboard data is fictional; there is **no real cross-device competitive backend**.
- A real deployment would additionally need server-side attempt validation, signed quiz
  definitions, authentication and rate limiting. The app does not claim those exist.
- The 80% threshold, 5-question minimum and UTC month boundary are constants, not user settings.

---

## Demo data note

The seeded community and monthly history are fictional. Maya, Leo and Aisha are demonstration
students whose attempts update their own ranks when quizzes are completed in the browser.
Community peers have stored sample counts. No “live online user” count is shown or invented.

---

## Worked example

Maya completes:

| Attempt | Questions | Accuracy | Unique key? | Counts? |
|---|---:|---:|---|---|
| Algebra standard | 6 | 83% | Yes | ✅ |
| Algebra standard (same key again) | 6 | 100% | No | ❌ duplicate |
| Geometry standard | 6 | 75% | Yes, but below 80% | ❌ |
| Fractions easy custom | 6 | 90% | Custom difficulty | ❌ |
| Biology standard | 4 | 100% | Too few questions | ❌ |
| Grammar standard | 10 | 90% | Yes | ✅ |

Maya’s monthly total = **2**; accuracy = average of the two successful unique quizzes.
