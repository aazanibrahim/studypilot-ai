/**
 * StudyPilot AI — optional secure AI proxy.
 *
 * This tiny server exists so that, if a judge or developer configures an
 * OpenAI-compatible API, the API key never reaches the browser. The frontend
 * only sees /api/ai/health and /api/ai/chat.
 *
 * Run:
 *   $env:AI_API_KEY="..."   (PowerShell)
 *   npm run server
 *   $env:VITE_LIVE_AI="true"; npm run dev
 *
 * Without these variables the app is fully functional using its offline,
 * verified engine. The server does not pretend AI is configured.
 */
import { createServer } from 'node:http'
import { createHash, randomInt, randomBytes, timingSafeEqual } from 'node:crypto'
import nodemailer from 'nodemailer'

const PORT = Number(process.env.PORT || 8787)
const API_KEY = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || ''
const BASE_URL = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '')
const MODEL = process.env.AI_MODEL || 'gpt-4o-mini'

const buckets = new Map()

// ── Email verification ───────────────────────────────────────────────────────
const RESEND_API_KEY = process.env.RESEND_API_KEY || ''
const EMAIL_FROM = process.env.EMAIL_FROM || ''
const RESEND_READY = Boolean(RESEND_API_KEY && EMAIL_FROM)
const SMTP_HOST = process.env.SMTP_HOST || ''
const SMTP_PORT = Number(process.env.SMTP_PORT || 1025)
const SMTP_SECURE = process.env.SMTP_SECURE === 'true'
const SMTP_USER = process.env.SMTP_USER || ''
const SMTP_PASS = process.env.SMTP_PASSWORD || process.env.SMTP_PASS || ''
const SMTP_FROM = process.env.SMTP_FROM || 'StudyPilot <no-reply@studypilot.local>'
const MAIL_INBOX_URL = process.env.MAIL_INBOX_URL || ''
const EMAIL_READY = RESEND_READY || Boolean(SMTP_HOST)
const EMAIL_FROM_ADDRESS = RESEND_READY ? EMAIL_FROM : SMTP_FROM
const EMAIL_PROVIDER = RESEND_READY ? 'resend' : SMTP_HOST ? 'smtp' : null
const EMAIL_CODE_TTL_MS = 10 * 60_000
const EMAIL_RESEND_COOLDOWN_MS = 60_000
const emailCodes = new Map()
const emailSendLimits = new Map()

function normaliseEmail(value) {
  return String(value || '').trim().toLowerCase()
}

function validEmail(email) {
  return email.length >= 5 && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
}

function hashCode(code, salt) {
  return createHash('sha256').update(`${salt}:${code}`).digest('hex')
}

