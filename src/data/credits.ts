/**
 * Everything shown on the in-app Credits page. Keep this in sync with CREDITS.md.
 *
 * TEAM: add each real team member and what they actually did before submission.
 * Leave it empty rather than inventing names — the page hides the section when empty.
 */

export interface TeamCredit {
  name: string
  contribution: string
}

export const TEAM: TeamCredit[] = [
  { name: 'Aazan · Grade 7B', contribution: 'AI study planner and “Why this?” reasons; mastery, quizzes and Hard Mode; My Subjects, sign-in and the Start here card.' },
  { name: 'Ayyat · Grade 7B', contribution: 'My Work tasks and reminders; notes, flashcards, My Progress and grades; teacher and parent views, Focus Mode and rewards.' },
]

export interface AIToolCredit {
  tool: string
  model: string
  usedFor: string[]
}

export const AI_TOOLS: AIToolCredit[] = [
  {
    tool: 'OpenCode',
    model: 'DeepSeek',
    usedFor: [
      'Built the first version of the app: project setup, pages, data model and core algorithms',
      'Wrote the fictional demo data, question templates and first drafts of the documentation',
    ],
  },
  {
    tool: 'Claude Code',
    model: 'Claude Opus',
    usedFor: [
      'Reviewed the project against the GlenTech AI Hackathon guide',
      'Fixed bugs (Hard Mode timer, mobile menu labels, demo coin balance, a date-dependent test)',
      'Added username + PIN sign-in, grouped navigation and this Credits page',
      'Added Google account linking, email-code sign-in and account deletion',
    ],
  },
]

export interface LibraryCredit {
  name: string
  licence: string
  usedFor: string
}

export const LIBRARIES: LibraryCredit[] = [
  { name: 'React & React DOM', licence: 'MIT', usedFor: 'User interface' },
  { name: 'TypeScript', licence: 'Apache-2.0', usedFor: 'Type safety' },
  { name: 'Vite', licence: 'MIT', usedFor: 'Development server and production build' },
  { name: 'Tailwind CSS', licence: 'MIT', usedFor: 'Styling on top of CSS variables' },
  { name: 'Lucide React', licence: 'ISC', usedFor: 'Icons' },
  { name: 'Recharts', licence: 'MIT', usedFor: 'Progress, mastery, grade and class charts' },
  { name: 'Tesseract.js', licence: 'Apache-2.0', usedFor: 'Reading text from syllabus photos in the browser (quiz maker and Generate)' },
  { name: 'React Router', licence: 'MIT', usedFor: 'Page navigation' },
  { name: 'Vitest', licence: 'MIT', usedFor: 'Automated algorithm tests' },
  { name: 'clsx', licence: 'MIT', usedFor: 'Conditional class names' },
  { name: 'Google Identity Services', licence: 'Google APIs Terms', usedFor: 'Optional “Sign in with Google”' },
  { name: 'Supabase (supabase-js)', licence: 'MIT / Supabase Terms', usedFor: 'Optional live shared data: database, sign-in and realtime sync' },
  { name: 'Resend (email API)', licence: 'Resend Terms', usedFor: 'Optional email sign-in codes (server only)' },
  { name: 'Ollama + Llama 3.2 1B', licence: 'MIT / Llama 3.2 Community', usedFor: 'Optional local live AI' },
]

export const ASSETS: { title: string; detail: string }[] = [
  { title: 'Fonts', detail: 'Fraunces, DM Sans and Outfit from Google Fonts (SIL Open Font License), with system fallbacks.' },
  { title: 'Avatars & art', detail: 'Native emoji and characters drawn in code. No stock photos or copyrighted illustrations.' },
  { title: 'Sounds', detail: 'Focus sounds, chimes and sound effects are generated in the browser with the Web Audio API. No audio files.' },
  { title: 'Study content', detail: 'Question templates, facts and explanations were written for this project and reviewed by the team.' },
  { title: 'Sample data', detail: 'Every student, teacher, parent, class and mark is fictional demonstration data.' },
]
