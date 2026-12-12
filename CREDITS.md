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
| React Router DOM | MIT | Client-side routing |
| Vitest | MIT | Automated algorithm tests |
| clsx | MIT | Conditional class names |
| Node.js built-in `http` | MIT (Node) | Optional secure AI proxy |
| Ollama | MIT | Optional local runtime for live AI |
| Llama 3.2 1B | Meta Llama 3.2 Community License | Optional small local language model |
| Google Identity Services | Google APIs Terms of Service | Optional “Sign in with Google” (loaded only when configured) |
| Nodemailer | MIT-0 | Optional email verification and PIN-reset codes (server only) |
| Chrome Extensions API (Manifest V3) | Chrome platform | Focus Guard website blocking |

These packages are installed via npm; their full licence texts live in their respective
`node_modules` packages. No package code was copied into the app source.

## Fonts

- **Fraunces**, **DM Sans** and **Outfit** are loaded from Google Fonts (SIL Open Font License).
- If the network is unavailable, the app falls back to Georgia/system UI fonts.

## Visual assets

- Avatars are native emoji (rendered by the operating system) – no external avatar images.
- Background patterns, gradients, grids, orbit/wave motifs and the logo are generated with CSS.
- Focus ambient sounds and notification chimes are synthesised locally using the Web Audio API.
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
- added Google account linking, email verification codes with PIN reset, and the Focus Guard Chrome extension for the parent focus goal,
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
| _(add name)_ | _(e.g. problem research, onboarding copy, testing, presentation)_ |
| _(add name)_ | _(e.g. UI polish, teacher flow review, documentation)_ |
| _(add name)_ | _(e.g. demo rehearsal, accessibility checks, Q&A prep)_ |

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