function safeEqual(a, b) {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

function emailAllowed(email) {
  const now = Date.now()
  const limit = emailSendLimits.get(email) || { count: 0, resetAt: now + 15 * 60_000 }
  if (now > limit.resetAt) {
    limit.count = 0
    limit.resetAt = now + 15 * 60_000
  }
  if (limit.count >= 4) return false
  limit.count++
  emailSendLimits.set(email, limit)
  return true
}

async function sendVerificationEmail(email, code, purpose) {
  if (!EMAIL_READY) throw new Error('Email delivery is not configured')
  const label = purpose === 'signin' ? 'sign in' : purpose === 'link' ? 'link your email' : 'finish signing up'
  const subject = `Your StudyPilot code: ${code}`
  const text = `Your StudyPilot verification code is ${code}. Enter it to ${label}. It expires in 10 minutes. If you did not request it, ignore this email.`
  const html = `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px"><h2 style="margin:0 0 8px">StudyPilot verification</h2><p style="color:#555">Enter this code to ${label}:</p><p style="font-size:34px;font-weight:800;letter-spacing:8px;margin:18px 0">${code}</p><p style="color:#777;font-size:13px">The code expires in 10 minutes. If you did not request it, ignore this email.</p></div>`

  if (RESEND_READY) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${RESEND_API_KEY}` },
      body: JSON.stringify({ from: EMAIL_FROM, to: [email], subject, text, html }),
    })
    if (response.ok) return 'resend'
    throw new Error(`Email provider returned ${response.status}`)
  }

  if (SMTP_HOST) {
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE || SMTP_PORT === 465,
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    })
    try {
      await transporter.sendMail({ from: SMTP_FROM, to: email, subject, text, html })
      return 'smtp'
    } finally {
      transporter.close()
    }
  }

  throw new Error('Email delivery is not configured')
}

function rateLimited(ip) {
  const now = Date.now()
  const entry = buckets.get(ip) || { count: 0, reset: now + 60_000 }
  if (now > entry.reset) {
    entry.count = 0
    entry.reset = now + 60_000
  }
  entry.count++
  buckets.set(ip, entry)
  return entry.count > 20
}

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
  })
  res.end(JSON.stringify(body))
}

function readJson(req, maxBytes = 24_000) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > maxBytes) {
        reject(new Error('Request too large'))
        req.destroy()
      } else chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new Error('Invalid JSON'))
      }
    })
    req.on('error', reject)
  })
}

function buildSystemPrompt(context) {
  const c = context || {}
  const mastery = Array.isArray(c.mastery) ? c.mastery.slice(0, 20).map((m) => `${m.topic}: ${m.mastery ?? 'not assessed'}% (${m.evidence} answers)`).join('; ') : 'not supplied'
  const tasks = Array.isArray(c.upcomingTasks) ? c.upcomingTasks.slice(0, 8).map((t) => `${t.title} (${t.type}) due ${t.due}`).join('; ') : 'none'
  const quizzes = Array.isArray(c.recentQuizzes) ? c.recentQuizzes.slice(0, 6).map((q) => `${q.title}: ${q.accuracy}%`).join('; ') : 'none'
  return [
    'You are StudyPilot, a careful study assistant in a fictional hackathon demonstration app.',
    'You help a student plan, understand, retrieve and reflect. Be kind, specific and concise (under 220 words unless asked for a detailed plan).',
    'Use only the provided context for claims about this learner. Never invent grades, mastery scores or deadlines.',
    'If evidence is missing, say it is not assessed yet. Do not call a learner permanently weak; describe evidence as temporary.',
    `Student: ${c.displayName || 'Learner'}, role ${c.role || 'student'}, grade ${c.gradeLevel || 'unknown'}.`,
    `Subjects: ${(c.subjects || []).join(', ') || 'none supplied'}.`,
    `Mastery evidence: ${mastery}.`,
    `Upcoming work: ${tasks}.`,
    `Recent quizzes: ${quizzes}.`,
    `Study minutes recorded: ${c.studyMinutes ?? 0}; streak ${c.streak ?? 0} days; available study minutes today: ${c.availableToday ?? 'not supplied'}.`,
    `Preferences: explanation level ${c.preferences?.explanationLevel || 'grade'}, detail ${c.preferences?.detail || 'medium'}, tone ${c.preferences?.tone || 'encouraging'}.`,
    'Never request passwords, contact details, photographs or sensitive personal data.',
    'Make clear that you can make mistakes and that study content should be checked against notes or a teacher when it matters.',
  ].join('\n')
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`)
  const ip = req.socket.remoteAddress || 'unknown'

  if (req.method === 'GET' && url.pathname === '/api/auth/email/health') {
    return json(res, 200, { configured: EMAIL_READY, provider: EMAIL_PROVIDER, from: EMAIL_READY ? EMAIL_FROM_ADDRESS : null, inboxUrl: EMAIL_PROVIDER === 'smtp' && MAIL_INBOX_URL ? MAIL_INBOX_URL : null })
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/email/request') {
    if (!EMAIL_READY) return json(res, 503, { error: 'Email delivery is not configured on this server. Add SMTP settings or RESEND_API_KEY + EMAIL_FROM.' })
    try {
      const body = await readJson(req, 4_000)
      const email = normaliseEmail(body.email)
      if (!validEmail(email)) return json(res, 400, { error: 'Enter a valid email address.' })
      if (!emailAllowed(email)) return json(res, 429, { error: 'Too many codes for that email. Wait a few minutes and try again.' })
      const previous = emailCodes.get(email)
      if (previous && Date.now() - previous.sentAt < EMAIL_RESEND_COOLDOWN_MS) {
        return json(res, 429, { error: 'A code was just sent. Wait a minute before requesting another.' })
      }
      const purpose = ['signup', 'signin', 'link'].includes(body.purpose) ? body.purpose : 'signup'
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
      const salt = randomBytes(16).toString('hex')
      emailCodes.set(email, {
        hash: hashCode(code, salt),
        salt,
        purpose,
        sentAt: Date.now(),
        expiresAt: Date.now() + EMAIL_CODE_TTL_MS,
        attempts: 0,
      })
      let delivery = 'email'
      try {
        delivery = await sendVerificationEmail(email, code, purpose)
      } catch (err) {
        emailCodes.delete(email)
        console.error('Email delivery failed:', err instanceof Error ? err.message : err)
        return json(res, 502, { error: 'The verification email could not be sent. Check the server email settings.' })
      }
      return json(res, 200, {
        ok: true,
        delivery,
        expiresIn: Math.round(EMAIL_CODE_TTL_MS / 1000),
        ...(delivery === 'smtp' && MAIL_INBOX_URL ? { inboxUrl: MAIL_INBOX_URL } : {}),
      })
    } catch {
      return json(res, 400, { error: 'Invalid request.' })
    }
  }

  if (req.method === 'POST' && url.pathname === '/api/auth/email/verify') {
    try {
      const body = await readJson(req, 4_000)
      const email = normaliseEmail(body.email)
      const code = String(body.code || '').replace(/\D/g, '')
      if (!validEmail(email) || code.length !== 6) return json(res, 400, { error: 'Enter the 6-digit code from the email.' })
      const entry = emailCodes.get(email)
      if (!entry || entry.expiresAt < Date.now()) {
        emailCodes.delete(email)
        return json(res, 400, { error: 'That code has expired. Request a new one.' })
      }
      entry.attempts++
      if (entry.attempts > 6) {
        emailCodes.delete(email)
        return json(res, 429, { error: 'Too many wrong codes. Request a new one.' })
      }
      const matches = safeEqual(entry.hash, hashCode(code, entry.salt))
      if (!matches) return json(res, 400, { error: 'That code is not correct.' })
      emailCodes.delete(email)
      return json(res, 200, { ok: true, email, verifiedAt: new Date().toISOString() })
    } catch {
      return json(res, 400, { error: 'Invalid request.' })
    }
  }

  if (req.method === 'GET' && url.pathname === '/api/ai/health') {
    return json(res, 200, { configured: Boolean(API_KEY), model: API_KEY ? MODEL : null, mode: 'server-proxy', live: Boolean(API_KEY) })
  }

  if (req.method === 'POST' && url.pathname === '/api/ai/chat') {
    if (!API_KEY) {
      return json(res, 503, { error: 'Live AI is not configured on this server. The app will use the offline verified engine.' })
    }
    if (rateLimited(ip)) return json(res, 429, { error: 'Too many AI requests. Please slow down.' })
    try {
      const body = await readJson(req)
      const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2_000) : ''
      if (!message) return json(res, 400, { error: 'A message is required.' })

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 30_000)
      const upstream = await fetch(`${BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: 'system', content: buildSystemPrompt(body.context) },
            { role: 'user', content: message },
          ],
          temperature: 0.4,
          max_tokens: 700,
        }),
        signal: controller.signal,
      }).finally(() => clearTimeout(timeout))

      if (!upstream.ok) {
        const status = upstream.status
        return json(res, 502, { error: upstream.status === 401 || upstream.status === 403 ? 'The AI provider rejected the server API key.' : `The AI provider returned ${status}. The offline engine is still available.` })
      }
      const data = await upstream.json()
      const text = data?.choices?.[0]?.message?.content
      if (typeof text !== 'string' || !text.trim()) return json(res, 502, { error: 'The AI provider returned an empty answer.' })
      return json(res, 200, { text: text.trim(), model: MODEL })
    } catch (err) {
      const aborted = err instanceof Error && err.name === 'AbortError'
      return json(res, 500, { error: aborted ? 'The AI request timed out. Use the offline engine meanwhile.' : 'The AI request failed. Use the offline engine meanwhile.' })
    }
  }

  return json(res, 404, { error: 'Not found' })
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`StudyPilot AI proxy listening on http://127.0.0.1:${PORT}`)
  console.log(API_KEY ? `Live mode configured with ${MODEL}. The key is never sent to the browser.` : 'No AI_API_KEY configured — /api/ai/health reports live mode as disabled.')
  console.log(EMAIL_READY ? `Email verification enabled via ${EMAIL_PROVIDER} (${EMAIL_FROM_ADDRESS}).` : 'Email verification disabled: configure SMTP or RESEND_API_KEY + EMAIL_FROM.')
  if (MAIL_INBOX_URL && EMAIL_PROVIDER === 'smtp') console.log(`Local mail inbox: ${MAIL_INBOX_URL}`)
})
