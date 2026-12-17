import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlarmClock, ArrowLeft, ArrowRight, BrainCircuit, Check, CheckCircle2, ChevronRight, Clock3, Coins, Flag,
  Home, Lightbulb, RotateCcw, Sparkles, Target, Timer, Trophy, X, XCircle
} from 'lucide-react'
import { useApp } from '../store/AppStore'
import type { QuestionType, QuizAttempt, QuizConfig, QuizQuestion } from '../types'
import type { CoinReward } from '../lib/economy'
import { buildQuiz, getTopicsForSubject } from '../data/questions'
import { buildAttempt, quizFeedback, quizReviewRows, quizTimeLimit, scoreAnswers, type QuizResponse } from '../lib/quiz'
import { playEffectFor } from '../lib/sfx'
import { answersMatch, clamp, formatDate, minutesLabel, relativeDay } from '../lib/utils'
import { Button, Card, Modal, Progress, Ring, SectionHeader } from '../components/ui'
import { AIDisclosure } from '../components/ui'

type Status = 'intro' | 'active' | 'done'

export function QuizPage() {
  const { activeProfile, activeStudent, activeMastery, submitQuiz, features } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const custom = params.get('custom') === '1'
  const prefs = activeProfile.preferences.study
  const aiPrefs = activeProfile.preferences.ai

  const [config] = useState<QuizConfig>(() => {
    if (custom) {
      try {
        const raw = sessionStorage.getItem('studypilot:generated-quiz')
        if (raw) {
          const parsed = JSON.parse(raw) as { title: string; questions: QuizQuestion[]; subjectId: string }
          if (parsed.questions?.length) {
            return { title: parsed.title, subjectId: parsed.subjectId, topicKeys: ['generated'], difficulty: 'standard', questionCount: parsed.questions.length, types: ['mcq'], mode: 'practice', ranked: false }
          }
        }
      } catch {
        // fall through to a normal quiz
      }
    }
    const subjectId = params.get('subjectId') ?? activeStudent.subjects[0]?.id ?? ''
    const subject = activeStudent.subjects.find((s) => s.id === subjectId)
    const topics = params.get('topics')?.split(',').filter(Boolean).length
      ? params.get('topics')!.split(',').filter(Boolean)
      : subject?.chapters.flatMap((c) => c.topics.map((t) => t.key)).slice(0, 2) ?? getTopicsForSubject('mathematics').slice(0, 2).map((t) => t.key)
    const difficulty = (params.get('difficulty') as QuizConfig['difficulty']) || prefs.quizDifficulty
    const count = clamp(Number(params.get('count')) || prefs.quizQuestions, 3, 15)
    const types = (params.get('types')?.split(',').filter(Boolean) as QuestionType[] | undefined)?.length ? params.get('types')!.split(',').filter(Boolean) as QuestionType[] : aiPrefs.questionTypes
    const mode = (params.get('mode') as QuizConfig['mode']) || 'practice'
    const ranked = params.get('ranked') === '1' && difficulty !== 'easy' && count >= 5
    const timeParam = params.get('time')
    const requested = timeParam === '' ? undefined : timeParam ? Number(timeParam) : prefs.quizTimed ? prefs.quizTimeLimitSeconds : undefined
    const hardLimit = difficulty === 'hard' ? quizTimeLimit('hard', prefs.quizTimeLimitSeconds, true) : undefined
    const timeLimit = hardLimit ? Math.min(hardLimit, Number.isFinite(requested) && requested ? requested : hardLimit) : requested
    return {
      title: `${subject?.name ?? 'Practice'}${mode === 'pop' ? ' pop quiz' : ' personalised quiz'}`,
      subjectId,
      topicKeys: topics,
      difficulty,
      questionCount: count,
      types,
      mode,
      ranked,
      timeLimit: Number.isFinite(timeLimit) ? timeLimit : undefined,
    }
  })

  const [questions] = useState<QuizQuestion[]>(() => {
    if (custom) {
      try {
        const raw = sessionStorage.getItem('studypilot:generated-quiz')
        if (raw) {
          const parsed = JSON.parse(raw) as { questions: QuizQuestion[] }
          sessionStorage.removeItem('studypilot:generated-quiz')
          if (parsed.questions?.length) return parsed.questions
        }
      } catch {
        // fall through
      }
    }
    return buildQuiz(config, { grade: activeProfile.gradeLevel, seenIds: activeStudent.seeQuestionIds })
  })

  const [status, setStatus] = useState<Status>('intro')
  const [index, setIndex] = useState(0)
  const [responses, setResponses] = useState<Record<string, QuizResponse>>({})
  const [selected, setSelected] = useState<string[]>([])
  const [shortValue, setShortValue] = useState('')
  const [checked, setChecked] = useState(false)
  const [remaining, setRemaining] = useState(config.timeLimit ?? 0)
  const [startedAt, setStartedAt] = useState<string>(() => new Date().toISOString())
  const [result, setResult] = useState<QuizAttempt | null>(null)
  const [achievements, setAchievements] = useState<string[]>([])
  const [coinReward, setCoinReward] = useState<CoinReward | null>(null)
  const [exitOpen, setExitOpen] = useState(false)
  const questionStarted = useRef<number>(Date.now())
  const submittedRef = useRef(false)
  const responsesRef = useRef(responses)
  responsesRef.current = responses

  const question = questions[index]
  const answered = Object.keys(responses).length
  const subject = activeStudent.subjects.find((s) => s.id === config.subjectId)
  const topicNames = [...new Set(questions.map((q) => q.topicName))]
  const feedback = result ? quizFeedback(result) : null

  const submit = () => {
    if (submittedRef.current) return
    submittedRef.current = true
    const attempt = buildAttempt(questions, responsesRef.current, config, startedAt)
    setResult(attempt)
    const outcome = submitQuiz(attempt, questions.map((q) => q.id))
    setAchievements(outcome.newAchievements)
    setCoinReward(outcome.coinReward)
    setStatus('done')
  }

  useEffect(() => {
    if (status !== 'active' || !config.timeLimit) return
    const timer = window.setInterval(() => {
      setRemaining((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [status, config.timeLimit])

  useEffect(() => {
    if (status === 'active' && config.timeLimit && remaining === 0) submit()
    // Submission is guarded internally against duplicate calls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, status])

  useEffect(() => {
    if (status !== 'active') return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [status])

  const start = () => {
    setStatus('active')
    setStartedAt(new Date().toISOString())
    questionStarted.current = Date.now()
    setRemaining(config.timeLimit ?? 0)
  }

  const recordAndCheck = () => {
    if (!question) return
    const given = question.type === 'multi' ? selected : question.type === 'short' || question.type === 'math' ? shortValue : selected[0] ?? ''
    if (Array.isArray(given) ? !given.length : !String(given).trim()) return
    setResponses((prev) => ({ ...prev, [question.id]: { given, timeMs: Date.now() - questionStarted.current } }))
    setChecked(true)
    playEffectFor(activeProfile.preferences.notifications, answersMatch(given, question.answer) ? 'correct' : 'wrong')
  }

  const next = () => {
    if (index >= questions.length - 1) {
      submit()
      return
    }
    setIndex((i) => i + 1)
    setSelected([])
    setShortValue('')
    setChecked(false)
    questionStarted.current = Date.now()
  }

  if (!questions.length) {
    return (
      <div className="mx-auto max-w-xl py-16">
        <Card className="card-pad text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><BrainCircuit size={25} /></span>
          <h1 className="mt-4 section-title">No questions available</h1>
          <p className="mt-2 text-sm faint">The selected topics and question types did not produce a quiz. Try a broader topic selection or more question types.</p>
          <div className="mt-4 flex justify-center gap-2"><Button onClick={() => navigate('/learn?tab=quiz')}>Build a quiz</Button><Button variant="ghost" onClick={() => navigate('/')}>Dashboard</Button></div>
        </Card>
      </div>
    )
  }

  if (status === 'intro') {
    return (
      <div className="mx-auto max-w-3xl animate-fade-up">
        <button className="mb-4 inline-flex items-center gap-1 text-xs faint hover:text-[color:var(--text)]" onClick={() => navigate(-1)}><ArrowLeft size={13} /> Back</button>
        <Card className="overflow-hidden">
          <div className="p-6 md:p-8" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--primary) 10%, var(--surface)), var(--surface) 65%)' }}>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="badge badge-primary">{config.mode === 'pop' ? 'Pop quiz' : 'Practice quiz'}</span>
                  <span className="badge">{config.difficulty}</span>
                  {!features.leaderboard.on ? null : config.ranked ? <span className="badge badge-warm"><Trophy size={10} /> Leaderboard eligible</span> : <span className="badge">Personal progress only</span>}
                  {config.timeLimit ? <span className="badge"><Timer size={10} /> {minutesLabel(config.timeLimit / 60)}</span> : null}
                </div>
                <h1 className="display-title mt-3 text-3xl md:text-4xl">{config.title}</h1>
                <p className="mt-1.5 text-sm faint">{subject?.name ?? 'Custom material'} · {questions.length} questions · {topicNames.slice(0, 3).join(', ')}</p>
              </div>
              <Ring value={0} size={68} stroke={6}><BrainCircuit size={22} style={{ color: 'var(--primary)' }} /></Ring>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="surface-inset p-3"><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Evidence</p><p className="mt-1 text-xs muted">Updates topic mastery after you finish.</p></div>
              <div className="surface-inset p-3"><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Marking</p><p className="mt-1 text-xs muted">Deterministic: exact answers, explained immediately.</p></div>
              <div className="surface-inset p-3"><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Can count</p><p className="mt-1 text-xs muted">{config.ranked ? 'Needs 80%+ and a unique eligible attempt.' : 'Unranked; mastery evidence still applies.'}</p></div>
            </div>
          </div>
          <div className="border-t p-6 md:p-8" style={{ borderColor: 'var(--border)' }}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs faint max-w-lg">
                <p className="font-semibold" style={{ color: 'var(--text-muted)' }}>Before you start</p>
                <p className="mt-1">You can change an answer until you press “Check answer”. Explanations appear after every question. {config.timeLimit ? 'The timer starts when you begin and auto-submits at zero.' : 'There is no timer — take your thinking time.'}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => navigate(-1)}>Not now</Button>
                <Button size="lg" onClick={start}><PlayIcon /> Start quiz</Button>
              </div>
            </div>
            <div className="mt-5">
              <AIDisclosure compact />
            </div>
          </div>
        </Card>
      </div>
    )
  }

  if (status === 'done' && result) {
    const rows = quizReviewRows(questions, result)
    const wrongTopics = result.answers.filter((a) => !a.correct).map((a) => a.topicKey)
    const weak = [...new Set(wrongTopics)].slice(0, 3).join(',')
    return (
      <div className="mx-auto max-w-4xl animate-fade-up space-y-4">
        <Card className="overflow-hidden">
          <div className="p-6 md:p-8" style={{ background: 'var(--gradient)', color: '#fff', position: 'relative' }}>
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.16em] text-white/65">Quiz complete</p>
                <h1 className="display-title mt-1 text-3xl md:text-4xl">{(feedback?.headline ?? 'Saved') + '.'}</h1>
                <p className="mt-2 max-w-lg text-sm text-white/80">{feedback?.body}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{result.score} of {result.total} correct</span>
                  {features.xp.on ? <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">+{result.xpEarned} XP</span> : null}
                  {!features.leaderboard.on ? null : result.rankedEligible ? <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold"><Trophy size={11} className="inline" /> {result.accuracy >= 80 ? 'Counted as a successful ranked quiz' : 'Eligible quiz — 80% needed to count'}</span> : <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">Personal practice</span>}
                </div>
              </div>
              <div className="grid h-28 w-28 place-items-center rounded-full border-4 border-white/25 bg-white/10">
                <div className="text-center"><p className="text-4xl font-bold numeric leading-none">{result.accuracy}%</p><p className="text-[0.6rem] uppercase tracking-wider text-white/65">accuracy</p></div>
              </div>
            </div>
          </div>
          <div className="grid gap-3 p-5 sm:grid-cols-2 md:p-6 lg:grid-cols-4">
            {features.shop.on ? <div className="surface-inset p-3">
              <p className="eyebrow flex items-center gap-1"><Coins size={11} /> Coins earned</p>
              {coinReward ? (
                <>
                  <p className="mt-1 text-lg font-bold numeric" style={{ color: 'var(--secondary)' }}>+{coinReward.coins}</p>
                  <p className="mt-0.5 text-[0.62rem] faint">
                    {coinReward.base} base + {coinReward.accuracyBonus} accuracy{coinReward.perfectBonus ? ` + ${coinReward.perfectBonus} perfect` : ''} × {coinReward.difficultyMultiplier} difficulty × {coinReward.streakMultiplier.toFixed(2)} streak
                  </p>
                </>
              ) : <p className="mt-1 text-xs muted">Reward calculated on completion.</p>}
            </div> : null}
            <div className="surface-inset p-3"><p className="eyebrow">Mastery</p><p className="mt-1 text-xs muted">Topic evidence updated from {result.answers.length} answers. Weak topics may move in or out based on this result.</p></div>
            {features.leaderboard.on ? <div className="surface-inset p-3"><p className="eyebrow">Leaderboard</p><p className="mt-1 text-xs muted">{result.rankedEligible ? `Accuracy ${result.accuracy}%. Threshold 80%, 5+ questions, unique quiz rule applied.` : 'This attempt does not count toward competitive rankings.'}</p></div> : null}
            <div className="surface-inset p-3"><p className="eyebrow">Achievements</p><p className="mt-1 text-xs muted">{achievements.length ? `${achievements.length} new badge${achievements.length > 1 ? 's' : ''}: ${achievements.join(', ').replace(/_/g, ' ')}` : 'None this time — improvement is its own reward.'}</p></div>
          </div>
          <div className="flex flex-wrap gap-2 border-t px-5 py-4 md:px-6" style={{ borderColor: 'var(--border)' }}>
            <Button onClick={() => navigate('/')}><Home size={14} /> Dashboard</Button>
            {weak ? <Button variant="secondary" onClick={() => navigate(`/quiz?subjectId=${config.subjectId}&topics=${weak}&count=5&difficulty=${config.difficulty}&ranked=0&mode=practice`)}><RotateCcw size={14} /> Retry weak topics</Button> : null}
            <Button variant="ghost" onClick={() => navigate('/progress')}><Target size={14} /> See updated mastery</Button>
            <Button variant="ghost" onClick={() => navigate('/achievements')}><Trophy size={14} /> Achievements</Button>
          </div>
        </Card>

        <Card className="card-pad">
          <SectionHeader title="Answer review" description="Every question, your answer and the explanation. Use this before your next attempt." icon={<Lightbulb size={16} />} />
          <div className="mt-4 space-y-3">
            {rows.map(({ answer, question, correctText }, i) => (
              <div key={answer.questionId} className="rounded-xl border p-3.5" style={{ borderColor: answer.correct ? 'color-mix(in srgb, #2f9e6e 30%, var(--border))' : 'color-mix(in srgb, var(--accent) 25%, var(--border))' }}>
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5" style={{ color: answer.correct ? '#2f9e6e' : 'var(--accent)' }}>{answer.correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.78rem] font-semibold">{i + 1}. {question?.prompt}</p>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.68rem]">
                      <span><span className="faint">Your answer:</span> {Array.isArray(answer.given) ? answer.given.join(', ') || '—' : answer.given || '—'}</span>
                      {!answer.correct ? <span><span className="faint">Correct:</span> <strong style={{ color: 'var(--primary)' }}>{correctText}</strong></span> : null}
                    </div>
                    {question?.explanation ? <p className="mt-2 rounded-lg p-2.5 text-[0.7rem] muted leading-relaxed" style={{ background: 'var(--primary-faint)' }}><strong>Why:</strong> {question.explanation}</p> : null}
                    <p className="mt-1.5 text-[0.6rem] faint">{question?.topicName} · difficulty {answer.difficulty}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <div className="pb-4"><AIDisclosure /></div>
      </div>
    )
  }

  const currentResponse = question ? responses[question.id] : undefined
  const correct = question ? answersMatch(currentResponse?.given ?? (question.type === 'multi' ? selected : question.type === 'short' || question.type === 'math' ? shortValue : selected[0] ?? ''), question.answer) : false
  const isMulti = question?.type === 'multi'
  const isText = question?.type === 'short' || question?.type === 'math'

  return (
    <div className="mx-auto max-w-3xl animate-fade-up">
      <div className="mb-4 flex items-center justify-between gap-3">
        <button className="inline-flex items-center gap-1 text-xs faint hover:text-[color:var(--text)]" onClick={() => setExitOpen(true)}><X size={14} /> Exit quiz</button>
        <div className="flex items-center gap-3">
          <span className="text-[0.7rem] faint">Question {index + 1} of {questions.length}</span>
          {config.timeLimit ? <span className="badge" style={{ color: remaining < 30 ? 'var(--accent)' : 'var(--text-muted)' }}><AlarmClock size={11} /> {formatSeconds(remaining)}</span> : null}
          <span className="badge">{config.difficulty}</span>
        </div>
      </div>
      <Progress value={(index / questions.length) * 100} className="mb-5" label="Quiz progress" />

      <Card className="overflow-hidden">
        <div className="p-5 md:p-7">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="badge badge-primary">{question.topicName}</span>
            <span className="badge">{typeLabel(question.type)}</span>
            <span className="badge">Difficulty {question.difficulty}/3</span>
            {question.type === 'multi' ? <span className="badge badge-warm">Select all that apply</span> : null}
          </div>
          <h2 className="mt-4 text-xl font-semibold leading-snug" style={{ fontFamily: 'var(--font-display)' }}>{question.prompt}</h2>

          {question.type === 'mcq' || question.type === 'truefalse' ? (
            <div className="mt-5 space-y-2">
              {question.options?.map((option, i) => {
                const active = selected[0] === option
                const isCorrectOption = checked && answersMatch(option, question.answer)
                const isWrongChoice = checked && active && !isCorrectOption
                return (
                  <button
                    key={`${option}-${i}`}
                    onClick={() => { if (!checked) setSelected([option]) }}
                    disabled={checked}
                    className="flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition-all"
                    style={{
                      borderColor: isCorrectOption ? '#2f9e6e' : isWrongChoice ? 'var(--accent)' : active ? 'var(--primary)' : 'var(--border)',
                      background: isCorrectOption ? 'color-mix(in srgb, #2f9e6e 9%, var(--surface))' : isWrongChoice ? 'var(--accent-soft)' : active ? 'var(--primary-faint)' : 'var(--surface)',
                    }}
                  >
                    <span className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-full border text-[0.65rem] font-bold" style={{ borderColor: active ? 'var(--primary)' : 'var(--border)', background: active ? 'var(--primary)' : 'transparent', color: active ? 'var(--primary-contrast)' : 'var(--text-faint)' }}>{String.fromCharCode(65 + i)}</span>
                    <span className="text-sm">{option}</span>
                    {isCorrectOption ? <CheckCircle2 size={16} className="ml-auto flex-shrink-0" style={{ color: '#2f9e6e' }} /> : isWrongChoice ? <XCircle size={16} className="ml-auto flex-shrink-0" style={{ color: 'var(--accent)' }} /> : null}
                  </button>
                )
              })}
            </div>
          ) : null}

          {isMulti ? (
            <div className="mt-5 space-y-2">
              {question.options?.map((option, i) => {
                const active = selected.includes(option)
                const isCorrectOption = checked && Array.isArray(question.answer) && question.answer.some((a) => answersMatch(a, option))
                return (
                  <button key={`${option}-${i}`} onClick={() => !checked && setSelected((prev) => prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option])} disabled={checked} className="flex w-full items-center gap-3 rounded-xl border p-3.5 text-left" style={{ borderColor: active ? 'var(--primary)' : 'var(--border)', background: isCorrectOption && checked ? 'color-mix(in srgb, #2f9e6e 9%, var(--surface))' : active ? 'var(--primary-faint)' : 'var(--surface)' }}>
                    <span className="grid h-5 w-5 flex-shrink-0 place-items-center rounded border" style={{ borderColor: active ? 'var(--primary)' : 'var(--border)', background: active ? 'var(--primary)' : 'transparent', color: 'var(--primary-contrast)' }}>{active ? <Check size={12} /> : null}</span>
                    <span className="text-sm">{option}</span>
                    {checked && isCorrectOption ? <CheckCircle2 size={15} className="ml-auto" style={{ color: '#2f9e6e' }} /> : null}
                  </button>
                )
              })}
            </div>
          ) : null}

          {isText ? (
            <div className="mt-5">
              <input
                className="input text-base"
                value={shortValue}
                onChange={(e) => setShortValue(e.target.value)}
                placeholder={question.type === 'math' ? 'Show the answer (numbers or a fraction)' : 'Type your answer…'}
                disabled={checked}
                onKeyDown={(e) => { if (e.key === 'Enter' && !checked) recordAndCheck() }}
                autoFocus
              />
              {question.type === 'math' ? <p className="mt-1.5 text-[0.65rem] faint">Use digits. Fractions such as 3/4 and decimals such as 0.75 are both accepted where equivalent.</p> : null}
            </div>
          ) : null}

          {checked ? (
            <div className="mt-5 rounded-xl border p-4" style={{ borderColor: correct ? 'color-mix(in srgb, #2f9e6e 35%, var(--border))' : 'color-mix(in srgb, var(--accent) 30%, var(--border))', background: correct ? 'color-mix(in srgb, #2f9e6e 7%, var(--surface))' : 'var(--accent-soft)' }}>
              <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: correct ? '#2f9e6e' : 'var(--accent)' }}>
                {correct ? <CheckCircle2 size={17} /> : <XCircle size={17} />} {correct ? 'Correct' : 'Not quite'}
              </div>
              {!correct ? <p className="mt-1 text-[0.72rem] muted">Correct answer: <strong>{Array.isArray(question.answer) ? question.answer.join(', ') : question.answer}</strong></p> : null}
              <p className="mt-1.5 text-[0.72rem] muted leading-relaxed">{question.explanation}</p>
              <p className="mt-2 text-[0.62rem] faint">AI can make mistakes — if this explanation conflicts with your notes, check with your teacher.</p>
            </div>
          ) : null}
        </div>
        <div className="flex items-center justify-between gap-3 border-t px-5 py-3.5 md:px-7" style={{ borderColor: 'var(--border)' }}>
          <p className="text-[0.65rem] faint">{isMulti ? 'Choose every correct option.' : isText ? 'Type your answer, then check.' : 'Choose one option.'}</p>
          {!checked ? (
            <Button onClick={recordAndCheck} disabled={(isMulti ? !selected.length : isText ? !shortValue.trim() : !selected.length)}>Check answer <Check size={14} /></Button>
          ) : (
            <Button onClick={next}>{index === questions.length - 1 ? 'Finish quiz' : 'Next question'} <ArrowRight size={14} /></Button>
          )}
        </div>
      </Card>
      <div className="mt-3 flex items-center justify-between text-[0.62rem] faint">
        <span>{answered} answered · saved answers are final</span>
        <span>{config.ranked ? 'Ranked rules apply' : 'Personal practice'}</span>
      </div>

      <Modal open={exitOpen} onClose={() => setExitOpen(false)} title="Leave this quiz?" description="Your answers on this attempt will not be saved if you leave now." size="sm" footer={<><Button variant="ghost" onClick={() => setExitOpen(false)}>Keep going</Button><Button variant="danger" onClick={() => navigate('/learn')}>Leave quiz</Button></>}>
        <p className="text-sm muted">Finishing a quiz gives you mastery evidence, an accuracy record and explanations for every mistake. It takes less than a minute.</p>
      </Modal>
    </div>
  )
}

function PlayIcon() {
  return <ArrowRight size={15} />
}

function typeLabel(type: QuestionType) {
  return type === 'mcq' ? 'Multiple choice' : type === 'multi' ? 'Multiple answer' : type === 'truefalse' ? 'True / false' : type === 'short' ? 'Short answer' : 'Maths'
}

function formatSeconds(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}
