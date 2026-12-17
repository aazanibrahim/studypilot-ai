# Settings, Themes & Customisation

Every preference is saved **per profile**. Maya can use a playful light theme while Aisha uses a
dark professional theme, Daniel uses a top navigation bar and Jordan uses a calm minimal look.
Role switching never copies another profile’s settings.

Open **Settings** from the sidebar. Search the settings categories by words such as
`theme`, `quiz`, `reminder`, `privacy` or `focus`.
Most changes apply immediately; destructive reset actions ask for confirmation.

### Which categories each role sees

| Role | Categories |
| --- | --- |
| Student | Account, Appearance, Dashboard, Study preferences, AI preferences, Notifications, Pop quizzes, Community & privacy, Focus mode, Gamification, Data |
| Teacher | Account, Appearance, Dashboard, **Teacher settings** (assignment defaults, notify students, classrooms), Language & formats, Notifications, Data |
| Parent | Account, Appearance, Dashboard, **Parent controls** (linked children, report contents), Language & formats, Notifications, Data |

Teachers and parents do not study in the app, so study goals, quiz defaults, AI tutoring, focus timer,
pop quizzes, leaderboard privacy and gamification are hidden for them. Their "Language & formats"
keeps the grading system, date/time formats, week start and language; their Notifications keep the
master switch, Do Not Disturb, sound, quiet hours and desktop pop-ups but not the homework/test
reminder categories, which belong to student tasks.

---

## Account & profile

- Display name (fictional username) and illustrated emoji avatar.
- Student grade level. Changing grade updates the stage, navigation language, density, default
  widgets and learning difficulty. Academic data is preserved.
- Teacher/classroom and parent/child context is available from their own pages.
- **Sign-in & PIN:** shows the signed-in username and lets the user change their PIN.
- **Delete account:** removes the signed-in account, its PIN, linked Google id and email, and all of that
  profile’s study data from this browser. It asks the user to type the username and enter the PIN,
  is refused for the last account on the device, and cannot be undone (export a backup first).
  Reset demonstration data brings deleted demo accounts back.
