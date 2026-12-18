# Credits

## Project

**StudyPilot AI — Your Smart Study Space** was created for the **GlenTech Summit I AI
Hackathon**. All learner, teacher, parent, school, classroom and assessment data in the app is
fictional sample data created for demonstration. No real personal information is collected.

The application was built as a complete working prototype. It is not a mocked UI: onboarding,
subjects, tasks, notes, flashcards, quizzes, adaptive mastery, planning, reminders, themes,
leaderboard, teacher publishing, parent reports, import/export and tests all function.

## Libraries and tools

| Dependency / tool | Licence (upstream) | Used for |
|---|---|---|
| React / React DOM | MIT | User interface |
| TypeScript | Apache-2.0 | Type safety |
| Vite | MIT | Development and production build |
| Tailwind CSS | MIT | Utility styling layered over CSS variables |
| Lucide React | ISC | Consistent icon system |
| Recharts | MIT | Study activity, mastery, grade and class charts |
| Tesseract.js | Apache-2.0 | Reading text from syllabus photos in the browser (quiz maker and Generate); its engine and English language data download from the jsDelivr CDN on first use |
| React Router DOM | MIT | Client-side routing |
| Vitest | MIT | Automated algorithm tests |
| clsx | MIT | Conditional class names |
| Node.js built-in `http` | MIT (Node) | Optional secure AI proxy |
| Ollama | MIT | Optional local runtime for live AI |
| Llama 3.2 1B | Meta Llama 3.2 Community License | Optional small local language model |
| Google Identity Services | Google APIs Terms of Service | Optional “Sign in with Google” (loaded only when configured) |
| Supabase (supabase-js) | MIT (client library); Supabase Terms of Service (hosted service) | Optional live shared data: database, sign-in and realtime sync (only when configured) |
| Resend (email API) | Resend Terms of Service | Optional email sign-in codes, sent from the server only when a key is configured |

These packages are installed via npm; their full licence texts live in their respective
`node_modules` packages. No package code was copied into the app source.

## Fonts

- **Fraunces**, **DM Sans** and **Outfit** are loaded from Google Fonts (SIL Open Font License).
- If the network is unavailable, the app falls back to Georgia/system UI fonts.

## Visual assets

- Avatars are native emoji (rendered by the operating system) – no external avatar images.
- Background patterns, gradients, grids, orbit/wave motifs and the logo are generated with CSS.
- Focus ambient sounds, notification chimes and sound effects are synthesised locally using the Web Audio API.
  There are no downloaded audio files or third-party samples.
- No stock photography, copyrighted illustrations or scraped textbook content is included.
- Question content and explanations were authored for this project, including templated
  mathematics and curated facts. They are reviewed in code but should always be checked against
  a teacher/curriculum before real classroom use.

## AI assistance — honest disclosure

Two AI coding tools were used. The same list appears on the in-app **Credits** page.

**OpenCode, running the DeepSeek model** — built the first version of the app:

- scaffold the React/TypeScript project,
- write and refactor application code,
- design the seeded fictional demonstration data and verified question templates,
- implement and review algorithms,
- run build/tests and fix bugs,
- draft this documentation.

**Claude Code (Claude Opus)** — later review and improvements:

- reviewed the project against the GlenTech AI Hackathon segment guide,
- fixed bugs (Hard Mode timer, mobile menu labels, the 100k demo coin balance, a date-dependent test),
- added username + PIN sign-in, grouped navigation and the in-app Credits page,
- added Google account linking, email-code sign-in and account deletion,
- updated the documentation to match.

This is disclosed because honesty about AI assistance is part of the hackathon criteria. The
application itself also distinguishes between its **offline rule-based engine** and an optional
**live AI** answered through a secure proxy. No AI-generated feature is presented as a live
language model unless it actually is.

No real student data was used to train, test or demonstrate the app.

## Team contribution log

> **Fill this in honestly before submission.** The build assistant cannot know which human team
> members contributed what. Do not invent names or contributions. Delete rows that do not apply.
> Add the same names to `TEAM` in `src/data/credits.ts` so they appear on the in-app Credits page.

| Team member | Actual contribution |
|---|---|
| Aazan (Grade 7B) | AI study planner and “Why this?” reasons; mastery, quizzes and Hard Mode; My Subjects, sign-in and the Start here card |
| Ayyat (Grade 7B) | My Work tasks and reminders; notes, flashcards, My Progress and grades; teacher and parent views, Focus Mode and rewards |

All team members should be able to explain:

1. the student problem and why one connected space helps,
2. how mastery is calculated and why sparse evidence is “not assessed”,
3. how the priority engine uses deadlines, mastery and available time,
4. how the leaderboard prevents duplicate/easy-quiz farming,
5. what is offline rules versus live AI,
6. what limitations remain (closed-browser push, local-only storage, no real multiplayer).

## Acknowledgements

- GlenTech Summit organisers and judges.
- The open-source maintainers of the libraries above.
- Teachers and students whose feedback shaped the problem framing (add specific
  acknowledgements only if true).
