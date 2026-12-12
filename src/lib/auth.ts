/**
 * Device-local accounts: username + PIN sign-in for StudyPilot profiles.
 *
 * - Accounts are stored in this browser only (localStorage), separate from study data,
 *   so exporting study data never includes PIN hashes.
 * - The PIN is never stored. We keep a random salt and a salted, stretched SHA-256 hash.
 * - After 5 wrong PINs an account is locked for 30 seconds.
 *
 * Limits (stated honestly in the UI): this protects profiles from casual access on a
 * shared device. It is not server authentication, and a 4–6 digit PIN is not a strong secret.
 */

export const ACCOUNTS_KEY = 'studypilot:accounts:v1'
export const SESSION_KEY = 'studypilot:session:v1'
export const MAX_ATTEMPTS = 5
export const LOCK_MS = 30_000
const HASH_ROUNDS = 4000

/** Fictional demo accounts for the seeded profiles. The shared demo PIN is shown on the sign-in screen. */
export const DEMO_PIN = '1234'
export const DEMO_ACCOUNTS: { profileId: string; username: string }[] = [
  { profileId: 'maya', username: 'maya' },
  { profileId: 'leo', username: 'leo' },
  { profileId: 'aisha', username: 'aisha' },
  { profileId: 'rivera', username: 'daniel' },
  { profileId: 'jordan', username: 'jordan' },
]

export interface Account {
  profileId: string
  username: string
  salt: string
  pinHash: string
  createdAt: string
  demo?: boolean
  /** Scrambled Google account id (see googleIdHash). No name, email or photo is ever stored. */
  googleId?: string
  /** Email the user proved they own with a code. Stored only in this browser. */
  email?: string
  emailVerifiedAt?: string
  failedAttempts: number
  lockedUntil: number | null
}

export interface Session {
  profileId: string
  username: string
  signedInAt: string
}

export type SignInResult =
  | { ok: true; account: Account }
  | { ok: false; reason: 'unknown' | 'wrong-pin' | 'locked'; message: string; retryInMs?: number }

// ── SHA-256 (small, dependency-free; works without a secure context) ──────────
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

export function sha256Hex(message: string): string {
  const bytes = new TextEncoder().encode(message)
  const bitLength = bytes.length * 8
  const padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6)
  padded.set(bytes)
  padded[bytes.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, Math.floor(bitLength / 0x100000000))
  view.setUint32(padded.length - 4, bitLength >>> 0)
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const w = new Uint32Array(64)
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let [a, b, c, d, e, f, g, hh] = h
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh
  }
  return Array.from(h, (x) => (x >>> 0).toString(16).padStart(8, '0')).join('')
}

export function hashPin(pin: string, salt: string): string {
  let digest = sha256Hex(`${salt}:${pin}`)
  for (let i = 1; i < HASH_ROUNDS; i++) digest = sha256Hex(`${salt}:${digest}`)
  return digest
}

