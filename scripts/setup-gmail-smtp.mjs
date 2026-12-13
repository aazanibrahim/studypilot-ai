/**
 * Configure real Gmail SMTP delivery for StudyPilot.
 *
 * Gmail requires 2-Step Verification and an App Password:
 *   Google Account -> Security -> 2-Step Verification -> App passwords
 *
 * Run: npm run setup:gmail
 * The app password is written only to the git-ignored .env.local and is never printed.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import nodemailer from 'nodemailer'

const ENV_FILE = '.env.local'
const rl = createInterface({ input, output })

function hiddenPrompt(question) {
  return new Promise((resolve) => {
    const stdin = process.stdin
    const stdout = process.stdout
    let value = ''
    stdout.write(question)
    stdin.setRawMode?.(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    const onData = (char) => {
      if (char === '\r' || char === '\n') {
        stdin.setRawMode?.(false)
        stdin.pause()
        stdin.removeListener('data', onData)
        stdout.write('\n')
        resolve(value)
        return
      }
      if (char === '\u0003') {
        stdout.write('\n')
        process.exit(1)
      }
      if (char === '\u007f') {
        if (value.length) {
          value = value.slice(0, -1)
          stdout.write('\b \b')
        }
        return
      }
      value += char
      stdout.write('*')
    }
    stdin.on('data', onData)
  })
}

function updateEnv(updates) {
  const existing = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : ''
  const lines = existing ? existing.split(/\r?\n/) : []
  const seen = new Set()
  const next = lines.map((line) => {
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=/)
    if (match && Object.hasOwn(updates, match[1])) {
      seen.add(match[1])
      return `${match[1]}=${updates[match[1]]}`
    }
    return line
  })
  for (const [key, value] of Object.entries(updates)) {
    if (!seen.has(key)) next.push(`${key}=${value}`)
  }
  writeFileSync(ENV_FILE, `${next.filter((line, index, all) => line || index < all.length - 1).join('\n').replace(/\n{3,}/g, '\n\n')}\n`)
}

async function tryTransport(port, secure, user, pass) {
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port,
    secure,
    auth: { user, pass },
  })
  try {
    await transporter.verify()
    return transporter
  } catch {
    transporter.close()
    return null
  }
}

async function main() {
  const email = (await rl.question('Gmail address: ')).trim().toLowerCase()
  rl.close()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Enter a valid email address.')
  const rawPassword = await hiddenPrompt('Gmail App Password (16 characters, input hidden): ')
  const password = rawPassword.replace(/\s/g, '')
  if (password.length < 16) throw new Error('That does not look like a Google App Password. Create one under Google Account -> Security -> App passwords.')

  console.log('\nChecking Gmail SMTP...')
  let transporter = await tryTransport(587, false, email, password)
  let port = 587
  let secure = false
  if (!transporter) {
    transporter = await tryTransport(465, true, email, password)
    port = 465
    secure = true
  }
  if (!transporter) throw new Error('Gmail rejected the login. Check 2-Step Verification and the App Password.')

  console.log('Sending a test email to the same Gmail address...')
  await transporter.sendMail({
    from: `StudyPilot <${email}>`,
    to: email,
    subject: 'StudyPilot Gmail delivery test',
    text: 'Gmail SMTP is configured. StudyPilot verification emails will now arrive in this inbox.',
    html: '<p><strong>Gmail SMTP is configured.</strong> StudyPilot verification emails will now arrive in this inbox.</p>',
  })
  transporter.close()

  updateEnv({
    SMTP_HOST: 'smtp.gmail.com',
    SMTP_PORT: String(port),
    SMTP_SECURE: String(secure),
    SMTP_USER: email,
    SMTP_PASSWORD: password,
    SMTP_FROM: `"StudyPilot <${email}>"`,
    MAIL_INBOX_URL: '',
  })

  console.log(`\nSaved to ${ENV_FILE}. A test email was sent to ${email}.`)
  console.log('Restart with: npm run dev:live')
}

main()
  .catch((error) => {
    console.error(`\nSetup failed: ${error instanceof Error ? error.message : error}`)
    process.exitCode = 1
  })
  .finally(() => { try { rl.close() } catch { /* already closed */ } })