- The avatar menu switches accounts (asks for the other account's PIN) and signs out.

## Appearance & themes

### Presets

Ocean · Playful · Minimal · Professional · Futuristic · Cyberpunk · Forest · Pastel ·
AMOLED Black · Classic · Space · Custom.

Selecting a preset fills both the independent **light** and **dark** token sets. A preset may
also change the design pack, which adjusts typography, radius, shadow and spacing.

### Design pack

`Auto` follows role/grade; you can override to Playful, Minimal, Professional or Focus. This
means an older student can choose the playful look and a younger student can use a minimal
interface. Overrides persist.

### Mode

- **Light**
- **Dark**
- **System** — follows the device `prefers-color-scheme`; updates live if the OS changes.
- Top-bar sun/moon toggles between explicit light/dark.
- An inline boot script applies the saved mode before React paints, preventing a white flash.
- Light and dark palettes are designed separately, not colour-inverted.

### Tokens you can edit independently

Primary, primary-button text, secondary, accent, page background, card surface, raised surface,
body text, muted text, borders, sidebar, sidebar text and gradient. Selecting **Light palette**
or **Dark palette** switches the live page to that appearance so every change is visible
immediately. A live preview card, an “Auto-fix readability” action for button text, and a
built-in contrast checker warn when text contrast is below WCAG AA targets. Hex fields only
apply valid 3/6-digit colours, so partial typing cannot break the page.

Also:

- Background pattern (theme default, dots, grid, orbit, waves or none) with live preview tiles.
- Safe local background image upload (stored as a data URL, max 1.4 MB) with remove. A set image
  sits above the pattern; remove it to see the pattern again.
- Gradient presets or a custom CSS gradient. Choosing a gradient automatically enables gradients.
  The gradient is used by the logo, hero areas and featured cards — not as a full-page background.
  The “Enable gradients” switch turns it off in favour of a solid primary colour.
- Display/body font (Fraunces, DM Sans, Outfit, Georgia, system) — Google fonts load with
  system fallbacks.
- Font size, corner radius, icon style, shadow style, card transparency, backdrop blur.
- Animation intensity (including off), reduced motion, high contrast, layout spacing (also scales the page slide-in, button tap bounce and hover lift)
  (compact/comfortable/airy), gradient wash on/off.

### Custom themes

- Save current light/dark pair with a name.
- Apply, rename, duplicate, delete.
- Export all custom themes and current tokens as JSON.
- Import a theme file with validation.
- Reset appearance while keeping saved custom themes.

## Dashboard

- Drag-and-drop widgets, resize (third/half/full), hide/show and restore.
- Up/down ordering controls and per-widget size controls.
- Navigation order per role, using up/down controls shared by sidebar and top navigation.
- Sidebar or top navigation.
- Default homepage for the profile.
- Compact dashboard density.
- Celebration bursts.
- Reset layout.

The same layout is used by the dashboard’s **Customise** button and Settings.

## Study preferences

- Daily study goal and per-day available minutes.
- Preferred study days and subjects (preferred subjects get a small priority boost, never enough
  to hide urgent deadlines).
- Learning styles: practice, visual, reading, audio, play, group (used to frame plan blocks).
- Manual “topics I find tricky” — always subordinate to real quiz evidence.
- Pacing: gentle, balanced, challenging (affects revision block size/stretch).
- Default quiz difficulty, question count, time limit and timer.
- Focus and break duration.
- Grading system (percentage or letter) and custom A/B/C/D boundaries.
- Date format, time format, first day of week, English interface.
- Grade level shortcut.

## AI preferences

- Explanation level: simpler, grade, advanced (affects the offline concept library).
- Detail: short, medium or detailed.
- Tone: friendly, professional or encouraging (applied to offline assistant replies).
- Recommendation frequency (dashboard shows 2/3/4 suggestions).
- Automatic study planning on/off.
- Adaptive learning on/off (when off, weak-topic evidence is not injected into plans).
- Weak-first prioritisation.
- Preferred question types used by the quiz studio and assistant.

The honesty notice explains exactly what the offline and live engines can do.

## Notifications

See [NOTIFICATIONS.md](NOTIFICATIONS.md). Master switch, DND, sound volume, sound effects, quiet hours,
desktop permission, category toggles and multiple default offsets for each category.

## Pop quizzes

Summary controls plus a link to the dedicated **Pop Quiz Settings** page:

- enabled, random vs fixed interval, frequency/min-max,
- minimum gap, maximum per day, allowed hours,
- questions, difficulty, time, allowed subjects and question types,
- weak-topic priority, sound, animation,
- preview now and reschedule next prompt,
- today’s shown/skipped counters.

## Community & privacy

- Community participation, leaderboard participation, profile visibility, anonymous name,
  hide quiz statistics, XP, streak and achievements.
- Public views never expose private grades, individual answers, notes or detailed history.
- Community and competition are optional.

## Focus mode

- Defaults for focus/break length, atmosphere, timer accent, ambient sound and volume.
- Ambient sounds are synthesised locally using Web Audio API; no external audio files are
  downloaded.

## Gamification

- Enable/disable XP and badges, celebration animations and challenges.
- Turning gamification off hides optional game elements while preserving academic data.
- **Rewards and focus:** separate switches for the Reward Shop, Leaderboard and XP & levels. They start **off for grade 8 and above** (on for younger students) and the student can switch them on. A switched-off feature leaves the sidebar, its page redirects home and its counters (coins, level card, +XP) are hidden; coins, XP and results are kept.
- **Parent focus controls** (parent → Children → Focus controls): a linked parent can block any of the three for a child. A block wins over the child's switch, which then shows "Turned off by your parent".

## Data management

- Export **all data** as JSON.
- Export/import settings for the active profile.
- Export/import custom themes.
- Reset any individual preference category.
- Restore all default settings.
- Clear this profile’s study history (attempts, sessions, mastery evidence and XP; keeps tasks,
  notes, cards and grades).
- Reset all demonstration data to the original fictional seed.
- Restart onboarding.

### Import safety

Imports are parsed and validated; invalid files produce a visible error instead of partially
destroying data. Still, export a backup before importing.

---

## Design token architecture

Each token set contains:

```ts
{
  primary, primaryContrast, secondary, accent,
  bg, surface, raised, text, muted, faint, border,
  sidebar, sidebarText, gradient, pattern
}
```

`src/App.tsx` applies the current mode’s tokens as CSS variables:

```css
:root {
  --bg, --surface, --surface-raised, --text, --text-muted,
  --border, --primary, --primary-contrast, --secondary, --accent,
  --sidebar, --gradient, --card-bg, --font-display, --font-body,
  --radius, --font-scale, --motion, --space-gutter, --blur, --shadow-card
}
```

Tailwind colours such as `bg-surface`, `text-ink` and `border-line` map to these variables.
Reusable CSS classes (`.card`, `.btn`, `.input`, `.badge`, `.nav-item`, `.progress-track`) use
the same tokens, so a single change reaches every page, chart, modal, quiz and role.

### Accessibility

- Contrast warnings on custom colours.
- High-contrast mode with stronger borders and text variables.
- Reduced motion and animation-off support.
- Sun/moon and mode controls are keyboard reachable.
- `Ctrl/Cmd + K` opens navigation search.
- All custom settings persist after refresh.

---

## Reset behaviour

| Action | Effect |
|---|---|
| Reset appearance | Default colours/type/effects for this profile; saved custom themes kept |
| Reset dashboard | Default widget order/sizes/visibility |
| Reset study | Study goals, hours, learning prefs, quiz/grading defaults |
| Reset AI | Explanation, planning, adaptive and question-type prefs |
| Reset notifications | Categories, quiet hours, sound/desktop prefs (browser permission is browser-controlled) |
| Reset pop quiz | Grade-appropriate defaults |
| Reset privacy | Community/leaderboard/visibility defaults |
| Reset gamification | Game features on by default |
| Restore default settings | All preference categories, no academic data deleted |
| Clear study history | Attempts, sessions, mastery, seen questions and XP; notes/tasks/cards/grades kept |
| Reset demonstration data | Whole app returns to the fictional seed |

All resets are limited to the active profile unless the action explicitly says demonstration
data.
