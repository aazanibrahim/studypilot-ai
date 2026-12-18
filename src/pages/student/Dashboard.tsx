import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  Flame,
  GraduationCap,
  Lightbulb,
  MessageSquareText,
  Play,
  Plus,
  Sparkles,
  Star,
  Target,
  Trophy,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import type { MasteryEntry, Task } from '../../types'
import type { PlanFactor } from '../../lib/priority'
import { computePriorities, explainBudget, studyStreak, weeklyStudyMinutes } from '../../lib/priority'
import { dueRevisionTopics, subjectMastery, weakTopics as getWeakTopics } from '../../lib/mastery'
import { overallAverage } from '../../lib/grades'
import { computeLeaderboard } from '../../lib/leaderboard'
import { averageAccuracy } from '../../lib/ai'
import { dailyGoalProgress } from '../../lib/economy'
import { showStartHere, startHereSteps } from '../../lib/startHere'
import { achievementById, levelForXp } from '../../lib/achievements'
import { addDays, cx, formatDate, gradeToStage, greeting, minutesLabel, relativeDay, STAGE_META } from '../../lib/utils'
import { Avatar, Button, Card, EmptyState, Modal, Progress, Ring, SectionHeader, Stat, SubjectIcon } from '../../components/ui'
import { WidgetGrid } from '../../components/WidgetGrid'
import { TourVideoButton } from '../../components/TourVideo'
import { ExamCountdown, MasteryBar, MiniCalendar, SectionLink, StreakStars, TaskRow } from '../../components/study'

