import { useEffect, useRef, useState } from 'react'
import { GOOGLE_CLIENT_ID } from '../store/AuthStore'

// Minimal types for Google Identity Services (https://accounts.google.com/gsi/client).
interface GoogleId {
  initialize: (config: { client_id: string; callback: (response: { credential: string }) => void; auto_select?: boolean; cancel_on_tap_outside?: boolean }) => void
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void
  disableAutoSelect: () => void
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

const SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
let scriptPromise: Promise<void> | null = null

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = SCRIPT_SRC
      script.async = true
      script.defer = true
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        reject(new Error('Could not load Google sign-in. Check the internet connection.'))
      }
      document.head.appendChild(script)
    })
  }
  return scriptPromise
}

export const googleSignInAvailable = Boolean(GOOGLE_CLIENT_ID)

/**
 * Renders Google's own "Sign in with Google" button. Google shows the user who they are signing
 * in as; StudyPilot receives an ID token and keeps only a scrambled account id from it.
 */
export function GoogleSignInButton({ onCredential, text = 'signin_with' }: { onCredential: (credential: string) => void; text?: 'signin_with' | 'continue_with' }) {
  const ref = useRef<HTMLDivElement>(null)
  const callback = useRef(onCredential)
  callback.current = onCredential
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return
    let cancelled = false
    loadGoogleScript()
      .then(() => {
        if (cancelled || !ref.current || !window.google) return
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => callback.current(response.credential),
          auto_select: false,
          cancel_on_tap_outside: true,
        })
        ref.current.innerHTML = ''
        window.google.accounts.id.renderButton(ref.current, {
          type: 'standard',
          theme: document.documentElement.dataset.theme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'pill',
          text,
          width: Math.min(360, ref.current.offsetWidth || 320),
        })
      })
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [text])

  if (!GOOGLE_CLIENT_ID) return null
  return (
    <div>
      <div ref={ref} className="flex min-h-[44px] justify-center" />
      {error ? <p className="mt-1 text-center text-[0.68rem]" style={{ color: 'var(--accent)' }}>{error}</p> : null}
    </div>
  )
}