function randomSalt(): string {
  const bytes = new Uint8Array(16)
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

// ── Validation ───────────────────────────────────────────────────────────────
export function normaliseUsername(raw: string): string {
  return raw.trim().toLowerCase()
}

export function validateUsername(raw: string): string | null {
  const username = normaliseUsername(raw)
  if (username.length < 3 || username.length > 20) return 'Use 3–20 characters.'
  if (!/^[a-z0-9_.]+$/.test(username)) return 'Use only letters, numbers, dots and underscores.'
  return null
}

export function validatePin(pin: string): string | null {
  if (!/^\d{4,6}$/.test(pin)) return 'Use a 4–6 digit PIN.'
  return null
}

// ── Storage ──────────────────────────────────────────────────────────────────
function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function loadAccounts(): Account[] {
  try {
    const raw = storage()?.getItem(ACCOUNTS_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed?.accounts) ? parsed.accounts : []
  } catch {
    return []
  }
}

export function saveAccounts(accounts: Account[]) {
  storage()?.setItem(ACCOUNTS_KEY, JSON.stringify({ version: 1, accounts }))
}

export function loadSession(): Session | null {
  try {
    const raw = storage()?.getItem(SESSION_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return parsed && typeof parsed.profileId === 'string' ? parsed : null
  } catch {
    return null
  }
}

export function saveSession(session: Session | null) {
  if (session) storage()?.setItem(SESSION_KEY, JSON.stringify(session))
  else storage()?.removeItem(SESSION_KEY)
}

// ── Account operations (pure: take and return account lists) ─────────────────
export function createAccount(profileId: string, username: string, pin: string, demo = false): Account {
  const salt = randomSalt()
  return {
    profileId,
    username: normaliseUsername(username),
    salt,
    pinHash: hashPin(pin, salt),
    createdAt: new Date().toISOString(),
    demo,
    failedAttempts: 0,
    lockedUntil: null,
  }
}

/** Adds demo accounts for seeded profiles that exist and have no account yet. */
export function withDemoAccounts(accounts: Account[], profileIds: string[]): Account[] {
  const next = [...accounts]
  for (const demo of DEMO_ACCOUNTS) {
    if (!profileIds.includes(demo.profileId)) continue
    if (next.some((a) => a.profileId === demo.profileId || a.username === demo.username)) continue
    next.push(createAccount(demo.profileId, demo.username, DEMO_PIN, true))
  }
  return next
}

/** Finds an account by username, or by verified email when the input contains "@". */
export function findAccount(accounts: Account[], username: string): Account | undefined {
  const name = normaliseUsername(username)
  if (name.includes('@')) return accounts.find((a) => a.email === normaliseEmail(name))
  return accounts.find((a) => a.username === name)
}

export function verifySignIn(accounts: Account[], username: string, pin: string, now = Date.now()): { accounts: Account[]; result: SignInResult } {
  const account = findAccount(accounts, username)
  if (!account) {
    return { accounts, result: { ok: false, reason: 'unknown', message: username.includes('@') ? 'No account on this device has that email linked.' : 'No account with that username on this device.' } }
  }
  if (account.lockedUntil && account.lockedUntil > now) {
    const retryInMs = account.lockedUntil - now
    return { accounts, result: { ok: false, reason: 'locked', message: `Too many wrong PINs. Try again in ${Math.ceil(retryInMs / 1000)} s.`, retryInMs } }
  }
  if (hashPin(pin, account.salt) !== account.pinHash) {
    const failedAttempts = account.failedAttempts + 1
    const locked = failedAttempts >= MAX_ATTEMPTS
    const updated: Account = { ...account, failedAttempts: locked ? 0 : failedAttempts, lockedUntil: locked ? now + LOCK_MS : null }
    const remaining = MAX_ATTEMPTS - failedAttempts
    return {
      accounts: accounts.map((a) => (a.username === account.username ? updated : a)),
      result: locked
        ? { ok: false as const, reason: 'locked' as const, message: `Too many wrong PINs. Try again in ${LOCK_MS / 1000} s.`, retryInMs: LOCK_MS }
        : { ok: false, reason: 'wrong-pin', message: `Wrong PIN. ${remaining} ${remaining === 1 ? 'try' : 'tries'} left.` },
    }
  }
  const updated: Account = { ...account, failedAttempts: 0, lockedUntil: null }
  return { accounts: accounts.map((a) => (a.username === account.username ? updated : a)), result: { ok: true, account: updated } }
}

export function changePin(accounts: Account[], profileId: string, currentPin: string, nextPin: string): { accounts: Account[]; error: string | null } {
  const account = accounts.find((a) => a.profileId === profileId)
  if (!account) return { accounts, error: 'This profile has no account yet.' }
  if (hashPin(currentPin, account.salt) !== account.pinHash) return { accounts, error: 'Current PIN is wrong.' }
  const pinError = validatePin(nextPin)
  if (pinError) return { accounts, error: pinError }
  const salt = randomSalt()
  const updated: Account = { ...account, salt, pinHash: hashPin(nextPin, salt), demo: false, failedAttempts: 0, lockedUntil: null }
  return { accounts: accounts.map((a) => (a.profileId === profileId ? updated : a)), error: null }
}

// ── Google account linking ───────────────────────────────────────────────────
// Google Identity Services gives the browser a signed ID token (a JWT). We read only its
// "sub" (Google's permanent, anonymous account number), check it was issued for this app and
// is not expired, scramble it, and throw the rest — including name, email and photo — away.
// Limit: without a server the token's signature is not verified, which matches the
// device-local trust level of PIN sign-in.

export const GOOGLE_ISSUERS = ['accounts.google.com', 'https://accounts.google.com']

function decodeBase64Url(part: string): string {
  const base64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')
  const binary = atob(base64)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function parseGoogleCredential(token: string, clientId: string, nowMs = Date.now()): { sub: string } | { error: string } {
  const parts = token.split('.')
  if (parts.length !== 3) return { error: 'Google sign-in returned an unreadable answer.' }
  let payload: { sub?: unknown; aud?: unknown; iss?: unknown; exp?: unknown }
  try {
    payload = JSON.parse(decodeBase64Url(parts[1]))
  } catch {
    return { error: 'Google sign-in returned an unreadable answer.' }
  }
  if (typeof payload.sub !== 'string' || !payload.sub) return { error: 'Google did not return an account id.' }
  if (payload.aud !== clientId) return { error: 'This Google sign-in was made for a different app.' }
  if (typeof payload.iss !== 'string' || !GOOGLE_ISSUERS.includes(payload.iss)) return { error: 'This sign-in did not come from Google.' }
  if (typeof payload.exp !== 'number' || payload.exp * 1000 < nowMs) return { error: 'Google sign-in expired. Try again.' }
  return { sub: payload.sub }
}

export function googleIdHash(sub: string): string {
  return sha256Hex(`studypilot-google:${sub}`)
}

export function findByGoogle(accounts: Account[], googleId: string): Account | undefined {
  return accounts.find((a) => a.googleId === googleId)
}

export function linkGoogle(accounts: Account[], profileId: string, googleId: string): { accounts: Account[]; error: string | null } {
  const owner = findByGoogle(accounts, googleId)
  if (owner && owner.profileId !== profileId) return { accounts, error: `That Google account is already linked to @${owner.username}.` }
  if (!accounts.some((a) => a.profileId === profileId)) return { accounts, error: 'This profile has no account yet.' }
  return { accounts: accounts.map((a) => (a.profileId === profileId ? { ...a, googleId } : a)), error: null }
}

export function unlinkGoogle(accounts: Account[], profileId: string): Account[] {
  return accounts.map((a) => {
    if (a.profileId !== profileId) return a
    const { googleId: _removed, ...rest } = a
    return rest
  })
}

// ── Email linking & PIN reset ────────────────────────────────────────────────
// The StudyPilot server (server/email.mjs) emails a 6-digit code; once the code is verified the
// browser records the email on the account. The email is never sent anywhere else.

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i

export function normaliseEmail(raw: string): string {
  return raw.trim().toLowerCase()
}

export function validateEmail(raw: string): string | null {
  return EMAIL_RE.test(normaliseEmail(raw)) ? null : 'Enter a valid email address.'
}

export function findByEmail(accounts: Account[], email: string): Account | undefined {
  const normalised = normaliseEmail(email)
  return accounts.find((a) => a.email === normalised)
}

export function linkEmail(accounts: Account[], profileId: string, email: string, now = new Date()): { accounts: Account[]; error: string | null } {
  const emailError = validateEmail(email)
  if (emailError) return { accounts, error: emailError }
  const normalised = normaliseEmail(email)
  const owner = findByEmail(accounts, normalised)
  if (owner && owner.profileId !== profileId) return { accounts, error: `That email is already linked to @${owner.username}.` }
  if (!accounts.some((a) => a.profileId === profileId)) return { accounts, error: 'This profile has no account yet.' }
  return {
    accounts: accounts.map((a) => (a.profileId === profileId ? { ...a, email: normalised, emailVerifiedAt: now.toISOString() } : a)),
    error: null,
  }
}

export function unlinkEmail(accounts: Account[], profileId: string): Account[] {
  return accounts.map((a) => {
    if (a.profileId !== profileId) return a
    const { email: _email, emailVerifiedAt: _at, ...rest } = a
    return rest
  })
}

/** Sets a new PIN after the owner proved access to the linked email. Clears any lockout. */
export function resetPinByEmail(accounts: Account[], email: string, nextPin: string): { accounts: Account[]; account: Account | null; error: string | null } {
  const account = findByEmail(accounts, email)
  if (!account) return { accounts, account: null, error: 'No account on this device has that email linked.' }
  const pinError = validatePin(nextPin)
  if (pinError) return { accounts, account: null, error: pinError }
  const salt = randomSalt()
  const updated: Account = { ...account, salt, pinHash: hashPin(nextPin, salt), demo: false, failedAttempts: 0, lockedUntil: null }
  return { accounts: accounts.map((a) => (a.profileId === account.profileId ? updated : a)), account: updated, error: null }
}
