import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, BookOpen, BrainCircuit, ClipboardList, Download, Sparkles, Target, Users } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../../store/AppStore'
import { averageAccuracy } from '../../lib/ai'
import { addDays, downloadFile, formatDate } from '../../lib/utils'
import { Avatar, Button, Card, Progress, SectionHeader, Select, Textarea } from '../../components/ui'

export function TeacherAnalyticsPage() {
  const { state, activeProfile, addTeacherAssignment } = useApp()
  const navigate = useNavigate()
  const classrooms = useMemo(() => {
    const ids = activeProfile.classroomIds ?? []
    return state.classrooms.filter((c) => !ids.length || ids.includes(c.id))
  }, [state.classrooms, activeProfile.classroomIds])
  const [classId, setClassId] = useState(classrooms[0]?.id ?? '')
  const classroom = classrooms.find((c) => c.id === classId) ?? classrooms[0]
  const [briefTopic, setBriefTopic] = useState('')
  const [brief, setBrief] = useState('')

  if (!classroom) return <Card className="card-pad"><p className="text-sm faint">No classrooms available.</p></Card>

  const topics = [...classroom.topics].sort((a, b) => a.mastery - b.mastery)
  const weakest = topics[0]
  const roster = classroom.studentIds.map((sid) => {
    const profile = state.profiles.find((p) => p.id === sid)
    const data = state.students[sid]
    const peer = state.community.find((c) => c.id === sid)
    const accuracy = data ? averageAccuracy(data) : peer?.accuracy ?? null
    const assessed = data ? Object.values(data.mastery).filter((m) => m.mastery !== null) : []
    const mastery = assessed.length ? Math.round(assessed.reduce((s, m) => s + (m.mastery ?? 0), 0) / assessed.length) : null
    const overdue = data ? data.tasks.filter((t) => !t.completed && new Date(t.due).getTime() < Date.now()).length : 0
    return { id: sid, name: profile?.displayName ?? peer?.name ?? 'Student', avatar: profile?.avatar ?? peer?.avatar ?? 'fox', accuracy, mastery, overdue, isDemo: Boolean(data), grade: profile?.gradeLevel ?? peer?.gradeLevel }
  }).sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))
  const support = roster.filter((r) => (r.mastery !== null && r.mastery < 65) || r.overdue > 0 || (r.accuracy !== null && r.accuracy < 70))
  const classAvgAccuracy = Math.round(roster.filter((r) => r.accuracy !== null).reduce((s, r) => s + (r.accuracy ?? 0), 0) / Math.max(1, roster.filter((r) => r.accuracy !== null).length))
  const selectedTopic = topics.find((t) => t.name === briefTopic) ?? weakest

  const generateBrief = () => {
    const name = selectedTopic.name
    const mastery = selectedTopic.mastery
    setBrief(`LEARNING OBJECTIVE\nStudents can explain and apply the core idea in ${name}, with particular attention to the misconception pattern suggested by ${mastery}% class mastery.\n\nWHY THIS NOW\n${name} is the weakest collective topic in ${classroom.name}. Data source: stored demonstration class mastery, not a standardised external assessment.\n\n10-MINUTE STARTER\n1. Retrieval: three quick questions on ${name}, no notes (3 min).\n2. Pair-share: compare answers and identify one disagreement (3 min).\n3. Teacher exposes the disagreement and models the correct reasoning (4 min).\n\nMAIN TASK\n- Worked example → faded example → independent practice.\n- Ask students to label each step, not just give the final answer.\n- Circulate and record the two most common errors.\n\nSUPPORT\nProvide a partially completed worked example, sentence stems, and a hint card. Reduce the number of questions rather than the level of thinking.\n\nEXTENSION\nAsk students to create a similar problem with a deliberate error, then swap with a partner and diagnose it.\n\nEXIT TICKET\n1. Explain the first step in your own words.\n2. Solve one unfamiliar example.\n3. Name one mistake you will avoid next time.\n\nSAFEGUARDS\nThis is a deterministic offline teaching brief built from stored class topic data. It cannot see individual context outside the app and may make pedagogical assumptions. Review before use. AI can make mistakes.`)
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Evidence for teaching decisions</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Class Analytics</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Collective topic mastery, support signals, class quiz evidence and an offline teaching brief. All linked to the same fictional data students see.</p>
        </div>
        <div className="flex gap-2"><Select value={classId} onChange={(e) => { setClassId(e.target.value); setBrief('') }} className="!w-auto">{classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select><Button onClick={() => navigate(`/assignments?class=${classroom.id}`)}><ClipboardList size={14} /> Assign work</Button></div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Collective mastery" value={`${Math.round(classroom.topics.reduce((s, t) => s + t.mastery, 0) / Math.max(1, classroom.topics.length))}%`} sub={`${topics.length} class topics`} />
        <Metric label="Class quiz accuracy" value={`${classAvgAccuracy}%`} sub={`${roster.filter((r) => r.accuracy !== null).length} students with evidence`} />
        <Metric label="Support signals" value={`${support.length}`} sub="Evidence-based, not labels" tone="accent" />
        <Metric label="Roster" value={`${roster.length}`} sub={`${roster.filter((r) => r.isDemo).length} linked demo profiles`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <SectionHeader title="Collective topic mastery" description="Lowest topics are the highest-value teaching targets" icon={<Target size={16} />} />
          <div className="mt-4 h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topics} margin={{ top: 5, right: 5, left: -22, bottom: 0 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10 }} interval={0} angle={-15} textAnchor="end" height={48} />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number) => [`${v}%`, 'Class mastery']} />
                <Bar dataKey="mastery" radius={[4, 4, 0, 0]} maxBarSize={48}>
                  {topics.map((t) => <Cell key={t.name} fill={t.mastery < 60 ? 'var(--accent)' : t.mastery < 75 ? 'var(--secondary)' : 'var(--primary)'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-[0.62rem] faint"><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: 'var(--accent)' }} /> below 60%</span><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: 'var(--secondary)' }} /> 60–74%</span><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: 'var(--primary)' }} /> 75%+</span></div>
        </Card>

        <Card className="card-pad">
          <SectionHeader title="Students to support" description="Signals, not permanent classification" icon={<AlertTriangle size={16} />} />
          <div className="mt-3 space-y-2">
            {support.map((s) => (
              <div key={s.id} className="flex items-start gap-2 rounded-lg border p-2.5" style={{ borderColor: 'var(--border)' }}>
                <Avatar avatar={s.avatar} size={28} />
                <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{s.name}</p><p className="text-[0.62rem] faint">{s.overdue ? `${s.overdue} overdue · ` : ''}{s.accuracy !== null ? `${s.accuracy}% quiz accuracy` : 'No quiz evidence'}{s.mastery !== null ? ` · ${s.mastery}% mastery` : ''}</p></div>
              </div>
            ))}
            {!support.length ? <p className="text-xs faint">No support signals from available evidence.</p> : null}
          </div>
          <Button size="sm" variant="secondary" className="mt-3 w-full" onClick={() => navigate(`/classroom?class=${classroom.id}`)}>Open roster & record marks</Button>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <SectionHeader title="Student quiz evidence" description="Accuracy is one signal; mastery, work habits and context matter too" icon={<Users size={15} />} />
          <div className="mt-3 space-y-2.5">
            {roster.map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <Avatar avatar={r.avatar} size={24} />
                <span className="w-28 truncate text-xs">{r.name}</span>
                <div className="flex-1"><Progress value={r.accuracy ?? 0} color={(r.accuracy ?? 0) < 60 ? 'var(--accent)' : undefined} className="!h-1.5" /></div>
                <span className="w-10 text-right text-[0.68rem] numeric">{r.accuracy !== null ? `${r.accuracy}%` : '—'}</span>
                <span className="badge" style={{ fontSize: '0.54rem' }}>{r.isDemo ? 'linked' : 'sample'}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeader title="Evidence notes" description="How this page avoids overclaiming" icon={<BookOpen size={15} />} />
          <ul className="mt-2 space-y-2 text-[0.68rem] muted leading-relaxed">
            <li>• Class topic mastery is fictional demonstration data supplied with the classrooms.</li>
            <li>• Quiz accuracy is computed from linked student attempts or public sample data.</li>
            <li>• No attendance, behaviour, SEN, ethnicity or safeguarding data is modelled.</li>
            <li>• Support signals are prompts to check in, never automatic diagnoses.</li>
            <li>• Individual student private notes and weaknesses never appear in class views.</li>
          </ul>
        </Card>
      </div>

      <Card className="card-pad">
        <SectionHeader title="Teaching brief studio" description="Generate a structured offline brief from class evidence, then edit or download it" icon={<Sparkles size={16} />} action={<div className="flex gap-2"><Select value={selectedTopic.name} onChange={(e) => { setBriefTopic(e.target.value); setBrief('') }} className="!w-auto">{topics.map((t) => <option key={t.name} value={t.name}>{t.name} · {t.mastery}%</option>)}</Select><Button size="sm" variant="secondary" onClick={generateBrief}><BrainCircuit size={12} /> Generate brief</Button></div>} />
        {brief ? (
          <div className="mt-3">
            <Textarea rows={16} value={brief} onChange={(e) => setBrief(e.target.value)} className="font-mono !text-[0.75rem]" aria-label="Editable teaching brief" />
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => addTeacherAssignment({ classroomId: classroom.id, title: `Targeted reteach: ${selectedTopic.name}`, type: 'revision', due: addDays(new Date(), 2).toISOString(), instructions: `Class intervention based on ${selectedTopic.mastery}% collective mastery in ${selectedTopic.name}. See teaching brief shared in class.` })}><ClipboardList size={12} /> Assign follow-up revision</Button>
              <Button size="sm" variant="ghost" onClick={() => downloadFile(`teaching-brief-${selectedTopic.name.replace(/\s+/g, '-').toLowerCase()}.txt`, brief, 'text/plain')}><Download size={12} /> Download brief</Button>
            </div>
            <p className="mt-2 text-[0.63rem] faint">Offline deterministic brief · review pedagogy before classroom use · AI can make mistakes.</p>
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed p-6 text-center" style={{ borderColor: 'var(--border)' }}>
            <BrainCircuit size={24} className="mx-auto faint" />
            <p className="mt-2 text-xs font-semibold">Generate a targeted teaching brief</p>
            <p className="mt-1 text-[0.68rem] faint max-w-md mx-auto">Uses the selected class topic, collective mastery and support signals. Includes a retrieval starter, main task, scaffolding, extension and exit ticket. Human review required.</p>
          </div>
        )}
      </Card>

      <div className="rounded-xl border p-3 text-[0.68rem] faint leading-relaxed" style={{ borderColor: 'var(--border)' }}>
        <strong style={{ color: 'var(--text-muted)' }}>Honest AI disclosure:</strong> the teaching brief is generated by an offline rules and templates engine from stored class data. It is not a live language model. StudyPilot clearly labels live AI when a secure endpoint is configured. Always apply professional judgement and check curriculum accuracy.
      </div>
    </div>
  )
}

function Metric({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: 'accent' }) {
  return (
    <Card className="card-pad">
      <p className="text-[0.62rem] font-bold uppercase tracking-wider faint">{label}</p>
      <p className="display-title mt-1 text-2xl" style={{ color: tone === 'accent' ? 'var(--accent)' : undefined }}>{value}</p>
      <p className="mt-0.5 text-[0.63rem] faint">{sub}</p>
    </Card>
  )
}
