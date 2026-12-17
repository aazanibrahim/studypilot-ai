import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Award, CalendarCheck2, Compass, Crown, Flame, Footprints, GraduationCap, Lock, Map, Medal,
  Rocket, ShieldCheck, Sparkles, Star, Swords, Timer, TimerReset, TrendingUp, Trophy, Zap
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import { ACHIEVEMENTS, challengesFor, levelForXp } from '../../lib/achievements'
import { studyStreak } from '../../lib/priority'
import { relativeDay } from '../../lib/utils'
import { Button, Card, EmptyState, Progress, Ring, SectionHeader, Toggle } from '../../components/ui'

const ICONS: Record<string, typeof Trophy> = {
  Footprints, Compass, Map, Crown, Sparkles, TrendingUp, Flame, CalendarCheck2, Trophy, GraduationCap, Timer, TimerReset, ShieldCheck, Swords, Rocket, Medal,
}

export function AchievementsPage() {
  const { activeProfile, activeStudent, updatePrefs, state, features } = useApp()
  const gamification = activeProfile.preferences.gamification
  const streak = studyStreak(activeStudent.sessions)
  const level = levelForXp(activeStudent.xp)
  const ctx = { student: activeStudent, streak, profileId: activeProfile.id, history: state.history }
  const challenges = challengesFor(activeStudent, streak, state.history)
  const unlocked = useMemo(() => new Set(activeStudent.achievements.map((a) => a.id)), [activeStudent.achievements])
  const unlockedCount = ACHIEVEMENTS.filter((a) => unlocked.has(a.id)).length

  if (!gamification.enabled) {
    return (
      <div className="animate-fade-up space-y-5">
        <div><p className="eyebrow">Optional by design</p><h1 className="display-title mt-1 text-3xl">Achievements</h1></div>
        <Card><EmptyState icon={<Trophy size={24} />} title="Gamification is turned off" description="XP, badges, challenges and celebration animations are hidden. Your learning data, mastery and progress analytics are completely unaffected." action={<Button onClick={() => updatePrefs('gamification', { enabled: true })}>Turn gamification back on</Button>} /></Card>
        <p className="text-center text-xs faint">You can keep the learning, leave the game — or vice versa. This is your study space.</p>
      </div>
    )
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Celebrate genuine improvement</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Achievements</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Badges reward consistency, recovery and mastery — not just winning. Achievement XP is automatic and never affects leaderboard quiz counts.</p>
        </div>
        <div className="flex items-center gap-2">
          <Toggle checked={gamification.animations} onChange={(v) => updatePrefs('gamification', { animations: v })} label="Celebration animations" />
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="grid gap-5 p-5 md:grid-cols-[1.3fr_1fr] md:p-6" style={{ background: 'linear-gradient(120deg, color-mix(in srgb, var(--secondary) 12%, var(--surface)), var(--surface) 55%, color-mix(in srgb, var(--primary) 9%, var(--surface)))' }}>
          {features.xp.on ? <div>
            <div className="flex items-center gap-3">
              <Ring value={level.progress * 100} size={74} stroke={7} color="var(--secondary)">
                <span className="text-lg font-bold numeric">{level.level}</span>
              </Ring>
              <div>
                <p className="eyebrow">Current level</p>
                <p className="display-title text-2xl">{activeStudent.xp.toLocaleString()} XP</p>
                <p className="text-[0.68rem] faint">{level.needed - level.current} XP to level {level.level + 1}</p>
              </div>
            </div>
            <Progress value={level.progress * 100} color="var(--secondary)" className="mt-3" />
            <p className="mt-2 text-[0.68rem] faint">XP comes from quizzes, focus sessions and achievement rewards. Completing tasks gives no XP, so nobody can farm it by ticking boxes. It is never bought or hand-edited.</p>
          </div> : <div><p className="eyebrow">Badges</p><p className="display-title mt-1 text-2xl">{unlockedCount} earned</p><p className="mt-2 text-[0.68rem] faint">XP and levels are switched off, so only badges are shown here.</p></div>}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 75%, transparent)' }}><Flame size={15} className="mx-auto" style={{ color: 'var(--accent)' }} /><p className="mt-1 text-lg font-bold numeric">{streak}</p><p className="text-[0.58rem] faint">day streak</p></div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 75%, transparent)' }}><Award size={15} className="mx-auto" style={{ color: 'var(--secondary)' }} /><p className="mt-1 text-lg font-bold numeric">{unlockedCount}/{ACHIEVEMENTS.length}</p><p className="text-[0.58rem] faint">badges</p></div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--surface) 75%, transparent)' }}><Zap size={15} className="mx-auto" style={{ color: 'var(--primary)' }} /><p className="mt-1 text-lg font-bold numeric">{activeStudent.attempts.length}</p><p className="text-[0.58rem] faint">quizzes</p></div>
          </div>
        </div>
      </Card>

      {gamification.challenges ? (
        <Card className="card-pad">
          <SectionHeader title="Challenges" description="Progress-based goals, not pressure. Generated from your actual activity." icon={<TargetIcon />} />
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {challenges.map((challenge) => {
              const done = challenge.progress >= challenge.target
              return (
                <div key={challenge.id} className="rounded-xl border p-3.5" style={{ borderColor: done ? 'color-mix(in srgb, #2f9e6e 35%, var(--border))' : 'var(--border)', background: done ? 'color-mix(in srgb, #2f9e6e 6%, var(--surface))' : 'var(--surface)' }}>
                  <div className="flex items-center justify-between gap-2"><span className="badge" style={{ fontSize: '0.58rem' }}>{challenge.period}</span><span className="text-[0.62rem] font-semibold" style={{ color: done ? '#2f9e6e' : 'var(--secondary)' }}>+{challenge.reward} XP</span></div>
                  <p className="mt-2 text-xs font-semibold">{challenge.title}</p>
                  <p className="mt-0.5 text-[0.65rem] faint">{challenge.description}</p>
                  <div className="mt-2 flex items-center gap-2"><Progress value={(challenge.progress / challenge.target) * 100} color={done ? '#2f9e6e' : undefined} /><span className="text-[0.6rem] faint whitespace-nowrap">{challenge.progress}/{challenge.target} {challenge.unit}</span></div>
                </div>
              )
            })}
          </div>
          <p className="mt-3 text-[0.64rem] faint">Challenges track genuine activity and are visual goals in this demo. Achievement XP is awarded automatically; challenge XP is not silently fabricated. Leaderboard rankings never include bonus XP.</p>
        </Card>
      ) : null}

      <Card className="card-pad">
        <SectionHeader title="Badge collection" description={`${unlockedCount} of ${ACHIEVEMENTS.length} unlocked · rewards for effort and recovery`} icon={<Trophy size={16} />} />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ACHIEVEMENTS.map((achievement) => {
            const Icon = ICONS[achievement.icon] ?? Award
            const record = activeStudent.achievements.find((a) => a.id === achievement.id)
            const isUnlocked = Boolean(record)
            const progress = achievement.progress?.(ctx)
            return (
              <div key={achievement.id} className="relative overflow-hidden rounded-xl border p-4" style={{ borderColor: isUnlocked ? 'color-mix(in srgb, var(--secondary) 34%, var(--border))' : 'var(--border)', background: isUnlocked ? 'color-mix(in srgb, var(--secondary) 7%, var(--surface))' : 'var(--surface)', opacity: isUnlocked ? 1 : 0.82 }}>
                <div className="flex items-start justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ background: isUnlocked ? 'color-mix(in srgb, var(--secondary) 17%, transparent)' : 'var(--primary-faint)', color: isUnlocked ? 'var(--secondary)' : 'var(--text-faint)' }}>
                    {isUnlocked ? <Icon size={19} /> : <Lock size={16} />}
                  </span>
                  <span className="badge" style={{ fontSize: '0.56rem', textTransform: 'capitalize' }}>{achievement.tier}</span>
                </div>
                <p className="mt-2.5 text-sm font-semibold">{achievement.name}</p>
                <p className="mt-0.5 text-[0.68rem] faint leading-relaxed">{achievement.description}</p>
                <div className="mt-2.5 flex items-center justify-between">
                  <span className="text-[0.6rem] faint">{isUnlocked ? `Unlocked ${relativeDay(record!.unlockedAt)}` : progress ? `${progress.value}/${progress.target} ${progress.label}` : 'Keep going'}</span>
                  <span className="text-[0.6rem] font-semibold" style={{ color: isUnlocked ? 'var(--secondary)' : 'var(--text-faint)' }}>{achievement.xp ? `+${achievement.xp} XP` : 'Badge only'}</span>
                </div>
                {!isUnlocked && progress ? <Progress value={(progress.value / progress.target) * 100} className="mt-2 !h-1" /> : null}
              </div>
            )
          })}
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-[0.68rem] faint" style={{ borderColor: 'var(--border)' }}>
        <p>Achievements are optional. You can disable gamification and celebration animations without losing any learning data.</p>
        <div className="flex gap-2"><Link to="/settings" className="font-semibold" style={{ color: 'var(--primary)' }}>Gamification settings</Link>{features.leaderboard.on ? <Link to="/leaderboard" className="font-semibold" style={{ color: 'var(--primary)' }}>Leaderboard →</Link> : null}</div>
      </div>
    </div>
  )
}

function TargetIcon() {
  return <Sparkles size={16} />
}
