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

const server = spawn(
  process.execPath,
  ['--env-file-if-exists=.env.local', 'server/index.mjs'],
  { cwd: root, stdio: 'inherit' },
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
  try { server.kill() } catch { /* ignore */ }
  try { vite.kill() } catch { /* ignore */ }
  process.exit(code)
}

server.on('exit', (code) => {
  if (!stopping) stop(code ?? 1)
})
vite.on('exit', (code) => {
  if (!stopping) stop(code ?? 1)
})
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
