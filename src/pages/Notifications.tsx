import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlarmClock, Bell, BellOff, Check, CheckCheck, ChevronRight, Clock3, Info, MessageSquareText,
  Moon, ShieldCheck, Sparkles, Trash2, Trophy, Volume2, X, CalendarClock
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import { offsetLabel, reminderSchedule, notificationSound, withinQuietHours } from '../lib/reminders'
import { relativeDay, relativeTime } from '../lib/utils'
import { Button, Card, EmptyState, SectionHeader, Tabs, Toggle } from '../components/ui'

type Filter = 'all' | 'unread' | 'reminders' | 'achievements' | 'system'

export function NotificationsPage() {
  const { activeProfile, activeStudent, updatePrefs, markNotificationRead, markAllNotificationsRead, dismissNotification, snoozeNotification, clearNotifications } = useApp()
  const prefs = activeProfile.preferences.notifications
  const [filter, setFilter] = useState<Filter>('all')
  const [showDismissed, setShowDismissed] = useState(false)
  const now = new Date()
  const all = activeStudent.notifications
  const active = all.filter((n) => !n.dismissed && (!n.snoozedUntil || new Date(n.snoozedUntil) <= now))
  const unread = active.filter((n) => !n.read).length
  const scheduled = useMemo(() => reminderSchedule(activeStudent.tasks, now), [activeStudent.tasks, now])
  const upcoming = scheduled.slice(0, 8)
  const quiet = withinQuietHours(prefs, now)
  const filtered = all.filter((n) => {
    if (!showDismissed && (n.dismissed || (n.snoozedUntil && new Date(n.snoozedUntil) > now))) return false
    if (filter === 'unread' && n.read) return false
    if (filter === 'reminders' && n.kind !== 'reminder') return false
    if (filter === 'achievements' && n.kind !== 'achievement') return false
    if (filter === 'system' && n.kind !== 'system' && n.kind !== 'teacher' && n.kind !== 'community') return false
    return true
  })

  const requestDesktop = async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support desktop notifications.')
      return
    }
    const permission = await Notification.requestPermission()
    updatePrefs('notifications', { desktop: permission === 'granted' })
    if (permission === 'granted' && prefs.enabled) new Notification('StudyPilot notifications enabled', { body: 'You will see desktop notifications while StudyPilot is open.' })
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">In-app by default, honest about limits</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Notification Centre</h1>
          <p className="mt-1.5 max-w-2xl text-sm faint">{unread} unread · {scheduled.length} active scheduled reminders. Reminders follow each deadline and reschedule automatically when a date changes.</p>
        </div>
        <div className="flex gap-2">
          {prefs.sound ? <Button variant="ghost" size="sm" onClick={() => notificationSound(prefs.volume)}><Volume2 size={13} /> Test sound</Button> : null}
          <Button variant="ghost" size="sm" onClick={markAllNotificationsRead} disabled={!unread}><CheckCheck size={13} /> Mark all read</Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-3">
          <Card className="p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Tabs<Filter> value={filter} onChange={setFilter} tabs={[
                { id: 'all', label: 'All' },
                { id: 'unread', label: 'Unread', count: unread },
                { id: 'reminders', label: 'Reminders' },
                { id: 'achievements', label: 'Achievements' },
                { id: 'system', label: 'System' },
              ]} />
              <button className="chip ml-auto" data-active={showDismissed} onClick={() => setShowDismissed((v) => !v)}>Show history</button>
              <Button variant="ghost" size="sm" onClick={clearNotifications}><Trash2 size={12} /> Clear</Button>
            </div>
          </Card>

          {quiet ? <div className="flex items-center gap-2 rounded-xl border p-3 text-[0.7rem]" style={{ borderColor: 'color-mix(in srgb, var(--secondary) 30%, var(--border))', background: 'color-mix(in srgb, var(--secondary) 8%, var(--surface))' }}><Moon size={14} style={{ color: 'var(--secondary)' }} /><span>Quiet hours are active ({prefs.quietHours.start}–{prefs.quietHours.end}). Reminders are held until quiet hours end; nothing is silently discarded.</span></div> : null}
          {prefs.dnd ? <div className="flex items-center gap-2 rounded-xl border p-3 text-[0.7rem]" style={{ borderColor: 'var(--border)' }}><BellOff size={14} style={{ color: 'var(--accent)' }} /><span>Do Not Disturb is on. In-app notifications still collect here, but sound and desktop pop-ups are paused.</span></div> : null}

          {filtered.length ? (
            <div className="space-y-2">
              {filtered.map((notification) => {
                const snoozed = notification.snoozedUntil && new Date(notification.snoozedUntil) > now
                return (
                  <Card key={notification.id} className="p-3.5" style={{ opacity: notification.dismissed ? 0.65 : 1 }}>
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-8 w-8 flex-shrink-0 place-items-center rounded-[10px]" style={{ background: notification.kind === 'achievement' ? 'color-mix(in srgb, var(--secondary) 15%, transparent)' : notification.kind === 'reminder' ? 'var(--primary-soft)' : 'var(--accent-soft)', color: notification.kind === 'achievement' ? 'var(--secondary)' : notification.kind === 'reminder' ? 'var(--primary)' : 'var(--accent)' }}>
                        {notification.kind === 'achievement' ? <Trophy size={15} /> : notification.kind === 'reminder' ? <AlarmClock size={15} /> : notification.kind === 'teacher' ? <MessageSquareText size={15} /> : <Sparkles size={15} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold leading-snug">{notification.title}</p>
                          {!notification.read ? <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: 'var(--accent)' }} aria-label="Unread" /> : null}
                        </div>
                        <p className="mt-0.5 text-[0.72rem] muted leading-relaxed">{notification.body}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.62rem] faint">
                          <span>{relativeTime(notification.at)}</span>
                          <span>·</span>
                          <span className="capitalize">{notification.category}</span>
                          {snoozed ? <><span>·</span><span className="badge" style={{ fontSize: '0.55rem' }}>Snoozed until {new Date(notification.snoozedUntil!).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></> : null}
                          {notification.dismissed ? <><span>·</span><span>Dismissed</span></> : null}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {notification.actionPath ? <button onClick={() => { markNotificationRead(notification.id); window.location.hash = `#${notification.actionPath}` }} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.62rem] font-semibold" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>Open <ChevronRight size={10} /></button> : null}
                          {!notification.read ? <button onClick={() => markNotificationRead(notification.id)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.62rem] font-semibold faint"><Check size={10} /> Mark read</button> : null}
                          <div className="relative">
                            <details className="group">
                              <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-2 py-1 text-[0.62rem] font-semibold faint"><Clock3 size={10} /> Snooze</summary>
                              <div className="absolute left-0 top-full z-10 mt-1 w-36 rounded-lg border p-1 shadow-xl" style={{ background: 'var(--surface-raised)', borderColor: 'var(--border)' }}>
                                {[{ l: '10 minutes', m: 10 }, { l: '1 hour', m: 60 }, { l: 'Tomorrow', m: 1440 }].map((s) => <button key={s.m} onClick={() => snoozeNotification(notification.id, s.m)} className="block w-full rounded px-2 py-1.5 text-left text-[0.65rem] hover:bg-[color:var(--primary-faint)]">{s.l}</button>)}
                              </div>
                            </details>
                          </div>
                          <button onClick={() => dismissNotification(notification.id)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.62rem] font-semibold faint"><X size={10} /> Dismiss</button>
                        </div>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          ) : (
            <Card><EmptyState icon={<Bell size={22} />} title={filter === 'unread' ? 'Nothing unread' : 'No notifications here'} description="Reminders are generated from your tasks and deadlines. New achievements appear automatically." /></Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="card-pad">
            <SectionHeader title="Upcoming reminders" description={`${scheduled.length} scheduled from ${activeStudent.tasks.filter((t) => !t.completed).length} open tasks`} icon={<CalendarClock size={15} />} />
            <div className="mt-3 space-y-2">
              {upcoming.map((r) => (
                <div key={r.id} className="flex items-start gap-2 border-b pb-2 last:border-0" style={{ borderColor: 'var(--border)' }}>
                  <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: r.category === 'exam' ? 'var(--accent)' : 'var(--primary)' }} />
                  <div className="min-w-0 flex-1"><p className="text-[0.7rem] font-medium leading-snug">{r.taskTitle}</p><p className="text-[0.62rem] faint">{relativeDay(r.at)} · {offsetLabel(r.offset)} · due {relativeDay(r.due)}</p></div>
                </div>
              ))}
              {!upcoming.length ? <p className="py-5 text-center text-[0.7rem] faint">No future reminders. Add a deadline and choose reminder times.</p> : null}
            </div>
            <Link to="/work" className="mt-2 inline-flex items-center gap-1 text-[0.68rem] font-semibold" style={{ color: 'var(--primary)' }}>Manage task reminders <ChevronRight size={11} /></Link>
          </Card>

          <Card className="card-pad">
            <SectionHeader title="Quick controls" description="Full options live in Settings" icon={<Bell size={15} />} />
            <div className="mt-3 space-y-3">
              <Toggle checked={prefs.enabled} onChange={(v) => updatePrefs('notifications', { enabled: v })} label="All reminders" description="Turn off to stop new in-app reminders." />
              <Toggle checked={prefs.sound} onChange={(v) => updatePrefs('notifications', { sound: v })} label="Notification sounds" description="A soft locally generated chime." />
              <Toggle checked={prefs.dnd} onChange={(v) => updatePrefs('notifications', { dnd: v })} label="Do Not Disturb" description="Silence sound and desktop pop-ups." />
              <Toggle checked={prefs.quietHours.enabled} onChange={(v) => updatePrefs('notifications', { quietHours: { ...prefs.quietHours, enabled: v } })} label="Quiet hours" description={`${prefs.quietHours.start} – ${prefs.quietHours.end}`} />
              <div className="rounded-lg border p-2.5" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center justify-between gap-2">
                  <div><p className="text-xs font-medium">Desktop notifications</p><p className="text-[0.62rem] faint mt-0.5">{prefs.desktop ? 'Enabled (while the page is open).' : 'Optional browser permission.'}</p></div>
                  <Button size="sm" variant="ghost" onClick={requestDesktop}>{prefs.desktop ? 'On' : 'Enable'}</Button>
                </div>
              </div>
            </div>
          </Card>

          <Card className="card-pad">
            <div className="flex gap-2">
              <Info size={15} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--secondary)' }} />
              <div>
                <p className="text-xs font-semibold">Background limitation</p>
                <p className="mt-1 text-[0.65rem] faint leading-relaxed">StudyPilot can schedule and fire reminders while the page is open. Desktop pop-ups require browser permission and an open page. If the browser is completely closed, reminders cannot fire without a service worker plus a background push service. We do not pretend that infrastructure exists in this hackathon build.</p>
              </div>
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeader title="Where reminders come from" description="Automatic and deduplicated" icon={<ShieldCheck size={15} />} />
            <ul className="mt-2 space-y-1.5 text-[0.66rem] muted leading-relaxed">
              <li>• Homework, assignment, test and exam deadlines</li>
              <li>• Overdue nudges (once per due date)</li>
              <li>• Focus session completion</li>
              <li>• Teacher-assigned work</li>
              <li>• Achievement unlocks</li>
              <li>• Each task can carry multiple offsets</li>
            </ul>
            <p className="mt-2 text-[0.62rem] faint">Keys deduplicate reminders; completing or deleting a task cancels its future nudges. Quiet hours and DND are respected.</p>
          </Card>
        </div>
      </div>
    </div>
  )
}
