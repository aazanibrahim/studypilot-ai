/**
 * StudyPilot AI — email verification codes (optional).
 *
 * Sends a 6-digit code so a user can prove they own an email address, then link it to their
 * account or reset a forgotten PIN. Codes are kept in memory only (hashed, 10-minute expiry,
 * 5 tries). Accounts themselves still live in the browser; this server stores no accounts.
 *
 * Gmail setup (.env.local):
 *   SMTP_USER=yourname@gmail.com
 *   SMTP_PASS=<16-character Google app password>   (Google Account → Security → App passwords)
 *   SMTP_FROM="StudyPilot <yourname@gmail.com>"    (optional)
 *   SMTP_HOST=smtp.gmail.com  SMTP_PORT=465        (defaults)
 *
 * Without SMTP settings the server runs in "local mode": the code is printed in this terminal and
 * returned to the page so the flow can be demonstrated offline. Local mode says so in the UI.
 */
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import nodemailer from 'nodemailer'

const SMTP_USER = process.env.SMTP_USER || ''
const SMTP_PASS = (process.env.SMTP_PASS || '').replace(/\s+/g, '')
const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com'
const SMTP_PORT = Number(process.env.SMTP_PORT || 465)
const SMTP_FROM = process.env.SMTP_FROM || (SMTP_USER ? `StudyPilot <${SMTP_USER}>` : '')
export const EMAIL_CONFIGURED = Boolean(SMTP_USER && SMTP_PASS)

const CODE_TTL_MS = 10 * 60_000
const MAX_TRIES = 5
const RESEND_GAP_MS = 60_000
const PER_EMAIL_PER_HOUR = 5
const PER_IP_PER_HOUR = 20
const PURPOSES = ['link', 'reset']
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i

const pepper = randomBytes(16).toString('hex')
/** email → { codeHash, purpose, expires, tries, sentAt[] } */
const codes = new Map()
/** ip → sentAt[] */
const ipSends = new Map()

const transport = EMAIL_CONFIGURED
  ? nodemailer.createTransport({ host: SMTP_HOST, port: SMTP_PORT, secure: SMTP_PORT === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } })
  : null

const hash = (email, code) => createHash('sha256').update(`${pepper}:${email}:${code}`).digest()
const recent = (times, now) => times.filter((t) => now - t < 3_600_000)

export function normaliseEmail(raw) {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : ''
}

export function emailHealth() {
  return { configured: EMAIL_CONFIGURED, mode: EMAIL_CONFIGURED ? 'smtp' : 'local' }
}

export async function sendCode(body, ip, now = Date.now()) {
  const email = normaliseEmail(body?.email)
  const purpose = PURPOSES.includes(body?.purpose) ? body.purpose : null
  if (!EMAIL_RE.test(email)) return [400, { error: 'Enter a valid email address.' }]
  if (!purpose) return [400, { error: 'Unknown request.' }]

  const ipTimes = recent(ipSends.get(ip) || [], now)
  if (ipTimes.length >= PER_IP_PER_HOUR) return [429, { error: 'Too many codes requested. Try again later.' }]
  const entry = codes.get(email)
  const sentAt = recent(entry?.sentAt || [], now)
  if (sentAt.length && now - sentAt[sentAt.length - 1] < RESEND_GAP_MS) {
    return [429, { error: 'A code was just sent. Wait a minute before asking for another.' }]
  }
  if (sentAt.length >= PER_EMAIL_PER_HOUR) return [429, { error: 'Too many codes for this address. Try again in an hour.' }]

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  codes.set(email, { codeHash: hash(email, code), purpose, expires: now + CODE_TTL_MS, tries: 0, sentAt: [...sentAt, now] })
  ipSends.set(ip, [...ipTimes, now])

  const subject = purpose === 'reset' ? 'Your StudyPilot PIN reset code' : 'Your StudyPilot verification code'
  const action = purpose === 'reset' ? 'reset your StudyPilot PIN' : 'link this email to your StudyPilot account'

  if (!transport) {
    console.log(`[email · local mode] ${purpose} code for ${email}: ${code} (expires in 10 minutes)`)
    return [200, { sent: false, mode: 'local', devCode: code }]
  }
  try {
    await transport.sendMail({
      from: SMTP_FROM,
      to: email,
      subject,
      text: `Your code is ${code}\n\nUse it to ${action}. It expires in 10 minutes.\n\nIf you did not ask for this, you can ignore this email.`,
      html: `<p>Your code is</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">${code}</p><p>Use it to ${action}. It expires in 10 minutes.</p><p style="color:#666">If you did not ask for this, you can ignore this email.</p>`,
    })
    return [200, { sent: true, mode: 'smtp' }]
  } catch (err) {
    codes.delete(email)
    console.error('[email] send failed:', err instanceof Error ? err.message : err)
    return [502, { error: 'The email could not be sent. Check the SMTP settings in .env.local.' }]
  }
}

export function verifyCode(body, now = Date.now()) {
  const email = normaliseEmail(body?.email)
  const code = typeof body?.code === 'string' ? body.code.replace(/\D/g, '') : ''
  const purpose = body?.purpose
  const entry = codes.get(email)
  if (!entry || entry.purpose !== purpose) return [400, { error: 'Ask for a new code first.' }]
  if (now > entry.expires) {
    codes.delete(email)
    return [400, { error: 'That code has expired. Ask for a new one.' }]
  }
  if (code.length !== 6) return [400, { error: 'Enter the 6-digit code.' }]
  entry.tries += 1
  const ok = timingSafeEqual(entry.codeHash, hash(email, code))
  if (!ok) {
    if (entry.tries >= MAX_TRIES) {
      codes.delete(email)
      return [400, { error: 'Too many wrong codes. Ask for a new one.' }]
    }
    return [400, { error: `Wrong code. ${MAX_TRIES - entry.tries} ${MAX_TRIES - entry.tries === 1 ? 'try' : 'tries'} left.` }]
  }
  codes.delete(email)
  return [200, { verified: true, email }]
}

/** Test hook: clears all codes and rate limits. */
export function _resetEmailState() {
  codes.clear()
  ipSends.clear()
}
