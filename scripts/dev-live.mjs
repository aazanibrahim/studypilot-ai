/**
 * One-command local live-AI development:
 *   npm run dev:live
 *
 * Starts the secure StudyPilot proxy (which loads .env.local) and Vite together.
 * Ollama itself must be running on port 11434 (the Ollama desktop app normally
 * starts it automatically after login).
 */
import { spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const localMail = !process.env.SMTP_HOST && !process.env.RESEND_API_KEY
const smtpHost = localMail ? '127.0.0.1' : process.env.SMTP_HOST
const smtpPort = localMail ? '1025' : process.env.SMTP_PORT || '587'
const smtpFrom = process.env.SMTP_FROM || 'StudyPilot <no-reply@studypilot.local>'
const inboxUrl = localMail ? 'http://127.0.0.1:1080' : process.env.MAIL_INBOX_URL || ''

// Without an external SMTP/Resend setup, start a local MailDev SMTP inbox.
const mail = localMail
  ? spawn(
      process.execPath,
      [join(root, 'node_modules', 'maildev', 'dist', 'bin', 'maildev.js'), '--smtp', '1025', '--ip', '127.0.0.1', '--web', '1080', '--web-ip', '127.0.0.1'],
      { cwd: root, stdio: 'inherit' },
    )
  : null
mail?.on('error', (err) => console.warn('Local mail provider could not start:', err.message))

const server = spawn(
  process.execPath,
  ['--env-file-if-exists=.env.local', 'server/index.mjs'],
  {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      SMTP_HOST: smtpHost,
      SMTP_PORT: smtpPort,
      SMTP_SECURE: process.env.SMTP_SECURE || 'false',
      SMTP_FROM: smtpFrom,
      MAIL_INBOX_URL: inboxUrl,
    },
  },
)

// `npm run dev:lan` passes --lan: Vite then also listens on the home network
// (other devices on the same Wi-Fi). The AI proxy itself stays on this computer.
const lan = process.argv.includes('--lan')
const vite = spawn(
  process.execPath,
  [join('node_modules', 'vite', 'bin', 'vite.js'), '--host', lan ? '0.0.0.0' : '127.0.0.1'],
  { cwd: root, stdio: 'inherit' },
)

let stopping = false
function stop(code = 0) {
  if (stopping) return
  stopping = true
  try { mail?.kill() } catch { /* ignore */ }
  try { server.kill() } catch { /* ignore */ }
  try { vite.kill() } catch { /* ignore */ }
  process.exit(code)
}

server.on('exit', (code) => {
  if (!stopping) stop(code ?? 1)
})
mail?.on('exit', (code) => {
  if (!stopping && code) console.warn('Local mail provider exited; email verification will fail until it starts again.')
})
vite.on('exit', (code) => {
  if (!stopping) stop(code ?? 1)
})
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