export function StudentDashboard() {
  const { activeProfile, activeStudent, activeMastery, state, updatePrefs, toggleTask, resetCategory, features } = useApp()
  const navigate = useNavigate()
  const prefs = activeProfile.preferences
  const stage = gradeToStage(activeProfile.gradeLevel)
  const study = prefs.study
  const format = study.dateFormat
  const now = new Date()
  const priorities = useMemo(() => computePriorities(activeProfile, activeStudent, activeMastery), [activeProfile, activeStudent, activeMastery])
  const weak = getWeakTopics(activeMastery, 6)
  const strong = Object.values(activeMastery).filter((m) => m.mastery !== null).sort((a, b) => (b.mastery ?? 0) - (a.mastery ?? 0)).slice(0, 3)
  const revisionDue = dueRevisionTopics(activeMastery, now, 4)
  const openTasks = activeStudent.tasks.filter((t) => !t.completed).sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())
  const exams = openTasks.filter((t) => t.type === 'test' || t.type === 'exam').sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())
  const nextExam = exams[0]
  const nextExamSubject = activeStudent.subjects.find((s) => s.id === nextExam?.subjectId)
  const avgGrade = overallAverage(activeStudent.grades)
  const accuracy = averageAccuracy(activeStudent)
  const weekMinutes = weeklyStudyMinutes(activeStudent.sessions, now)
  const streak = studyStreak(activeStudent.sessions, now)
  const level = levelForXp(activeStudent.xp)
  const todayMinutes = activeStudent.sessions.filter((s) => new Date(s.date).toDateString() === now.toDateString()).reduce((sum, s) => sum + s.minutes, 0)
  const goal = dailyGoalProgress(activeStudent, study, now)
  const leaderboard = useMemo(() => computeLeaderboard(state, activeProfile, 'overall'), [state, activeProfile])
  const topThree = leaderboard.entries.slice(0, 3)
  const nextTask = priorities.nextTask
  const unread = activeStudent.notifications.filter((n) => !n.read && !n.dismissed).length
  const welcome = greeting(now)
  const stageMeta = STAGE_META[stage]
  const displayDays = stage === 'junior' ? 3 : 5
  const [whyOpen, setWhyOpen] = useState(false)
  const [expandedWhy, setExpandedWhy] = useState<string | null>(null)
  const recommendations = weak.slice(0, prefs.ai.recommendationFrequency === 'high' ? 4 : prefs.ai.recommendationFrequency === 'low' ? 2 : 3)

  const widgetLabels: Record<string, string> = {
    hero: 'Personal greeting',
    stars: 'Stars & rewards',
    stats: 'Key statistics',
    today: 'Today’s plan',
    ai: 'AI recommendations',
    work: 'Upcoming work',
    mastery: 'Topic mastery',
    weak: 'Focus topics',
    subjects: 'Subjects',
    calendar: 'Calendar',
    leaderboard: 'Leaderboard position',
    achievements: 'Achievements',
    quick: 'Quick actions',
  }

  const subjectFor = (id: string) => activeStudent.subjects.find((s) => s.id === id)

  const quizLink = (subjectId?: string, topicKey?: string, count = 6) => {
    const subject = subjectId ? subjectFor(subjectId) : activeStudent.subjects[0]
    const topics = topicKey ? [topicKey] : subject?.chapters.flatMap((c) => c.topics.map((t) => t.key)).slice(0, 2) ?? []
    return `/quiz?subjectId=${subject?.id ?? ''}&topics=${topics.join(',')}&count=${Math.max(5, count)}&difficulty=${study.quizDifficulty}&ranked=${study.quizDifficulty === 'standard' ? '1' : '0'}&mode=practice`
  }

  const renderWidget = (id: string) => {
    switch (id) {
      case 'hero':
        return <HeroWidget />
      case 'stars':
        return features.xp.on ? <StarsWidget /> : null
      case 'stats':
        return (
          <Card className="card-pad">
            <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
              <Stat label="Weighted grade" value={avgGrade !== null ? `${Math.round(avgGrade)}%` : '—'} sub={avgGrade !== null ? 'Across recorded assessments' : 'Add grades in Progress'} icon={<GraduationCap size={17} />} />
              <Stat label="Quiz accuracy" value={accuracy !== null ? `${accuracy}%` : '—'} sub={activeStudent.attempts.length ? `${activeStudent.attempts.length} attempts` : 'No quizzes yet'} icon={<Target size={17} />} tone="warm" />
              <Stat label="Study this week" value={minutesLabel(weekMinutes)} sub={`${todayMinutes} min today`} icon={<Clock3 size={17} />} />
              <Stat label="Current streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} sub={streak ? 'Keep the habit warm' : 'Start with 10 minutes'} icon={<Flame size={17} />} tone="accent" />
            </div>
          </Card>
        )
      case 'today':
        return <TodayWidget />
      case 'ai':
        return <AIWidget />
      case 'work':
        return <WorkWidget />
      case 'mastery':
        return <MasteryWidget />
      case 'weak':
        return <WeakWidget />
      case 'subjects':
        return <SubjectsWidget />
      case 'calendar':
        return <CalendarWidget />
      case 'leaderboard':
        return features.leaderboard.on ? <LeaderboardWidget /> : null
      case 'achievements':
        return <AchievementsWidget />
      case 'quick':
        return <QuickWidget />
      default:
        return null
    }
  }

  return (
    <div className="animate-fade-up space-y-5">
      {stage === 'junior' ? (
        <div className="flex flex-wrap items-center gap-2 text-[0.68rem] faint">
          <span className="badge badge-warm"><Star size={11} /> {stageMeta.label}</span>
          <span>Big buttons, tiny steps, lots of encouragement.</span>
        </div>
      ) : null}

      {showStartHere(activeStudent, prefs.dashboard.startHereDismissed, activeProfile.mode === 'onboarded') ? startHereCard() : null}

      <WidgetGrid
        widgets={prefs.dashboard.widgets}
        labels={widgetLabels}
        onLayoutChange={(widgets) => updatePrefs('dashboard', { widgets })}
        onReset={() => resetCategory('dashboard')}
        renderWidget={renderWidget}
      />

      <Modal open={whyOpen} onClose={() => setWhyOpen(false)} size="lg" title="Why this plan?" description="Every block comes from your own deadlines, quiz answers and settings. Nothing is random.">
        <div className="space-y-4 text-xs">
          <section>
            <p className="field-label">1. How much time today</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 muted">{explainBudget(activeProfile, now).map((line) => <li key={line}>{line}</li>)}</ul>
          </section>
          <section>
            <p className="field-label">2. What fills that time</p>
            <p className="mt-1 muted leading-relaxed">Work with a deadline is scored first (deadline + task type + your priority). Scores under 35 wait for another day. Then weak topics from your quiz answers get short revision blocks, lowest mastery first. Mastery needs at least 3 answers, so StudyPilot never guesses.</p>
            {priorities.plan.length ? (
              <div className="mt-2 space-y-2">
                {priorities.plan.map((item) => (
                  <div key={item.id} className="rounded-lg border p-2.5" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold truncate"><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: item.color }} />{item.title}</p>
                      <span className="badge flex-shrink-0">{minutesLabel(item.minutes)}</span>
                    </div>
                    <FactorList factors={item.factors} />
                  </div>
                ))}
              </div>
            ) : <p className="mt-1 faint">No blocks yet. Add a task or take a quiz to give the plan something to work with.</p>}
          </section>
          <section className="rounded-lg border p-2.5" style={{ borderColor: 'var(--border)', background: 'var(--primary-faint)' }}>
            <p className="font-semibold">Limits</p>
            <p className="mt-1 muted leading-relaxed">This is a rule-based estimate. It only sees what is in StudyPilot: not work from other apps, how you feel today, or what your teacher said in class. If a block looks wrong, change the task’s priority or date, or flag a topic in Settings, and the plan updates straight away.</p>
          </section>
        </div>
      </Modal>

      <p className="text-center text-[0.62rem] faint pb-2">
        StudyPilot is a demonstration student space. Recommendations use your stored learning evidence, not random content. AI can make mistakes — verify before relying on it.
      </p>
    </div>
  )

  function HeroWidget() {
    const junior = stage === 'junior'
    const goalLine = goal.percent >= 100 ? 'your daily goal is already complete' : `${goal.remaining} ${goal.unit} left on your daily goal`
    return (
      <Card className="overflow-hidden border-0" style={{ boxShadow: 'var(--shadow-lift)' }}>
        <div className="relative grid gap-5 p-5 md:grid-cols-[1.5fr_1fr] md:p-6" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--primary) 9%, var(--surface)) 0%, var(--surface) 55%, color-mix(in srgb, var(--secondary) 10%, var(--surface)) 100%)' }}>
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.12em] faint">
              <span className="badge badge-primary">Grade {activeProfile.gradeLevel ?? '—'}</span>
              <span>{stageMeta.emoji} {stageMeta.label}</span>
            </div>
            <h1 className={cx('display-title mt-3', junior ? 'text-[2.2rem] md:text-[2.7rem]' : 'text-[1.9rem] md:text-[2.4rem]')}>
              {junior ? `Hi ${activeProfile.displayName.split(' ')[0]}!` : `${welcome}, ${activeProfile.displayName.split(' ')[0]}.`}
            </h1>
            <p className="mt-2 max-w-lg text-[0.86rem] muted leading-relaxed">
              {junior
                ? `You have ${openTasks.length} little ${openTasks.length === 1 ? 'job' : 'jobs'} and ${goalLine}. ${nextTask ? `Let’s start with “${nextTask.title}”.` : 'Choose a fun quiz to collect stars!'}`
                : nextExam
                  ? `${nextExam.type === 'exam' ? 'Exam' : 'Test'} in ${Math.max(0, Math.ceil((new Date(nextExam.due).getTime() - now.getTime()) / 86400000))} days: ${nextExam.title}. Your plan already prioritises ${priorities.plan[0]?.subjectName ?? 'the weakest evidence'}.`
                  : nextTask
                    ? `Your highest-value next block is “${nextTask.title}”. ${minutesLabel(priorities.allocated)} planned in a ${minutesLabel(priorities.budget)} window.`
                    : 'Your day is clear. Use a short baseline quiz so tomorrow’s plan has real evidence to work with.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => navigate(nextTask ? '/focus' : '/learn')} size={junior ? 'lg' : 'md'} className="shadow-glow">
                {junior ? <><Star size={16} /> {nextTask ? 'Start a star session' : 'Pick a fun quiz'}</> : <><Play size={15} /> {nextTask ? 'Start focus block' : 'Take a baseline quiz'}</>}
              </Button>
              <Button variant="ghost" onClick={() => navigate('/assistant')} size={junior ? 'lg' : 'md'}>
                <MessageSquareText size={15} /> Ask {junior ? 'Pilot' : 'your assistant'}
              </Button>
            </div>
            {unread > 0 ? (
              <button onClick={() => navigate('/notifications')} className="mt-4 inline-flex items-center gap-1.5 text-[0.7rem] font-semibold" style={{ color: 'var(--accent)' }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--accent)' }} /> {unread} new {unread === 1 ? 'update' : 'updates'} waiting
              </button>
            ) : null}
          </div>
          <div className="flex items-center justify-between gap-4 md:flex-col md:items-end md:justify-center">
            <div className="order-2 md:order-1 flex items-center gap-3 rounded-[calc(var(--radius)*0.7)] border p-3 md:w-full" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 78%, transparent)' }}>
              <Ring value={goal.percent} size={58} stroke={6} label={`Daily ${goal.label} goal ${goal.percent}%`}>
                <span className="text-[0.7rem] font-bold numeric">{goal.percent}%</span>
              </Ring>
              <div className="min-w-0">
                <p className="text-[0.66rem] font-bold uppercase tracking-wider faint">Daily goal</p>
                <p className="text-sm font-semibold numeric">{goal.value.toLocaleString()} / {goal.target.toLocaleString()} {goal.unit}</p>
                <p className="text-[0.65rem] faint">{goal.percent >= 100 ? 'Goal complete — brilliant.' : `${goal.remaining.toLocaleString()} ${goal.unit} to go`}</p>
              </div>
            </div>
            <div className="order-1 md:order-2 flex items-center gap-2.5">
              <Avatar avatar={activeProfile.avatar} size={junior ? 66 : 56} ring />
              <div>
                {features.xp.on ? <div className="flex items-center gap-1.5 text-[0.68rem] faint"><Zap size={11} style={{ color: 'var(--secondary)' }} /> Level {level.level}</div> : null}
                <div className="mt-1 flex items-center gap-1.5"><StreakStars streak={Math.min(streak, 7)} size={junior ? 15 : 12} /><span className="text-[0.68rem] font-semibold">{streak}d</span></div>
              </div>
            </div>
          </div>
          {junior ? (
            <div className="pointer-events-none absolute right-3 top-3 opacity-25">
              <Sparkles size={42} style={{ color: 'var(--secondary)' }} className="animate-float" />
            </div>
          ) : null}
        </div>
      </Card>
    )
  }

  function StarsWidget() {
    const starCount = Math.round(activeStudent.xp / 40)
    return (
      <Card className="card-pad overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">Star jar</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="display-title text-4xl">{starCount}</span>
              <span className="text-sm faint">stars earned</span>
            </div>
            <p className="mt-1 text-xs muted">Collect stars for quizzes, focus time and finishing little jobs.</p>
          </div>
          <div className="flex items-end gap-1" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={i % 2 ? 36 : 26} fill={i < Math.min(5, level.level) ? 'var(--secondary)' : 'transparent'} style={{ color: 'var(--secondary)', opacity: i < Math.min(5, level.level) ? 1 : 0.3 }} />)}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl p-2.5 text-center" style={{ background: 'var(--primary-faint)' }}><p className="text-lg font-bold numeric">{streak}</p><p className="text-[0.62rem] faint">day streak</p></div>
          <div className="rounded-xl p-2.5 text-center" style={{ background: 'var(--primary-faint)' }}><p className="text-lg font-bold numeric">{activeStudent.achievements.length}</p><p className="text-[0.62rem] faint">badges</p></div>
          <div className="rounded-xl p-2.5 text-center" style={{ background: 'var(--primary-faint)' }}><p className="text-lg font-bold numeric">{goal.percent}%</p><p className="text-[0.62rem] faint">today’s goal</p></div>
        </div>
      </Card>
    )
  }

  function startHereCard() {
    const steps = startHereSteps(activeStudent)
    const doneCount = steps.filter((step) => step.done).length
    const links: Record<string, string> = { subjects: '/subjects', work: '/work?new=homework', quiz: activeStudent.subjects.length ? quizLink() : '/learn' }
    const nextId = steps.find((step) => !step.done)?.id
    const allDone = doneCount === steps.length
    return (
      <Card className="card-pad start-here" role="region" aria-label="Start here">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="icon-badge flex-shrink-0" style={{ width: 44, height: 44, background: 'var(--primary)', color: 'var(--primary-contrast)' }}>
              {allDone ? <CheckCircle2 size={22} /> : <Sparkles size={22} className="animate-float" />}
            </span>
            <div>
              <p className="eyebrow" style={{ color: 'var(--primary)' }}>{allDone ? 'Start here · all done' : `Start here · step ${doneCount + 1} of ${steps.length}`}</p>
              <h2 className="mt-1 text-xl font-bold leading-tight md:text-2xl">{allDone ? 'You’re all set' : stage === 'junior' ? 'Three small steps to get going' : 'Set up your study space in three steps'}</h2>
              <p className="mt-1 text-xs muted">{allDone ? 'Today’s study plan below now comes from your own work and answers. Tap “Why this?” on any block to see the reasons.' : 'Not sure where to start? After these, StudyPilot plans your day from your own work and answers, and shows why.'}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <TourVideoButton />
            <Button size="sm" variant={allDone ? 'primary' : 'ghost'} onClick={() => updatePrefs('dashboard', { startHereDismissed: true })}>{allDone ? 'Done, hide this' : 'Hide'}</Button>
          </div>
        </div>
        <Progress value={(doneCount / steps.length) * 100} className="mt-4" />
        <ol className="mt-4 grid gap-2.5 sm:grid-cols-3">
          {steps.map((step, i) => {
            const isNext = step.id === nextId
            return (
              <li key={step.id}>
                <Link to={links[step.id]} className={cx('flex h-full items-start gap-2.5 rounded-xl border p-3.5 transition-transform hover:-translate-y-0.5', step.done && 'opacity-60', isNext && 'start-here-next')} style={{ borderColor: isNext ? 'var(--primary)' : 'var(--border)', borderWidth: isNext ? 2 : 1, background: isNext ? 'var(--primary-faint)' : undefined }}>
                  <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold" style={{ background: step.done || isNext ? 'var(--primary)' : 'var(--border)', color: step.done || isNext ? 'var(--primary-contrast)' : 'var(--text)' }}>
                    {step.done ? <CheckCircle2 size={15} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cx('block text-sm font-semibold', step.done && 'line-through')}>{step.title}</span>
                    <span className="mt-0.5 block text-[0.68rem] faint leading-snug">{step.done ? 'Done' : step.detail}</span>
                    {isNext ? <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--primary)' }}>Start now <ArrowRight size={12} /></span> : null}
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      </Card>
    )
  }

  function TodayWidget() {
    return (
      <Card className="card-pad h-full">
        <SectionHeader icon={<CalendarDays size={16} />} title="Today’s study plan" description={`${planSummary(priorities.plan)} in a ${minutesLabel(priorities.budget)} window`} action={<SectionLink to="/focus">Focus</SectionLink>} />
        {!prefs.ai.autoPlan ? (
          <div className="mt-4">
            <EmptyState icon={<CalendarDays size={22} />} title="Automatic planning is off" description="Turn it on in Settings → AI preferences, or open Focus Mode and choose your own task." action={<Button size="sm" variant="secondary" onClick={() => updatePrefs('ai', { autoPlan: true })}>Turn on auto-plan</Button>} />
          </div>
        ) : priorities.plan.length ? (
          <div className="mt-3">
            {priorities.plan.slice(0, stage === 'junior' ? 2 : 4).map((item) => (
              <div key={item.id} className="flex items-start gap-2.5 border-b py-2.5 last:border-0" style={{ borderColor: 'var(--border)' }}>
                <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: item.color }} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold leading-snug truncate">{item.title}</p>
                    <span className="badge flex-shrink-0" style={{ fontSize: '0.6rem' }}>{minutesLabel(item.minutes)}</span>
                  </div>
                  <p className={cx('mt-0.5 text-[0.66rem] faint leading-snug', stage === 'junior' && 'line-clamp-1')}>{stage === 'junior' ? `${item.subjectName} · a small step that counts` : item.reason}</p>
                  <button type="button" onClick={() => setExpandedWhy(expandedWhy === item.id ? null : item.id)} aria-expanded={expandedWhy === item.id} className="mt-1 text-[0.64rem] font-semibold" style={{ color: 'var(--primary)' }}>
                    {expandedWhy === item.id ? 'Hide why' : 'Why this?'}
                  </button>
                  {expandedWhy === item.id ? <FactorList factors={item.factors} /> : null}
                </div>
              </div>
            ))}
            <div className="mt-3 flex items-center justify-between text-[0.68rem] faint">
              <span>{priorities.allocated} of {priorities.budget} minutes planned</span>
              <button type="button" onClick={() => setWhyOpen(true)} className="font-semibold" style={{ color: 'var(--primary)' }}>How was this chosen? <ChevronRight size={11} className="inline" /></button>
            </div>
          </div>
        ) : (
          <EmptyRow text="No plan blocks yet. Add a task or take a baseline quiz so the priority engine has evidence." />
        )}
      </Card>
    )
  }

  function AIWidget() {
    const top = recommendations[0] ?? weak[0] ?? revisionDue[0]
    const subject = top ? subjectFor(top.subjectId) : undefined
    return (
      <Card className="card-pad h-full overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="icon-badge" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><Sparkles size={16} /></span>
            <div>
              <p className="text-sm font-semibold">Next best move</p>
              <p className="text-[0.64rem] faint">Offline evidence engine · explainable</p>
            </div>
          </div>
          <Link to="/assistant" className="icon-btn" aria-label="Open assistant"><ArrowRight size={15} /></Link>
        </div>
        {top ? (
          <>
            <div className="mt-4 rounded-[calc(var(--radius)*0.55)] border p-3" style={{ background: 'var(--primary-faint)', borderColor: 'color-mix(in srgb, var(--primary) 16%, var(--border))' }}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{top.topicName}</p>
                {top.mastery !== null ? <span className="badge badge-accent">{top.mastery}%</span> : <span className="badge">Not assessed</span>}
              </div>
              <p className="mt-1 text-[0.72rem] muted leading-relaxed">
                {top.mastery === null
                  ? `A short baseline check turns “unknown” into evidence. It will not count as a weakness yet.`
                  : `${subject?.name} master evidence from ${top.evidenceCount} answers${top.trend < 0 ? ', trending down recently' : top.trend > 0 ? ', improving recently' : ''}. ${top.mastery < 60 ? 'A focused retrieval block is the highest-value use of your next 15 minutes.' : 'A quick revisit will keep it secure.'}`}
              </p>
            </div>
            {recommendations.length > 1 ? (
              <div className="mt-3 space-y-1.5">
                {recommendations.slice(1).map((r) => (
                  <button key={r.topicKey} onClick={() => navigate(quizLink(r.subjectId, r.topicKey))} className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[0.7rem] transition-colors hover:bg-[color:var(--primary-faint)]">
                    <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full" style={{ background: 'var(--accent)' }} /> {r.topicName}</span>
                    <span className="faint">{r.mastery !== null ? `${r.mastery}%` : 'new'}</span>
                  </button>
                ))}
              </div>
            ) : null}
            <div className="mt-3 flex gap-2">
              <Button size="sm" className="flex-1" onClick={() => navigate(top.mastery === null ? `/quiz?subjectId=${top.subjectId}&topics=${top.topicKey}&count=5&difficulty=standard&mode=practice&ranked=1` : quizLink(top.subjectId, top.topicKey))}>
                {top.mastery === null ? 'Baseline check' : 'Practise this'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setWhyOpen(true)}>See why</Button>
            </div>
          </>
        ) : (
          <EmptyState icon={<Sparkles size={20} />} title="Gathering evidence" description="Take a short quiz and StudyPilot will identify your real weak topics — no random guesses." action={<Button size="sm" onClick={() => navigate('/learn')}>Take a quiz</Button>} />
        )}
      </Card>
    )
  }

  function WorkWidget() {
    return (
      <Card className="card-pad h-full">
        <SectionHeader title="Upcoming work" description={openTasks.length ? `${openTasks.length} open · ${exams.length} ${exams.length === 1 ? 'exam or test' : 'exams & tests'}` : 'Nothing overdue'} action={<SectionLink to="/work">My Work</SectionLink>} />
        {openTasks.length ? (
          <div className="mt-2">
            {openTasks.slice(0, displayDays).map((task) => {
              const subject = subjectFor(task.subjectId)
              return <TaskRow key={task.id} task={task} subject={subject} onToggle={toggleTask} compact format={format} timeFormat={activeProfile.preferences.study.timeFormat} />
            })}
          </div>
        ) : (
          <EmptyState icon={<CheckCircle2 size={22} />} title="All clear" description="No open tasks. Add homework or schedule a revision block." action={<Button size="sm" variant="secondary" onClick={() => navigate('/work?new=homework')}><Plus size={13} /> Add task</Button>} />
        )}
        {nextExam ? <ExamCountdown task={nextExam} subject={nextExamSubject} format={format} timeFormat={activeProfile.preferences.study.timeFormat} /> : null}
      </Card>
    )
  }

  function MasteryWidget() {
    const entries = Object.values(activeMastery)
    const assessed = entries.filter((e) => e.mastery !== null).sort((a, b) => (b.mastery ?? 0) - (a.mastery ?? 0))
    const unassessed = entries.length - assessed.length
    return (
      <Card className="card-pad h-full">
        <SectionHeader title="Topic mastery" description={`${assessed.length} assessed · ${unassessed} not yet assessed`} action={<SectionLink to="/progress">Analytics</SectionLink>} />
        {assessed.length ? (
          <div className="mt-4 space-y-3">
            {assessed.slice(0, 5).map((m) => {
              const subject = subjectFor(m.subjectId)
              return <MasteryBar key={m.topicKey} name={m.topicName} mastery={m.mastery} evidence={m.evidenceCount} color={subject?.color} trend={m.trend} onClick={() => navigate(quizLink(m.subjectId, m.topicKey))} />
            })}
            {strong.length ? (
              <div className="pt-1">
                <p className="text-[0.62rem] font-bold uppercase tracking-wider faint mb-1.5">Keep warm</p>
                <div className="flex flex-wrap gap-1.5">
                  {strong.map((s) => <span key={s.topicKey} className="chip" style={{ color: 'var(--primary)' }}><TrendingUp size={10} /> {s.topicName}</span>)}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <EmptyState icon={<Target size={20} />} title="Not assessed yet" description="That is honest, not empty. Answer at least three questions on a topic to unlock a mastery estimate." action={<Button size="sm" onClick={() => navigate('/learn')}>Take a baseline quiz</Button>} />
        )}
      </Card>
    )
  }

  function WeakWidget() {
    const list = weak.slice(0, stage === 'junior' ? 2 : 4)
    return (
      <Card className="card-pad h-full">
        <SectionHeader title={stage === 'junior' ? 'A little extra practice' : 'Focus topics'} description={prefs.ai.weakFirst ? 'Ordered by evidence, recency and difficulty' : 'All evidence-backed topics'} icon={<Lightbulb size={16} />} />
        {list.length ? (
          <div className="mt-3 space-y-2">
            {list.map((topic, i) => {
              const subject = subjectFor(topic.subjectId)
              const isRevision = revisionDue.some((r) => r.topicKey === topic.topicKey)
              return (
                <button key={topic.topicKey} onClick={() => navigate(quizLink(topic.subjectId, topic.topicKey, 5))} className="flex w-full items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors hover:bg-[color:var(--primary-faint)]" style={{ borderColor: 'var(--border)' }}>
                  <span className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-full text-[0.65rem] font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate">{topic.topicName}</p>
                    <p className="text-[0.63rem] faint truncate">{subject?.name} · {topic.mastery !== null ? `${topic.mastery}% mastery` : 'not assessed'} {isRevision ? '· revision due' : ''}</p>
                  </div>
                  <ChevronRight size={13} className="faint flex-shrink-0" />
                </button>
              )
            })}
            <p className="text-[0.63rem] faint leading-snug">Why these? Low evidence-backed mastery and spaced-revision timing. These labels are temporary — they update after every quiz.</p>
          </div>
        ) : (
          <EmptyState icon={<CheckCircle2 size={20} />} title="No weak topics found" description="There may be too little evidence yet. A short quiz will tell us where practice helps most." action={<Button size="sm" variant="secondary" onClick={() => navigate('/learn')}>Start a quiz</Button>} />
        )}
      </Card>
    )
  }

  function SubjectsWidget() {
    return (
      <Card className="card-pad">
        <SectionHeader title="My subjects" description={`${activeStudent.subjects.length} subjects in this study space`} action={<SectionLink to="/subjects">Manage</SectionLink>} />
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {activeStudent.subjects.map((subject) => {
            const mastery = subjectMastery(subject, activeMastery)
            const open = openTasks.filter((t) => t.subjectId === subject.id).length
            return (
              <Link key={subject.id} to={`/subjects/${subject.id}`} className="group flex items-center gap-3 rounded-[calc(var(--radius)*0.6)] border p-3 transition-all hover:-translate-y-0.5" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-[10px]" style={{ background: `color-mix(in srgb, ${subject.color} 15%, var(--surface))`, color: subject.color }}>
                  <SubjectIcon icon={subject.icon} size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold truncate">{subject.name}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <Progress value={mastery.value ?? 0} color={subject.color} className="!h-1 flex-1" />
                    <span className="text-[0.6rem] faint numeric">{mastery.value !== null ? `${mastery.value}%` : '—'}</span>
                  </div>
                  <p className="mt-0.5 text-[0.6rem] faint">{open ? `${open} open task${open > 1 ? 's' : ''}` : 'No open work'}</p>
                </div>
                <ChevronRight size={13} className="faint group-hover:text-[color:var(--primary)]" />
              </Link>
            )
          })}
        </div>      </Card>
    )
  }

  function CalendarWidget() {
    return (
      <Card className="card-pad h-full">
        <SectionHeader title="Calendar" description="Deadlines and logged study" action={<SectionLink to="/work">View work</SectionLink>} />
        <div className="mt-4">
          <MiniCalendar tasks={activeStudent.tasks} sessions={activeStudent.sessions} weekStart={study.weekStart} compact />
        </div>
        {nextExam ? <div className="mt-3"><ExamCountdown task={nextExam} subject={nextExamSubject} format={format} timeFormat={activeProfile.preferences.study.timeFormat} /></div> : null}
      </Card>
    )
  }

  function LeaderboardWidget() {
    const inTop = leaderboard.currentRank !== null && leaderboard.currentRank <= 3
    return (
      <Card className="card-pad h-full">
        <SectionHeader title="Monthly leaderboard" description={`${leaderboard.entries.length} participating students · ${leaderboard.threshold}% threshold`} action={<SectionLink to="/leaderboard">Rankings</SectionLink>} icon={<Trophy size={16} />} />
        {activeProfile.preferences.privacy.leaderboardOptIn ? (
          <>
            <div className="mt-3 rounded-[calc(var(--radius)*0.55)] p-3" style={{ background: 'var(--primary-faint)' }}>
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[0.65rem] font-bold uppercase tracking-wider faint">Your rank</p>
                  <p className="display-title text-2xl mt-0.5">{leaderboard.currentRank ? `#${leaderboard.currentRank}` : '—'}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold">{leaderboard.currentEntry?.quizzes ?? 0} qualified quizzes</p>
                  <p className="text-[0.63rem] faint">{leaderboard.currentEntry?.accuracy ?? 0}% avg accuracy</p>
                </div>
              </div>
              <p className="mt-2 text-[0.65rem] faint">{leaderboard.currentRank ? (inTop ? 'You are on the podium. Keep it fun, not stressful.' : `About ${leaderboard.passesNeeded} more successful ${leaderboard.passesNeeded === 1 ? 'quiz' : 'quizzes'} to climb.`) : 'Take a standard 5+ question quiz at 80%+ to enter.'}</p>
            </div>
            <div className="mt-3 space-y-1.5">
              {topThree.map((entry, i) => (
                <div key={entry.studentId} className="flex items-center gap-2 text-[0.7rem]">
                  <span className="w-4 text-center">{['🥇', '🥈', '🥉'][i] ?? `#${entry.rank}`}</span>
                  <Avatar avatar={entry.avatar} size={20} />
                  <span className="flex-1 truncate font-medium">{entry.name}{entry.isCurrent ? ' (you)' : ''}</span>
                  <span className="faint numeric">{entry.quizzes}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <EmptyState icon={<Trophy size={20} />} title="Competition is off" description="You chose not to participate. Your private progress stays private." action={<Button size="sm" variant="ghost" onClick={() => navigate('/settings')}>Privacy settings</Button>} />
        )}
      </Card>
    )
  }

  function AchievementsWidget() {
    const recent = [...activeStudent.achievements].sort((a, b) => new Date(b.unlockedAt).getTime() - new Date(a.unlockedAt).getTime()).slice(0, 3)
    return (
      <Card className="card-pad">
        <SectionHeader title="Achievements" description={features.xp.on ? `Level ${level.level} · ${activeStudent.xp.toLocaleString()} XP earned` : `${activeStudent.achievements.length} badges earned`} action={<SectionLink to="/achievements">All badges</SectionLink>} icon={<Trophy size={16} />} />
        {features.xp.on ? <div className="mt-3 flex items-center gap-3">
          <Ring value={level.progress * 100} size={56} stroke={5}>
            <span className="text-xs font-bold">{level.level}</span>
          </Ring>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between text-[0.65rem]"><span className="font-semibold">Next level</span><span className="faint">{level.current}/{level.needed} XP</span></div>
            <Progress value={level.progress * 100} className="mt-1.5" />
          </div>
        </div> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {recent.map((record) => {
            const def = achievementById(record.id)
            if (!def) return null
            return <span key={record.id} className="badge badge-warm"><Star size={10} /> {def.name}</span>
          })}
          {!recent.length ? <p className="text-[0.68rem] faint">Complete a quiz or focus session to unlock your first badge.</p> : null}
        </div>
      </Card>
    )
  }

  function QuickWidget() {
    const actions = stage === 'junior'
      ? [
          { label: 'Play a quiz', icon: Sparkles, to: '/learn?tab=quiz', color: 'var(--primary)' },
          { label: 'Quiet time', icon: Clock3, to: '/focus', color: 'var(--secondary)' },
          { label: 'My jobs', icon: ClipboardList, to: '/work', color: 'var(--accent)' },
          { label: 'My stars', icon: Star, to: '/achievements', color: 'var(--secondary)' },
        ]
      : [
          { label: 'Start focus', icon: Target, to: '/focus', color: 'var(--primary)' },
          { label: 'Take a quiz', icon: BrainCircuit, to: '/learn?tab=quiz', color: 'var(--accent)' },
          { label: 'Plan with AI', icon: MessageSquareText, to: '/assistant', color: 'var(--secondary)' },
          { label: 'Add work', icon: ClipboardList, to: '/work?new=homework', color: 'var(--primary)' },
        ]
    return (
      <Card className="card-pad">
        <SectionHeader title="Quick actions" description="Skip the navigation" />
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {actions.map((a) => (
            <button key={a.label} onClick={() => navigate(a.to)} className="group flex flex-col items-start gap-2 rounded-[calc(var(--radius)*0.6)] border p-3 text-left transition-all hover:-translate-y-0.5" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
              <span className="grid h-8 w-8 place-items-center rounded-[9px]" style={{ background: `color-mix(in srgb, ${a.color} 14%, var(--surface))`, color: a.color }}><a.icon size={15} /></span>
              <span className="text-xs font-semibold leading-tight">{a.label}</span>
            </button>
          ))}
        </div>
      </Card>
    )
  }
}

function FactorList({ factors }: { factors: PlanFactor[] }) {
  const total = factors.reduce((sum, f) => sum + (f.points ?? 0), 0)
  return (
    <ul className="mt-1.5 space-y-1">
      {factors.map((factor) => (
        <li key={factor.label} className="flex items-start justify-between gap-2 text-[0.66rem] leading-snug">
          <span><span className="font-semibold">{factor.label}:</span> <span className="muted">{factor.detail}</span></span>
          {factor.points !== undefined ? <span className="badge flex-shrink-0" style={{ fontSize: '0.58rem' }}>+{factor.points}</span> : null}
        </li>
      ))}
      {factors.filter((f) => f.points !== undefined).length > 1 ? (
        <li className="flex justify-end text-[0.62rem] faint">Score {total}</li>
      ) : null}
    </ul>
  )
}

function EmptyRow({ text }: { text: string }) {
  return <p className="py-6 text-center text-[0.7rem] faint">{text}</p>
}

function planSummary(plan: { minutes: number }[]) {
  return `${plan.length} block${plan.length === 1 ? '' : 's'} · ${minutesLabel(plan.reduce((s, p) => s + p.minutes, 0))}`
}
