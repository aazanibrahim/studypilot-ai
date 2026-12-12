import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Clock3, Coins, ListChecks, LockKeyhole, ShieldCheck } from 'lucide-react'
import { useApp } from '../store/AppStore'
import { useFocusGuardConnected } from './FocusBridge'
import { focusLockProgress } from '../lib/economy'
import { focusTargetLabel } from '../data/focusTargets'
import { Card, Progress } from './ui'

/** Shown on the child's dashboard and every study page while a parent goal is open. */
export function FocusLockBanner() {
  const { activeProfile, activeStudent } = useApp()
  const guard = useFocusGuardConnected()
  const lock = activeStudent.focusLock
  if (activeProfile.role !== 'student' || !lock?.enabled) return null
  const progress = focusLockProgress(activeStudent, lock)
  const complete = progress.percent >= 100
  return (
    <Card className="card-pad" style={{ borderColor: complete ? 'var(--primary)' : 'var(--secondary)' }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full" style={{ background: complete ? 'var(--primary-faint)' : 'var(--accent-soft)', color: complete ? 'var(--primary)' : 'var(--accent)' }}>
            {complete ? <CheckCircle2 size={17} /> : <LockKeyhole size={17} />}
          </span>
          <div>
            <p className="text-sm font-semibold">{complete ? 'Focus goal complete' : 'Focus goal active'}</p>
            <p className="mt-0.5 text-[0.68rem] faint">
              {complete
                ? 'Your parent’s blocked list is unlocked for today. Keep the streak going.'
                : `${progress.remaining.toLocaleString()} ${progress.unit} left today. ${lock.blockedTargets.length} app/site target${lock.blockedTargets.length === 1 ? '' : 's'} ${guard ? 'blocked in Chrome until then' : 'on the list'}.`}
            </p>
          </div>
        </div>
        <div className="min-w-[190px] flex-1">
          <div className="flex justify-between text-[0.62rem] faint"><span>{progress.value.toLocaleString()} / {progress.target.toLocaleString()} {progress.unit}</span><span>{progress.percent}%</span></div>
          <Progress value={progress.percent} className="mt-1.5" />
        </div>
        {!complete ? <Link to="/learn" className="btn btn-primary btn-sm">Study now <ArrowRight size={12} /></Link> : null}
      </div>
      {!complete && lock.blockedTargets.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {lock.blockedTargets.map((id) => <span key={id} className="badge"><LockKeyhole size={9} /> {focusTargetLabel(id)}</span>)}
        </div>
      ) : null}
      <p className="mt-2 text-[0.6rem] faint">Set by {lock.setBy}. {guard ? 'Focus Guard is active in this browser: listed websites are blocked until the goal is done.' : 'StudyPilot’s social and reward areas are locked. Install the Focus Guard Chrome extension to also block the listed websites.'}</p>
    </Card>
  )
}

/** Blocks the social, leaderboard, achievement and reward routes until the parent goal is complete. */
export function FocusLockGate({ children }: { children: ReactNode }) {
  const { activeProfile, activeStudent } = useApp()
  const guard = useFocusGuardConnected()
  const lock = activeStudent.focusLock
  if (activeProfile.role !== 'student' || !lock?.enabled) return <>{children}</>
  const progress = focusLockProgress(activeStudent, lock)
  if (progress.percent >= 100) return <>{children}</>

  return (
    <div className="mx-auto max-w-2xl animate-fade-up">
      <Card className="overflow-hidden">
        <div className="h-1.5" style={{ background: 'var(--gradient)' }} />
        <div className="p-6 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><LockKeyhole size={26} /></span>
          <p className="eyebrow mt-3">Focus lock · set by {lock.setBy}</p>
          <h1 className="display-title mt-1 text-2xl">This area unlocks when your goal is complete.</h1>
          <p className="mx-auto mt-2 max-w-lg text-sm muted leading-relaxed">Your parent set a focus goal and a blocked app/site list. StudyPilot keeps its social, reward and competition areas locked until today’s goal is done.</p>

          <div className="mx-auto mt-5 max-w-md rounded-xl border p-4 text-left" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-end justify-between">
              <p className="text-lg font-bold numeric">{progress.value.toLocaleString()} / {progress.target.toLocaleString()} <span className="text-xs font-semibold faint">{progress.unit}</span></p>
              <span className="text-xs font-semibold numeric">{progress.percent}%</span>
            </div>
            <Progress value={progress.percent} className="mt-2" />
            <p className="mt-2 text-[0.68rem] faint">{progress.remaining.toLocaleString()} {progress.unit} to go today.</p>
          </div>

          <div className="mt-4">
            <p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Blocked targets</p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              {lock.blockedTargets.length ? lock.blockedTargets.map((id) => <span key={id} className="badge"><LockKeyhole size={9} /> {focusTargetLabel(id)}</span>) : <span className="text-xs faint">No apps or sites selected. The goal still locks social and reward areas.</span>}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to="/learn" className="btn btn-primary"><ListChecks size={14} /> Go to learning</Link>
            <Link to="/focus" className="btn btn-secondary"><Clock3 size={14} /> Start a focus block</Link>
            <Link to="/" className="btn btn-ghost">Dashboard</Link>
          </div>

          <div className="mt-5 flex items-start gap-2 rounded-xl p-3 text-left" style={{ background: 'var(--primary-faint)' }}>
            <ShieldCheck size={15} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--primary)' }} />
            <p className="text-[0.65rem] muted leading-relaxed">{guard ? 'The StudyPilot Focus Guard extension is blocking the listed websites in this browser until the goal is done. ' : 'Listed websites are blocked when the StudyPilot Focus Guard Chrome extension is installed. '}Phone and desktop apps need the device’s own parental-control or screen-time settings.</p>
          </div>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[0.62rem] faint"><Coins size={10} /> Coins and rewards earned still count toward the goal.</p>
        </div>
      </Card>
    </div>
  )
}
