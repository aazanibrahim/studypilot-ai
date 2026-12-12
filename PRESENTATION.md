# Three-Minute Judge Demonstration

Goal: show one connected learning loop, not a tour of every page. Keep browser zoom at 100%,
use the dark or light theme you prefer, and reset demonstration data before presenting.

**Before you start**

```bash
npm install
npm run dev
```

Open the app, sign in as **maya** (PIN 1234), and navigate to **Settings → Data management → Reset
demonstration data** if previous testing changed the seed. Use a desktop browser. Close other
pop-ups.

---

## 0:00–0:20 — Who we are, the problem and the promise

> “We are [team names], Grade [X]. We built StudyPilot with React, TypeScript and Vite. Data is saved
> in the browser, and an optional Node server connects a live AI model so no API key reaches the
> browser. We used OpenCode with DeepSeek to build the first version and Claude Code to review and
> improve it — our Credits page lists everything.”

(The guide requires teams to state grade levels and tech stack at the start.)


> “Students do not lack apps. They have homework apps, revision apps, timers, notes and
> leaderboards — all disconnected. StudyPilot is one smart study space that looks at a student’s
> actual performance and tells them what to do next.”

Point at Maya’s dashboard (Grade 8 demonstration student).

> “This is not a generic timetable. The plan is built from her real science test, her actual
> mastery evidence and the time she has available.”

## 0:20–0:55 — Show adaptive evidence, not fake AI

Open **Next best move → Practise this**.

> “StudyPilot noticed Algebra has the weakest evidence. It generates a short standard quiz at
> Grade 8 difficulty. Questions come from verified templates, not a mocked chatbot.”

Answer 2–3 questions. After one wrong answer, show the explanation.

> “Feedback is instant and deterministic. The answer is checked against a real answer key, and
> the explanation is visible.”

Finish or exit the quiz. Open **My Progress**.

> “That attempt updates topic mastery, accuracy and the plan. Mastery needs at least three
> answers; otherwise it stays ‘Not assessed yet’. We never label a learner weak from one test.”

Point to the mastery bars and grade estimate.

> “The grade prediction is a transparent weighted trend, labelled as an estimate — not a promise.”

## 0:55–1:25 — Work, focus and the daily plan

Open **My Work**.

> “Homework, assignments, tests and exams live in one place. Each event can have several
> reminders, like one week, one day and thirty minutes before an exam.”

Open a task and show multiple reminder chips.

Open **Focus Mode**, start a short session, pause and resume.

> “A distraction-free Pomodoro timer, locally generated ambient sound, and automatic study-time
> logging. Pop quizzes are blocked during focus and quizzes.”

Go back to the dashboard.

> “Completing work and study sessions immediately change the plan. The recommendation is
> explainable — every block says why.”

## 1:25–1:55 — Grade-adaptive experience and appearance

Open Settings → Study preferences, change Maya’s grade from 8 to 3.

> “The interface is not just recoloured. Navigation language, typography, spacing, widgets and
> quiz difficulty change for a junior learner. Maya’s data is preserved.”

Point out **My Den / My Jobs / Play & Learn** and the larger controls. Change back to 8.

Open **Settings → Appearance**.

> “Every profile has independent light and dark palettes, twelve presets, custom colours, fonts,
> contrast warnings, reduced motion and accessibility options. An older student can still choose
> a playful theme.”

Show one preset or toggle light/dark.

## 1:55–2:25 — Three real experiences

Open the avatar menu, choose **Daniel Rivera (Teacher)** and enter PIN 1234.

> “Teachers get a separate professional workspace: three classrooms, collective weak topics,
> support signals and assignment publishing.”

Click **Assignments → New assignment**, fill a title quickly and publish.

> “Publishing writes the task into the linked fictional student’s My Work, with teacher
> attribution and reminders. Student and teacher settings stay independent.”

Switch to **Jordan Chen (Parent)** the same way (PIN 1234).

> “Parents get a calm read-only view of their two fictional children — workload, study time,
> strengths and practical support suggestions. A parent can never overwrite a child’s learning
> settings.”

Scroll to the weekly summary.

## 2:25–2:50 — Community, gamification and honesty

Open **Leaderboard** (as Maya if time allows).

> “Monthly rankings count only unique standard quizzes completed at 80% or higher. Accuracy
> breaks ties, duplicate quiz keys cannot farm ranks, and the board resets monthly. Participation
> is optional and private grades never appear.”

Optionally open **Pop Quiz Settings → Preview now** to show a personalised short retrieval prompt
with Start/Remind/Skip.

> “Pop quizzes never punish skipping and never interrupt a quiz or focus session.”

Close the pop-up.

## 2:50–3:00 — Close with the honest AI story

> “Offline, the intelligence is a verified, explainable rules and evidence engine using real
> student data and spaced repetition. Live AI can be connected through a secure server proxy, but
> we label which mode answered, we never expose API keys, and we clearly say AI can make
> mistakes. Notifications are in-app while the browser is open — we do not pretend closed-browser
> push exists. Thank you.”

---

## Backup answers if a click fails

- If a live AI key is not configured, say: “This is the offline verified engine; the badge at the
  top of the assistant tells you which mode is active.”
- If a pop-up does not appear, use **Pop Quiz Settings → Preview now**.
- If the quiz bank is short, explain it is a finite verified bank and the preview shows exactly
  how many questions are available.
- If the demo has been changed, **Reset demonstration data** restores the fictional seed.

## Do not claim

- Do not say live AI is running when the badge says offline.
- Do not say reminders work after the browser is closed.
- Do not call the demo profiles real users.
- Do not claim a team member built a part you cannot explain.
