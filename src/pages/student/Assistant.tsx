import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle, ArrowRight, Bot, BrainCircuit, Check, ChevronRight, Clock3, Cpu, GraduationCap,
  Lightbulb, MessageSquareText, Send, Sparkles, Target, Trash2, UserRound, Wifi, WifiOff
} from 'lucide-react'
import { useApp } from '../../store/AppStore'
import type { ChatMessage } from '../../types'
import { offlineAssistantReply, callLiveAI, checkLiveAI, type AssistantReply } from '../../lib/ai'
import { computePriorities, studyStreak } from '../../lib/priority'
import { weakTopics } from '../../lib/mastery'
import { overallAverage } from '../../lib/grades'
import { minutesLabel } from '../../lib/utils'
import { Alert, Avatar, Button, Card, SectionHeader, Textarea } from '../../components/ui'

interface ChatItem extends ChatMessage {
  actions?: { label: string; path: string }[]
  flashcards?: { front: string; back: string }[]
  noteId?: string
  saved?: boolean
  warning?: string
}

const SUGGESTIONS = [
  'What should I study today?',
  'Explain algebra at my level',
  'Analyse my quiz mistakes',
  'Build an exam plan for my next test',
  'Summarise my notes',
  'I feel overwhelmed — break down my next task',
]

