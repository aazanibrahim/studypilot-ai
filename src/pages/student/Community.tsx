import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Eye, EyeOff, Flame, GraduationCap, Search, ShieldCheck, Sparkles, Trophy, Users, Zap
} from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { useApp } from '../../store/AppStore'
import type { CommunityStudent } from '../../types'
import { achievementById } from '../../lib/achievements'
import { Avatar, Button, Card, EmptyState, Modal, SectionHeader, Select, Toggle, Input } from '../../components/ui'
import { summariseRankedAttempts, topCommunity } from '../../lib/leaderboard'

export function CommunityPage() {
  const { state, activeProfile, activeStudent, updatePrefs, features } = useApp()
  const prefs = activeProfile.preferences.privacy
  const [filter, setFilter] = useState<'all' | 'grade' | 'class'>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<CommunityStudent | null>(null)
  const stageClass = activeProfile.gradeLevel ? state.classrooms.find((c) => c.studentIds.includes(activeProfile.id))?.id : null

  const peers = useMemo(() => state.community.filter((c) => {
    if (filter === 'grade' && c.gradeLevel !== activeProfile.gradeLevel) return false
    if (filter === 'class' && c.classroomId !== stageClass) return false
    if (search && !c.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  }), [state.community, filter, activeProfile.gradeLevel, stageClass, search])

  if (!prefs.communityOptIn) {
    return (
      <div className="animate-fade-up space-y-5">
        <div><p className="eyebrow">Optional by design</p><h1 className="display-title mt-1 text-3xl">Community</h1></div>
        <Card>
          <EmptyState icon={<EyeOff size={24} />} title="You are not participating in the community" description="Your profile, XP, streak and achievements are hidden. You can browse nothing here — privacy means privacy — but you can opt in whenever you like." action={<Button onClick={() => updatePrefs('privacy', { communityOptIn: true })}>Join the community</Button>} />
        </Card>
        <PrivacyCard />
      </div>
    )
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Fictional demonstration profiles</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Community</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Ten fictional learners plus your profile. Only public demonstration stats appear here — never grades, notes, mistakes or private study history.</p>
        </div>
        {features.leaderboard.on ? <Link to="/leaderboard" className="btn btn-secondary btn-sm"><Trophy size={13} /> Monthly leaderboard</Link> : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <SectionHeader title="Public demonstration profile" description="Only these fields can appear to others" icon={<ShieldCheck size={16} />} />
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Avatar avatar={activeProfile.avatar} size={64} ring />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold" style={{ fontFamily: 'var(--font-display)' }}>{prefs.anonymous ? 'Anonymous Learner' : activeProfile.displayName}</p>
              <p className="mt-0.5 text-[0.7rem] faint">{activeProfile.gradeLevel ? `Grade ${activeProfile.gradeLevel}` : 'Student'} · {state.classrooms.find((c) => c.studentIds.includes(activeProfile.id))?.name ?? 'Independent'}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {!prefs.hideXp ? <span className="badge"><Zap size={10} /> XP visible</span> : <span className="badge"><EyeOff size={10} /> XP hidden</span>}
                {!prefs.hideStreak ? <span className="badge"><Flame size={10} /> streak visible</span> : <span className="badge"><EyeOff size={10} /> streak hidden</span>}
                {!prefs.hideAchievements ? <span className="badge"><Trophy size={10} /> badges visible</span> : <span className="badge"><EyeOff size={10} /> badges hidden</span>}
              </div>
            </div>
            <Link to="/settings" className="btn btn-ghost btn-sm">Privacy settings</Link>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Toggle checked={prefs.profileVisible} onChange={(v) => updatePrefs('privacy', { profileVisible: v })} label="Public profile visible" description="Turn off to hide your card from the community while staying opted in." />
            <Toggle checked={prefs.anonymous} onChange={(v) => updatePrefs('privacy', { anonymous: v })} label="Use an anonymous name" description="Shows “Anonymous Learner” on public surfaces." />
            <Toggle checked={!prefs.hideStats} onChange={(v) => updatePrefs('privacy', { hideStats: !v })} label="Show quiz stats" description="Completed quizzes and accuracy." />
            <Toggle checked={prefs.leaderboardOptIn} onChange={(v) => updatePrefs('privacy', { leaderboardOptIn: v })} label="Leaderboard participation" description="Competition is optional and can be turned off instantly." />
          </div>
        </Card>
        <Card className="card-pad">
          <SectionHeader title="Community pulse" description="Fictional demo data, not live users" icon={<Sparkles size={15} />} />
          <div className="mt-3 space-y-2.5">
            {topCommunity(state, 4).map((c, i) => (
              <div key={c.id} className="flex items-center gap-2 text-xs">
                <span className="w-3 faint">{i + 1}</span>
                <Avatar avatar={c.avatar} size={22} />
                <span className="flex-1 truncate">{c.name}</span>
                <Trophy size={11} style={{ color: 'var(--secondary)' }} />
                <span className="numeric font-semibold">{c.monthlyQuizCount}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[0.63rem] faint leading-relaxed">No simulated “users online” counters, no fake activity stream. These are stored fictional sample profiles for the hackathon demonstration.</p>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 faint" /><Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a demonstration learner…" className="!pl-9" aria-label="Search community" /></div>
        <div className="flex gap-1">
          <button className="chip" data-active={filter === 'all'} onClick={() => setFilter('all')}>Everyone</button>
          <button className="chip" data-active={filter === 'grade'} onClick={() => setFilter('grade')}>My grade</button>
          <button className="chip" data-active={filter === 'class'} onClick={() => setFilter('class')}>My class</button>
        </div>
      </div>

      {!prefs.profileVisible ? <p className="rounded-lg border p-2.5 text-[0.68rem] faint" style={{ borderColor: 'var(--border)' }}>Your own profile is hidden from other views. Peers remain visible because they are fictional demonstration profiles.</p> : null}

      <Card className="card-pad" style={{ borderStyle: 'dashed' }}>
        <SectionHeader title="Your public profile preview" description={prefs.profileVisible ? 'This is what other fictional profiles can see. Private academic data is never included.' : 'Your profile card is currently hidden from the community.'} icon={<Eye size={15} />} action={<Link to="/settings" className="text-[0.7rem] font-semibold" style={{ color: 'var(--primary)' }}>Edit privacy</Link>} />
        {prefs.profileVisible ? (() => {
          const summary = summariseRankedAttempts(activeStudent.attempts)
          const classroom = state.classrooms.find((c) => c.studentIds.includes(activeProfile.id))
          return (
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <Avatar avatar={activeProfile.avatar} size={48} ring />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{prefs.anonymous ? 'Anonymous Learner' : activeProfile.displayName}</p>
                <p className="text-[0.65rem] faint">{activeProfile.gradeLevel ? `Grade ${activeProfile.gradeLevel}` : 'Student'} · {classroom?.name ?? 'Independent'}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className="badge">{prefs.hideStats ? 'Stats hidden' : `${summary.quizzes} quizzes · ${summary.accuracy}% accuracy`}</span>
                  <span className="badge">{prefs.hideXp ? 'XP hidden' : `${activeStudent.xp.toLocaleString()} XP`}</span>
                  <span className="badge">{prefs.hideAchievements ? 'Badges hidden' : `${activeStudent.achievements.length} badges`}</span>
                </div>
              </div>
              <span className="badge badge-primary"><ShieldCheck size={10} /> Public-safe fields only</span>
            </div>
          )
        })() : <p className="mt-2 text-xs faint">Turn “Profile visible” on to preview the public card.</p>}
      </Card>

      {peers.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {peers.map((peer) => (
            <Card key={peer.id} className="card-pad card-hover cursor-pointer" onClick={() => setSelected(peer)}>
              <div className="flex items-start justify-between">
                <Avatar avatar={peer.avatar} size={46} ring name={peer.name} />
                <span className="badge">{peer.gradeLevel > 0 ? `Grade ${peer.gradeLevel}` : 'Learner'}</span>
              </div>
              <p className="mt-2.5 text-sm font-semibold">{peer.name}</p>
              <p className="text-[0.65rem] faint">{state.classrooms.find((c) => c.id === peer.classroomId)?.name}</p>
              <div className="mt-3 grid grid-cols-3 gap-1 text-center">
                <div className="rounded-lg p-1.5" style={{ background: 'var(--primary-faint)' }}><p className="text-sm font-bold numeric">{peer.monthlyQuizCount}</p><p className="text-[0.55rem] faint">quizzes</p></div>
                <div className="rounded-lg p-1.5" style={{ background: 'var(--primary-faint)' }}><p className="text-sm font-bold numeric">{peer.accuracy}%</p><p className="text-[0.55rem] faint">accuracy</p></div>
                <div className="rounded-lg p-1.5" style={{ background: 'var(--primary-faint)' }}><p className="text-sm font-bold numeric flex items-center justify-center gap-0.5"><Flame size={10} />{peer.streak}</p><p className="text-[0.55rem] faint">streak</p></div>
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-[0.62rem] faint"><Zap size={9} className="inline" /> {peer.xp.toLocaleString()} XP</span>
                <span className="text-[0.62rem] faint flex items-center gap-1"><Eye size={10} /> Public demo</span>
              </div>
            </Card>
          ))}
        </div>
      ) : <Card><EmptyState icon={<Users size={22} />} title="No demonstration learners match" description="Try a different filter or search." /></Card>}

      <PrivacyCard />

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `${selected.name} · public profile` : ''} description="Fictional demonstration profile. Only public-safe stats are shown." size="md">
        {selected ? (
          <div>
            <div className="flex items-center gap-3">
              <Avatar avatar={selected.avatar} size={56} ring />
              <div><p className="text-sm font-semibold">{selected.name}</p><p className="text-[0.7rem] faint">Grade {selected.gradeLevel} · {state.classrooms.find((c) => c.id === selected.classroomId)?.name}</p><div className="mt-1 flex gap-1">{selected.badges.slice(0, 3).map((b) => <span key={b} className="badge badge-warm" style={{ fontSize: '0.58rem' }}>{achievementById(b)?.name ?? b.replace(/_/g, ' ')}</span>)}</div></div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl border p-2.5 text-center" style={{ borderColor: 'var(--border)' }}><p className="text-lg font-bold">{selected.monthlyQuizCount}</p><p className="text-[0.6rem] faint">qualified quizzes</p></div>
              <div className="rounded-xl border p-2.5 text-center" style={{ borderColor: 'var(--border)' }}><p className="text-lg font-bold">{selected.accuracy}%</p><p className="text-[0.6rem] faint">avg accuracy</p></div>
              <div className="rounded-xl border p-2.5 text-center" style={{ borderColor: 'var(--border)' }}><p className="text-lg font-bold flex items-center justify-center gap-1"><Flame size={13} />{selected.streak}</p><p className="text-[0.6rem] faint">day streak</p></div>
            </div>
            <div className="mt-4 h-[150px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={Object.entries(selected.subjectCounts).map(([key, value]) => ({ subject: (activeStudent.subjects.find((s) => s.id === key)?.name ?? key.replace('subject_', '')).slice(0, 3).toUpperCase(), quizzes: value }))} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <XAxis dataKey="subject" axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="quizzes" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-3 text-[0.65rem] faint leading-relaxed">Private grades, answers, notes, weaknesses and history are never exposed. Messaging and contact details are not implemented.</p>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

function PrivacyCard() {
  const { activeProfile, updatePrefs } = useApp()
  const prefs = activeProfile.preferences.privacy
  return (
    <Card className="card-pad">
      <SectionHeader title="Privacy controls" description="Changes apply instantly and are saved per profile" icon={<ShieldCheck size={16} />} />
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Toggle checked={prefs.communityOptIn} onChange={(v) => updatePrefs('privacy', { communityOptIn: v })} label="Community participation" description="Show a public demonstration-safe profile." />
        <Toggle checked={prefs.leaderboardOptIn} onChange={(v) => updatePrefs('privacy', { leaderboardOptIn: v })} label="Leaderboard participation" description="Competitive monthly rankings." />
        <Toggle checked={prefs.profileVisible} onChange={(v) => updatePrefs('privacy', { profileVisible: v })} label="Profile visible" />
        <Toggle checked={prefs.anonymous} onChange={(v) => updatePrefs('privacy', { anonymous: v })} label="Anonymous display name" />
        <Toggle checked={prefs.hideXp} onChange={(v) => updatePrefs('privacy', { hideXp: v })} label="Hide XP" />
        <Toggle checked={prefs.hideAchievements} onChange={(v) => updatePrefs('privacy', { hideAchievements: v })} label="Hide achievements" />
      </div>
      <p className="mt-3 text-[0.66rem] faint">Community participation is optional. Private academic information is never shown publicly. All profiles are fictional; this is not a social network.</p>
    </Card>
  )
}
