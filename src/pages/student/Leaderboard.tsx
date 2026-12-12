import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown, ArrowUp, CalendarClock, CheckCircle2, Crown, Flag, Info, Medal, ShieldCheck,
  Sparkles, Timer, Trophy, Users, Zap,
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { computeLeaderboard, LEADERBOARD_TIMEZONE, MIN_RANKED_QUESTIONS, monthResetCountdown, RANK_PASS, type LeaderboardCategory } from '../../lib/leaderboard'
import { monthLabel } from '../../lib/utils'
import { Avatar, Button, Card, EmptyState, Progress, SectionHeader, Select, Tabs } from '../../components/ui'

export function LeaderboardPage() {
  const { state, activeProfile, activeStudent } = useApp()
  const [category, setCategory] = useState<LeaderboardCategory>('overall')
  const subjects = activeStudent.subjects
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '')
  const result = useMemo(() => computeLeaderboard(state, activeProfile, category, category === 'subject' ? subjectId : undefined), [state, activeProfile, category, subjectId])
  const previous = [...state.history].sort((a, b) => (a.month < b.month ? 1 : -1))[0]
  const previousRank = (studentId: string) => {
    if (!previous) return null
    const index = previous.entries.findIndex((e) => e.studentId === studentId)
    return index >= 0 ? index + 1 : null
  }
  const reset = monthResetCountdown()
  const podium = result.entries.slice(0, 3)
  const rest = result.entries.slice(3)
  const optedOut = !activeProfile.preferences.privacy.leaderboardOptIn
  const subjectName = subjects.find((s) => s.id === subjectId)?.name

  if (optedOut) {
    return (
      <div className="animate-fade-up space-y-5">
        <div><p className="eyebrow">Optional competition</p><h1 className="display-title mt-1 text-3xl md:text-4xl">Monthly Leaderboard</h1></div>
        <Card>
          <EmptyState icon={<Trophy size={24} />} title="Competition is turned off" description="You are not ranked, and your activity is not compared publicly. Your private progress and mastery are unaffected. You can join or leave whenever you choose." action={<Link to="/settings" className="btn btn-primary">Privacy settings</Link>} />
        </Card>
        <Card className="card-pad"><p className="text-sm font-semibold">Competition is meant to be encouraging, not stressful.</p><p className="mt-1 text-xs muted leading-relaxed">StudyPilot ranks successful retrieval practice — not grades, intelligence or worth. Every ranking resets monthly, and opting out removes you completely.</p></Card>
      </div>
    )
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Successful retrieval, ranked monthly</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Monthly Leaderboard</h1>
          <p className="mt-1.5 max-w-2xl text-sm faint">{result.monthLabel} · ranked by unique eligible quizzes at {RANK_PASS}%+ accuracy. Average accuracy is the first tie-breaker. Shared ranks are preserved.</p>
        </div>
        <div className="rounded-xl border px-3 py-2 text-right" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
          <p className="text-[0.6rem] font-bold uppercase tracking-wider faint">Resets in</p>
          <p className="text-sm font-bold numeric">{reset.days}d {reset.hours}h {reset.minutes}m</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Tabs<LeaderboardCategory> value={category} onChange={setCategory} tabs={[
          { id: 'overall', label: 'Overall' },
          { id: 'grade', label: 'Same grade' },
          { id: 'classroom', label: 'Classroom' },
          { id: 'subject', label: 'Subject' },
        ]} />
        {category === 'subject' ? (
          <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="!w-auto" aria-label="Choose subject leaderboard">
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        ) : null}
        <span className="badge ml-auto"><Users size={10} /> {result.total} ranked learners</span>
      </div>

      {result.entries.length ? (
        <>
          <Card className="overflow-hidden border-0">
            <div className="relative p-5 md:p-8" style={{ background: 'linear-gradient(160deg, color-mix(in srgb, var(--primary) 10%, var(--surface)), var(--surface) 45%, color-mix(in srgb, var(--secondary) 10%, var(--surface)))' }}>
              <div className="flex items-center justify-between">
                <p className="eyebrow">{category === 'subject' ? `${subjectName} · ` : ''}{result.monthLabel}</p>
                <p className="text-[0.65rem] faint"><CalendarClock size={11} className="inline" /> month resets in {reset.days} days</p>
              </div>
              <div className="mt-5 grid grid-cols-3 items-end gap-2 md:gap-4">
                {[podium[1], podium[0], podium[2]].map((entry, displayIndex) => {
                  if (!entry) return <div key={displayIndex} />
                  const actualPlace = entry.rank
                  const heights = ['pt-8', 'pt-1', 'pt-11']
                  const medalColor = actualPlace === 1 ? '#d6a62f' : actualPlace === 2 ? '#a5adb8' : '#b97a4f'
                  return (
                    <div key={entry.studentId} className={heights[displayIndex]}>
                      <div className={`relative mx-auto flex max-w-[220px] flex-col items-center rounded-2xl border p-3 text-center ${entry.isCurrent ? 'ring-2' : ''}`} style={{ borderColor: entry.isCurrent ? 'var(--primary)' : 'var(--border)', background: 'var(--surface)', boxShadow: actualPlace === 1 ? '0 20px 40px -26px rgba(0,0,0,.35)' : 'var(--shadow-card)' }}>
                        {actualPlace === 1 ? <Crown size={18} className="absolute -top-3" style={{ color: medalColor }} /> : null}
                        <div className="relative">
                          <Avatar avatar={entry.avatar} size={actualPlace === 1 ? 62 : 50} ring name={entry.name} />
                          <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full text-[0.6rem] font-bold text-white" style={{ background: medalColor }}>{actualPlace}</span>
                        </div>
                        <p className="mt-2 max-w-full truncate text-xs font-semibold">{entry.name}{entry.isCurrent ? ' (you)' : ''}</p>
                        <p className="text-[0.6rem] faint">{entry.gradeLevel ? `Grade ${entry.gradeLevel}` : 'Learner'} · {entry.className}</p>
                        <p className="mt-1 display-title text-xl leading-none">{entry.statsHidden ? '—' : entry.quizzes}</p>
                        <p className="text-[0.58rem] faint">qualified quizzes</p>
                        <p className="mt-0.5 text-[0.6rem] faint">{entry.statsHidden ? 'stats hidden' : `${entry.accuracy}% accuracy`}</p>
                        <div className="mt-1 text-[0.58rem]" style={{ color: 'var(--secondary)' }}>{entry.xpHidden ? 'XP hidden' : `${(entry.xp || 0).toLocaleString()} XP`}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
              <p className="mt-4 text-center text-[0.65rem] faint">A successfully completed ranked quiz needs {MIN_RANKED_QUESTIONS}+ questions, standardised difficulty and ≥{RANK_PASS}% accuracy. Each unique eligible quiz counts once.</p>
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="card-pad lg:col-span-2">
              <SectionHeader title="Full rankings" description={`${result.entries.length} participating demonstration profiles`} icon={<Trophy size={16} />} />
              <div className="mt-3 overflow-x-auto">
                <table className="table-base min-w-[540px]">
                  <thead><tr><th>#</th><th>Learner</th><th>Quizzes</th><th>Accuracy</th><th>XP</th><th>Streak</th><th>Move</th></tr></thead>
                  <tbody>
                    {result.entries.map((entry) => {
                      const prev = previousRank(entry.studentId)
                      const delta = prev ? prev - entry.rank : 0
                      const shared = result.entries.filter((e) => e.rank === entry.rank).length > 1
                      return (
                        <tr key={entry.studentId} style={entry.isCurrent ? { background: 'var(--primary-faint)' } : undefined}>
                          <td className="numeric font-bold">{shared ? '=' : ''}{entry.rank}</td>
                          <td><span className="flex items-center gap-2"><Avatar avatar={entry.avatar} size={26} /><span className="font-medium">{entry.name}{entry.isCurrent ? ' (you)' : ''}</span><span className="badge" style={{ fontSize: '0.55rem' }}>G{entry.gradeLevel}</span></span></td>
                          <td className="numeric font-semibold">{entry.statsHidden ? '—' : entry.quizzes}</td>
                          <td className="numeric">{entry.statsHidden ? '—' : `${entry.accuracy}%`}</td>
                          <td className="numeric faint">{entry.xpHidden ? '—' : entry.xp.toLocaleString()}</td>
                          <td className="numeric faint">{entry.streakHidden ? '—' : `${entry.streak}d`}</td>
                          <td>{delta > 0 ? <span className="flex items-center gap-0.5 text-[0.65rem] font-semibold" style={{ color: '#2f9e6e' }}><ArrowUp size={11} />{delta}</span> : delta < 0 ? <span className="flex items-center gap-0.5 text-[0.65rem] font-semibold" style={{ color: 'var(--accent)' }}><ArrowDown size={11} />{Math.abs(delta)}</span> : <span className="text-[0.65rem] faint">—</span>}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="space-y-4">
              <Card className="card-pad">
                <SectionHeader title="Your month" description={result.currentEntry ? `Rank #${result.currentRank}` : 'Not yet ranked'} icon={<Medal size={15} />} />
                {result.currentEntry ? (
                  <>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-lg p-2" style={{ background: 'var(--primary-faint)' }}><p className="text-lg font-bold numeric">{result.currentEntry.statsHidden ? '—' : result.currentEntry.quizzes}</p><p className="text-[0.58rem] faint">qualified</p></div>
                      <div className="rounded-lg p-2" style={{ background: 'var(--primary-faint)' }}><p className="text-lg font-bold numeric">{result.currentEntry.statsHidden ? '—' : `${result.currentEntry.accuracy}%`}</p><p className="text-[0.58rem] faint">accuracy</p></div>
                      <div className="rounded-lg p-2" style={{ background: 'var(--primary-faint)' }}><p className="text-lg font-bold numeric">#{result.currentRank}</p><p className="text-[0.58rem] faint">rank</p></div>
                    </div>
                    {result.nextEntry ? (
                      <div className="mt-3">
                        <div className="flex justify-between text-[0.65rem]"><span>Progress to next rank</span><span className="faint">{result.passesNeeded} more needed</span></div>
                        <Progress value={(result.currentEntry.quizzes / Math.max(result.nextEntry.quizzes, 1)) * 100} className="mt-1.5" />
                        <p className="mt-1.5 text-[0.64rem] faint">{result.nextEntry.name} has {result.nextEntry.quizzes} quizzes at {result.nextEntry.accuracy}%.</p>
                      </div>
                    ) : <p className="mt-3 text-[0.68rem] faint">You are top of this board. Spiral reviews keep mastery warm.</p>}
                  </>
                ) : (
                  <div className="mt-3">
                    <p className="text-[0.7rem] muted leading-relaxed">Complete a standard 5+ question quiz at {RANK_PASS}%+ to enter this month’s board. Custom difficulty and generated quizzes contribute to personal progress only.</p>
                    <Link to="/learn?tab=quiz" className="btn btn-primary btn-sm mt-3 w-full"><Sparkles size={12} /> Take an eligible quiz</Link>
                  </div>
                )}
                {result.currentRank === 1 ? <p className="mt-3 rounded-lg p-2 text-[0.65rem] font-semibold text-center" style={{ background: 'color-mix(in srgb, var(--secondary) 15%, transparent)', color: 'var(--text-muted)' }}><Crown size={11} className="inline" /> Top of the board — well played.</p> : null}
              </Card>

              <Card className="card-pad">
                <SectionHeader title="Leaderboard rules" description="Standardised for fairness" icon={<ShieldCheck size={15} />} />
                <ul className="mt-3 space-y-2 text-[0.66rem] muted leading-relaxed">
                  <li className="flex gap-1.5"><CheckCircle2 size={11} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} /> Unique eligible quizzes only; repeated easy quizzes cannot farm ranks.</li>
                  <li className="flex gap-1.5"><CheckCircle2 size={11} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} /> Minimum {MIN_RANKED_QUESTIONS} questions; finished attempts only.</li>
                  <li className="flex gap-1.5"><CheckCircle2 size={11} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} /> {RANK_PASS}% accuracy threshold. Accuracy breaks ties; equal records share a rank.</li>
                  <li className="flex gap-1.5"><CheckCircle2 size={11} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} /> Scores are computed from stored answers, not an editable number.</li>
                  <li className="flex gap-1.5"><CheckCircle2 size={11} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} /> Month boundaries use a consistent timezone: {LEADERBOARD_TIMEZONE}.</li>
                </ul>
                <div className="mt-3 flex items-center gap-1.5 rounded-lg p-2 text-[0.62rem] faint" style={{ background: 'var(--primary-faint)' }}><Info size={11} /> Administrator-only threshold. No UI lets a learner change their ranked score.</div>
              </Card>
            </div>
          </div>
        </>
      ) : (
        <Card>
          <EmptyState icon={<Trophy size={24} />} title="No ranked results yet this month" description="This month is fresh. Complete a standard quiz with at least five questions and 80%+ accuracy to open the board." action={<Link to="/learn?tab=quiz" className="btn btn-primary">Build a quiz</Link>} />
        </Card>
      )}

      <Card className="card-pad">
        <SectionHeader title="Past monthly leaderboards" description="Archived automatically when a new calendar month begins" icon={<CalendarClock size={15} />} />
        {state.history.length ? (
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {[...state.history].sort((a, b) => (a.month < b.month ? 1 : -1)).map((h) => (
              <details key={h.month} className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
                <summary className="flex cursor-pointer items-center justify-between text-sm font-semibold"><span>{monthLabel(h.month)}</span><span className="text-[0.65rem] faint">{h.entries.length} ranked</span></summary>
                <div className="mt-2 space-y-1">
                  {h.entries.slice(0, 5).map((e, i) => (
                    <div key={e.studentId} className="flex items-center gap-2 text-[0.7rem]">
                      <span className="w-4 text-center faint">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
                      <Avatar avatar={e.avatar} size={19} />
                      <span className="flex-1 truncate">{e.name}</span>
                      <span className="faint">{e.quizzes} quizzes · {e.accuracy}%</span>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </div>
        ) : <p className="mt-3 text-xs faint">No archived months yet. The first archive appears when the calendar month changes.</p>}
      </Card>

      <div className="flex items-start gap-2 rounded-xl border p-3 text-[0.68rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
        <Flag size={13} className="mt-0.5 flex-shrink-0" />
        <p>Competition should be encouraging. Rankings exclude grades, weaknesses, private notes and study history. <Link to="/settings" className="font-semibold" style={{ color: 'var(--primary)' }}>You can opt out at any time</Link> without losing progress. All competitor profiles are fictional for the GlenTech Summit demonstration.</p>
      </div>
    </div>
  )
}