export function AssistantPage() {
  const { activeProfile, activeStudent, activeMastery, state, addFlashcard } = useApp()
  const navigate = useNavigate()
  const prefs = activeProfile.preferences.ai
  const study = activeProfile.preferences.study
  const [live, setLive] = useState<{ available: boolean; model?: string }>({ available: false })
  const [checking, setChecking] = useState(true)
  const [messages, setMessages] = useState<ChatItem[]>(() => [{
    id: 'welcome',
    role: 'assistant',
    text: `Hi ${activeProfile.displayName.split(' ')[0]}. I’m StudyPilot — your study assistant.${activeProfile.role === 'student' ? ` I can see your ${activeStudent.subjects.length} subjects, ${activeStudent.attempts.length} quiz attempts, ${weakTopics(activeMastery, 3).length} evidence-backed weak topics and your available study time.` : ''}\n\nAsk me for a plan, an explanation, a quiz, a mistake analysis or an exam strategy. I will always tell you whether I am the offline evidence engine or a live AI model.`,
    at: new Date().toISOString(),
    source: 'offline',
  }])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const priorities = useMemo(() => computePriorities(activeProfile, activeStudent, activeMastery), [activeProfile, activeStudent, activeMastery])
  const weak = weakTopics(activeMastery, 6)
  const avg = overallAverage(activeStudent.grades)
  const streak = studyStreak(activeStudent.sessions)
  const nextExam = activeStudent.tasks.filter((t) => !t.completed && (t.type === 'test' || t.type === 'exam')).sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())[0]

  useEffect(() => {
    const enabled = import.meta.env.VITE_LIVE_AI === 'true'
    if (!enabled) {
      setLive({ available: false })
      setChecking(false)
      return
    }
    checkLiveAI().then((res) => { setLive(res); setChecking(false) }).catch(() => setChecking(false))
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, typing])

  const contextForLive = () => ({
    displayName: activeProfile.displayName,
    role: activeProfile.role,
    gradeLevel: activeProfile.gradeLevel,
    subjects: activeStudent.subjects.map((s) => s.name),
    mastery: Object.values(activeMastery).map((m) => ({ topic: m.topicName, mastery: m.mastery, evidence: m.evidenceCount })),
    upcomingTasks: activeStudent.tasks.filter((t) => !t.completed).slice(0, 10).map((t) => ({ title: t.title, type: t.type, due: t.due })),
    recentQuizzes: activeStudent.attempts.slice(0, 8).map((a) => ({ title: a.title, accuracy: a.accuracy, date: a.completedAt })),
    studyMinutes: activeStudent.sessions.reduce((sum, s) => sum + s.minutes, 0),
    streak,
    availableToday: priorities.budget,
    preferences: { tone: prefs.tone, detail: prefs.detail, explanationLevel: prefs.explanationLevel, language: study.language },
  })

  const send = async (text = input) => {
    const clean = text.trim()
    if (!clean || typing) return
    setInput('')
    const userMessage: ChatItem = { id: `u${Date.now()}`, role: 'user', text: clean, at: new Date().toISOString() }
    setMessages((prev) => [...prev, userMessage])
    setTyping(true)
    await new Promise((resolve) => setTimeout(resolve, 320))

    let reply: AssistantReply
    let warning: string | undefined
    if (live.available) {
      try {
        const text = await callLiveAI(clean, contextForLive())
        reply = { text, source: 'live' }
      } catch {
        reply = offlineAssistantReply(clean, { profile: activeProfile, student: activeStudent, mastery: activeMastery })
        warning = 'The live AI request failed, so this answer comes from the offline evidence engine. Your data was not lost.'
      }
    } else {
      reply = offlineAssistantReply(clean, { profile: activeProfile, student: activeStudent, mastery: activeMastery })
    }
    reply = applyTone(reply, prefs.tone)

    setMessages((prev) => [...prev, {
      id: `a${Date.now()}`,
      role: 'assistant',
      text: reply.text,
      at: new Date().toISOString(),
      source: reply.source,
      actions: reply.actions,
      flashcards: reply.flashcards,
      noteId: reply.noteSummary?.sourceNoteId,
      warning,
    }])
    setTyping(false)
  }

  const saveCards = (message: ChatItem) => {
    if (!message.flashcards?.length) return
    const sourceNote = message.noteId ? activeStudent.notes.find((n) => n.id === message.noteId) : undefined
    const subjectId = sourceNote?.subjectId ?? activeStudent.subjects[0]?.id
    if (!subjectId) return
    for (const card of message.flashcards) {
      addFlashcard({ id: `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, subjectId, front: card.front, back: card.back, due: new Date().toISOString().slice(0, 10), interval: 0, ease: 2.5, reviews: 0, source: 'offline-ai' })
    }
    setMessages((prev) => prev.map((m) => m.id === message.id ? { ...m, saved: true } : m))
  }

  return (
    <div className="animate-fade-up">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Context-aware guidance</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">AI Study Assistant</h1>
          <p className="mt-1.5 max-w-2xl text-sm faint">Plans, explanations, quizzes and exam strategy grounded in your real deadlines and mastery evidence. The assistant never invents a mastery score.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`badge ${live.available ? 'badge-primary' : ''}`}>{checking ? <Cpu size={11} /> : live.available ? <Wifi size={11} /> : <WifiOff size={11} />}{checking ? 'Checking AI…' : live.available ? `Live AI connected${live.model ? ` · ${live.model}` : ''}` : 'Offline evidence engine'}</span>
          <Button variant="ghost" size="sm" onClick={() => setMessages(messages.slice(0, 1))}><Trash2 size={12} /> Clear chat</Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_330px]">
        <Card className="flex h-[calc(100vh-220px)] min-h-[560px] flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 md:p-5">
            <div className="mx-auto max-w-3xl space-y-4">
              {messages.map((message) => (
                <div key={message.id} className={`flex gap-2.5 ${message.role === 'user' ? 'justify-end' : ''}`}>
                  {message.role === 'assistant' ? (
                    <span className="mt-0.5 grid h-8 w-8 flex-shrink-0 place-items-center rounded-xl" style={{ background: 'var(--gradient)', color: '#fff' }}><Bot size={15} /></span>
                  ) : null}
                  <div className={`max-w-[86%] ${message.role === 'user' ? 'order-first' : ''}`}>
                    {message.warning ? <div className="mb-1.5"><Alert tone="warning">{message.warning}</Alert></div> : null}
                    <div className="rounded-2xl border px-3.5 py-3" style={{ background: message.role === 'user' ? 'var(--primary)' : 'var(--surface)', color: message.role === 'user' ? 'var(--primary-contrast)' : 'var(--text)', borderColor: message.role === 'user' ? 'var(--primary)' : 'var(--border)', borderTopRightRadius: message.role === 'user' ? 4 : undefined, borderTopLeftRadius: message.role === 'assistant' ? 4 : undefined }}>
                      <p className="whitespace-pre-wrap text-[0.82rem] leading-relaxed">{message.text}</p>
                    </div>
                    {message.role === 'assistant' ? (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1 text-[0.6rem] faint">
                          {message.source === 'live' ? <><Wifi size={9} /> Live AI</> : <><Cpu size={9} /> Offline rule/evidence engine</>}
                          {message.source === 'live' ? ' · can make mistakes' : ' · deterministic, no external request'}
                        </span>
                        {message.actions?.map((action) => (
                          <button key={action.label} onClick={() => navigate(action.path)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.63rem] font-semibold" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>{action.label} <ChevronRight size={10} /></button>
                        ))}
                        {message.flashcards?.length ? (
                          <button onClick={() => saveCards(message)} disabled={message.saved} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[0.63rem] font-semibold" style={{ background: message.saved ? 'var(--border)' : 'var(--accent-soft)', color: message.saved ? 'var(--text-muted)' : 'var(--accent)' }}>
                            {message.saved ? <><Check size={10} /> Saved to your deck</> : <><Sparkles size={10} /> Review & save {message.flashcards.length} flashcards</>}
                          </button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  {message.role === 'user' ? <Avatar avatar={activeProfile.avatar} size={30} /> : null}
                </div>
              ))}
              {typing ? (
                <div className="flex gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-xl" style={{ background: 'var(--gradient)', color: '#fff' }}><Bot size={15} /></span>
                  <div className="rounded-2xl border px-4 py-3" style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}>
                    <div className="flex gap-1"><span className="h-1.5 w-1.5 animate-bounce rounded-full" style={{ background: 'var(--text-faint)', animationDelay: '0ms' }} /><span className="h-1.5 w-1.5 animate-bounce rounded-full" style={{ background: 'var(--text-faint)', animationDelay: '120ms' }} /><span className="h-1.5 w-1.5 animate-bounce rounded-full" style={{ background: 'var(--text-faint)', animationDelay: '240ms' }} /></div>
                  </div>
                </div>
              ) : null}
              <div ref={bottomRef} />
            </div>
          </div>

          <div className="border-t p-3 md:p-4" style={{ borderColor: 'var(--border)' }}>
            <div className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
              {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} disabled={typing} className="chip whitespace-nowrap text-[0.65rem]">{s}</button>)}
            </div>
            <div className="flex items-end gap-2">
              <Textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about a topic, plan, deadline, mistake or exam…"
                className="!min-h-[48px] resize-none"
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send() } }}
                aria-label="Message the study assistant"
              />
              <Button onClick={() => void send()} disabled={!input.trim() || typing} aria-label="Send message"><Send size={15} /></Button>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[0.6rem] faint">
              <span>{live.available ? 'Live AI is mediated by the secure server proxy. No API key is exposed in the browser.' : 'No live AI key configured: using the offline verified engine. Responses are computed from your stored data.'}</span>
              <span>AI can make mistakes. Verify important content.</span>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="card-pad">
            <SectionHeader title="What the assistant can see" description="Only this demonstration profile's local data" icon={<BrainCircuit size={15} />} />
            <div className="mt-3 space-y-2 text-[0.7rem]">
              <ContextRow label="Learner" value={`${activeProfile.displayName} · Grade ${activeProfile.gradeLevel ?? '—'}`} />
              <ContextRow label="Subjects" value={`${activeStudent.subjects.length} active`} />
              <ContextRow label="Study evidence" value={`${activeStudent.attempts.length} quizzes · ${Object.values(activeMastery).filter((m) => m.mastery !== null).length} topics assessed`} />
              <ContextRow label="Upcoming" value={nextExam ? `${nextExam.title} in ${Math.max(0, Math.ceil((new Date(nextExam.due).getTime() - Date.now()) / 86400000))} days` : 'No tests or exams'} />
              <ContextRow label="Available today" value={minutesLabel(priorities.budget)} />
              <ContextRow label="Weak evidence" value={weak.length ? weak.slice(0, 2).map((w) => w.topicName).join(', ') : 'None identified yet'} />
              <ContextRow label="Grade average" value={avg !== null ? `${Math.round(avg)}%` : 'No grades'} />
              <ContextRow label="Study streak" value={`${streak} days`} />
            </div>
            <div className="mt-3 rounded-lg p-2.5 text-[0.62rem] faint leading-relaxed" style={{ background: 'var(--primary-faint)' }}>
              Private notes and quiz responses are not sent to any external service in offline mode. Live mode sends a compact academic summary only — never passwords or contact details. All demo data is fictional.
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeader title="Recommendation engine" description="Why the plan looks like this" icon={<Target size={15} />} />
            <div className="mt-3 space-y-2">
              {priorities.plan.slice(0, 3).map((p) => (
                <div key={p.id} className="rounded-lg border p-2.5" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center justify-between gap-2"><p className="text-[0.7rem] font-semibold">{p.title}</p><span className="badge" style={{ fontSize: '0.58rem' }}>{minutesLabel(p.minutes)}</span></div>
                  <p className="mt-1 text-[0.62rem] faint leading-snug">{p.reason}</p>
                </div>
              ))}
              {!priorities.plan.length ? <p className="text-xs faint">No plan blocks yet. Add a task or take a baseline quiz.</p> : null}
            </div>
          </Card>

          <Card className="card-pad">
            <div className="flex items-start gap-2">
              <AlertTriangle size={15} style={{ color: 'var(--secondary)' }} className="mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-xs font-semibold">Honest AI disclosure</p>
                <p className="mt-1 text-[0.65rem] faint leading-relaxed">Offline responses are rule-based, not generative AI. Live mode uses a server-side model when configured. Educational content can be wrong; verify with a teacher or trusted source. No feature claims to have background access it does not have.</p>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[0.62rem] faint"><GraduationCap size={11} /> Explanation level: {prefs.explanationLevel} · {prefs.tone} tone</div>
          </Card>
        </div>
      </div>
    </div>
  )
}

function ContextRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="faint">{label}</span>
      <span className="text-right font-medium max-w-[180px]">{value}</span>
    </div>
  )
}

function applyTone(reply: AssistantReply, tone: 'friendly' | 'professional' | 'encouraging'): AssistantReply {
  if (tone === 'professional') {
    return { ...reply, text: reply.text.replace(/!+/g, '.').replace(/Let’s/g, 'Let us') }
  }
  if (tone === 'encouraging') {
    return { ...reply, text: `${reply.text}\n\nYou are building real evidence, one small step at a time.` }
  }
  return { ...reply, text: `${reply.text}\n\nWant to talk it through? I’m here.` }
}
