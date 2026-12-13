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
const maildevBin = join(root, 'node_modules', 'maildev', 'dist', 'bin', 'maildev.js')
const smtpHost = process.env.SMTP_HOST || '127.0.0.1'
const smtpPort = process.env.SMTP_PORT || '1025'
const smtpFrom = process.env.SMTP_FROM || 'StudyPilot <no-reply@studypilot.local>'
const inboxUrl = process.env.MAIL_INBOX_URL || 'http://127.0.0.1:1080'

// Local mail provider for development: captures real SMTP messages and serves
// them at the inbox URL. An external SMTP host can replace it via .env.local.
const mail = spawn(
  process.execPath,
  [maildevBin, '--smtp', smtpPort, '--ip', '127.0.0.1', '--web', '1080', '--web-ip', '127.0.0.1'],
  { cwd: root, stdio: 'inherit' },
)
mail.on('error', (err) => console.warn('Local mail provider could not start:', err.message))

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

const vite = spawn(
  process.execPath,
  [join('node_modules', 'vite', 'bin', 'vite.js'), '--host', '127.0.0.1'],
  { cwd: root, stdio: 'inherit' },
)

let stopping = false
function stop(code = 0) {
  if (stopping) return
  stopping = true
  try { mail.kill() } catch { /* ignore */ }
  try { server.kill() } catch { /* ignore */ }
  try { vite.kill() } catch { /* ignore */ }
  process.exit(code)
}

server.on('exit', (code) => {
  if (!stopping) stop(code ?? 1)
})
mail.on('exit', (code) => {
  if (!stopping && code) console.warn('Local mail provider exited; email verification will fail until it starts again.')
})
vite.on('exit', (code) => {
  if (!stopping) stop(code ?? 1)
})
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
