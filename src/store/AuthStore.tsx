import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useApp, toast } from './AppStore'
import {
  changePin as changePinPure,
  createAccount,
  findAccount,
  findByEmail,
  findByGoogle,
  googleIdHash,
  linkGoogle as linkGooglePure,
  parseGoogleCredential,
  unlinkGoogle as unlinkGooglePure,
  loadAccounts,
  loadSession,
  saveAccounts,
  saveSession,
  validatePin,
  validateUsername,
  verifySignIn,
  withDemoAccounts,
  type Account,
  type Session,
  type SignInResult,
} from '../lib/auth'
import { normaliseEmail, validateEmail } from '../lib/emailApi'
import { emitSound } from '../lib/sfx'
import { cloudChangePin, cloudConfigured, cloudSignIn, cloudSignOut, deleteDocs, fetchAllDocs } from '../lib/cloud'
import { profileKey } from '../lib/cloudDocs'

/** After a PIN is checked on this device, sign in to the cloud too (creating the cloud login if needed). */
function connectCloud(username: string, pin: string, profileId: string) {
  if (!cloudConfigured) return
  void cloudSignIn(username, pin, { createIfMissing: { profileId } })
    .then((res) => { if (!res.ok) toast(`Cloud sync is off for this account: ${res.message}`, 'info') })
    .catch(() => toast('Could not reach the cloud. Your data is still saved on this device.', 'info'))
}

export interface PublicAccount {
  profileId: string
  username: string
  demo: boolean
  googleLinked: boolean
  email?: string
}

/** Set VITE_GOOGLE_CLIENT_ID in .env.local to turn on "Sign in with Google". */
export const GOOGLE_CLIENT_ID: string = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '').trim()

interface AuthContextValue {
  session: Session | null
  accounts: PublicAccount[]
  /** True while the sign-up (onboarding) flow is open from the sign-in screen. */
  signingUp: boolean
  startSignUp: () => void
  cancelSignUp: () => void
  signIn: (username: string, pin: string) => SignInResult
  /** Cloud sync only: signs in to an account that exists in the cloud but not yet on this device. Returns an error message or null. */
  signInFromCloud: (username: string, pin: string) => Promise<string | null>
  /** Links a username + PIN to a profile and signs in. Returns an error message or null. */
  register: (profileId: string, username: string, pin: string, email?: string) => string | null
  signOut: () => void
  changePin: (currentPin: string, nextPin: string) => string | null
  usernameFor: (profileId: string) => string | undefined
  /** Signs in with a verified email address. Returns an error message or null. */
  signInWithEmail: (email: string) => string | null
  /** Links the signed-in account to a verified email. Returns an error message or null. */
  linkEmail: (email: string) => string | null
  unlinkEmail: () => void
  /** Signs in with a Google ID token. Returns an error message or null. */
  signInWithGoogle: (credential: string) => string | null
  /** Links the signed-in account to a Google account. Returns an error message or null. */
  linkGoogle: (credential: string) => string | null
  unlinkGoogle: () => void
  /** Deletes the signed-in account and its study data after checking its PIN. Returns an error message or null. */
  deleteAccount: (pin: string) => string | null
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { state, setActiveProfile, finishOnboarding, deleteProfile, applyCloudDocs } = useApp()
  const profileIds = state.profiles.map((p) => p.id).join('|')
  const [accounts, setAccounts] = useState<Account[]>(() => {
    const seeded = withDemoAccounts(loadAccounts(), state.profiles.map((p) => p.id))
    saveAccounts(seeded)
    return seeded
  })
  const [session, setSession] = useState<Session | null>(() => loadSession())
  const [signingUp, setSigningUp] = useState(false)

  const persistAccounts = useCallback((next: Account[]) => {
    saveAccounts(next)
    setAccounts(next)
  }, [])

  // Demo data can be reset or imported: re-add demo accounts for seeded profiles that came back.
  useEffect(() => {
    setAccounts((current) => {
      const next = withDemoAccounts(current, profileIds.split('|'))
      if (next.length !== current.length) saveAccounts(next)
      return next
    })
  }, [profileIds])

  // Keep the active profile in step with the signed-in account; sign out if its profile is gone.
  useEffect(() => {
    if (!session) return
    if (!state.profiles.some((p) => p.id === session.profileId)) {
      saveSession(null)
      setSession(null)
      return
    }
    if (state.activeProfileId !== session.profileId) setActiveProfile(session.profileId)
  }, [session, state.profiles, state.activeProfileId, setActiveProfile])

  const startSession = useCallback((account: Account) => {
    const next: Session = { profileId: account.profileId, username: account.username, signedInAt: new Date().toISOString() }
    saveSession(next)
    setSession(next)
    setActiveProfile(account.profileId)
    finishOnboarding()
    setSigningUp(false)
  }, [setActiveProfile, finishOnboarding])

  const signIn = useCallback((username: string, pin: string): SignInResult => {
    const stored = loadAccounts()
    const { accounts: next, result } = verifySignIn(stored.length ? stored : accounts, username, pin)
    persistAccounts(next)
    if (result.ok) {
      if (!state.profiles.some((p) => p.id === result.account.profileId)) {
        return { ok: false, reason: 'unknown', message: 'This account’s study data is no longer on this device.' }
      }
      startSession(result.account)
      emitSound('signIn')
      toast(`Signed in as ${result.account.username}.`, 'success')
      connectCloud(result.account.username, pin, result.account.profileId)
    } else {
      emitSound('error')
    }
    return result
  }, [accounts, persistAccounts, startSession, state.profiles])

  const signInFromCloud = useCallback(async (username: string, pin: string): Promise<string | null> => {
    if (!cloudConfigured) return 'No account with that username on this device.'
    const usernameError = validateUsername(username)
    if (usernameError) return usernameError
    const res = await cloudSignIn(username, pin)
    if (!res.ok) return res.message
    if (!res.profileId) return 'This cloud account is not linked to a StudyPilot profile.'
    const docs = await fetchAllDocs()
    if (!docs[profileKey(res.profileId)]) {
      await cloudSignOut()
      return 'This account’s study data is not in the cloud.'
    }
    applyCloudDocs(docs)
    const current = loadAccounts().filter((a) => a.profileId !== res.profileId && !findAccount([a], username))
    const account = createAccount(res.profileId, username, pin)
    persistAccounts([...current, account])
    startSession(account)
    emitSound('signIn')
    toast(`Signed in as ${account.username} from the cloud.`, 'success')
    return null
  }, [applyCloudDocs, persistAccounts, startSession])

  const register = useCallback((profileId: string, username: string, pin: string, email?: string): string | null => {
    const usernameError = validateUsername(username)
    if (usernameError) return usernameError
    const pinError = validatePin(pin)
    if (pinError) return pinError
    const emailProblem = email ? validateEmail(email) : null
    if (emailProblem) return emailProblem
    const normalizedEmail = email ? normaliseEmail(email) : undefined
    const current = loadAccounts()
    if (findAccount(current, username)) return 'That username is already used on this device.'
    if (normalizedEmail && findByEmail(current, normalizedEmail)) return 'That email is already linked to another account on this device.'
    if (current.some((a) => a.profileId === profileId)) return 'This profile already has an account.'
    const account = createAccount(profileId, username, pin, false, normalizedEmail)
    persistAccounts([...current, account])
    startSession(account)
    connectCloud(account.username, pin, profileId)
    return null
  }, [persistAccounts, startSession])

  const signInWithEmail = useCallback((email: string): string | null => {
    const account = findByEmail(loadAccounts(), normaliseEmail(email))
    if (!account) return 'No StudyPilot account uses that email on this device. Create an account first.'
    if (!state.profiles.some((p) => p.id === account.profileId)) return 'This account’s study data is no longer on this device.'
    startSession(account)
    toast(`Signed in as @${account.username}.`, 'success')
    return null
  }, [startSession, state.profiles])

  const linkEmail = useCallback((email: string): string | null => {
    if (!session) return 'Sign in first.'
    const problem = validateEmail(email)
    if (problem) return problem
    const normalizedEmail = normaliseEmail(email)
    const current = loadAccounts()
    const owner = findByEmail(current, normalizedEmail)
    if (owner && owner.profileId !== session.profileId) return `That email is already linked to @${owner.username}.`
    const next = current.map((a) => a.profileId === session.profileId ? { ...a, email: normalizedEmail, emailVerifiedAt: new Date().toISOString() } : a)
    persistAccounts(next)
    toast('Email verified and linked to this account.', 'success')
    return null
  }, [session, persistAccounts])

  const unlinkEmail = useCallback(() => {
    if (!session) return
    const next = loadAccounts().map((a) => {
      if (a.profileId !== session.profileId) return a
      const { email: _email, emailVerifiedAt: _at, ...rest } = a
      return rest
    })
    persistAccounts(next)
    toast('Email unlinked.', 'info')
  }, [session, persistAccounts])

  const signOut = useCallback(() => {
    void cloudSignOut()
    saveSession(null)
    setSession(null)
    window.location.hash = '#/'
    toast('Signed out.', 'info')
  }, [])

  const changePin = useCallback((currentPin: string, nextPin: string): string | null => {
    if (!session) return 'Sign in first.'
    const { accounts: next, error } = changePinPure(loadAccounts(), session.profileId, currentPin, nextPin)
    if (!error) {
      persistAccounts(next)
      void cloudChangePin(session.username, nextPin)
      toast('PIN changed.', 'success')
    }
    return error
  }, [session, persistAccounts])

  const signInWithGoogle = useCallback((credential: string): string | null => {
    const parsed = parseGoogleCredential(credential, GOOGLE_CLIENT_ID)
    if ('error' in parsed) return parsed.error
    const account = findByGoogle(loadAccounts(), googleIdHash(parsed.sub))
    if (!account) return 'No StudyPilot account is linked to this Google account yet. Sign in with your username and PIN, then link Google in Settings.'
    if (!state.profiles.some((p) => p.id === account.profileId)) return 'This account’s study data is no longer on this device.'
    startSession(account)
    toast(`Signed in with Google as @${account.username}.`, 'success')
    return null
  }, [startSession, state.profiles])

  const linkGoogle = useCallback((credential: string): string | null => {
    if (!session) return 'Sign in first.'
    const parsed = parseGoogleCredential(credential, GOOGLE_CLIENT_ID)
    if ('error' in parsed) return parsed.error
    const { accounts: next, error } = linkGooglePure(loadAccounts(), session.profileId, googleIdHash(parsed.sub))
    if (error) return error
    persistAccounts(next)
    toast('Google account linked. Only a scrambled Google id was saved.', 'success')
    return null
  }, [session, persistAccounts])

  const unlinkGoogle = useCallback(() => {
    if (!session) return
    persistAccounts(unlinkGooglePure(loadAccounts(), session.profileId))
    toast('Google account unlinked.', 'info')
  }, [session, persistAccounts])

  const deleteAccount = useCallback((pin: string): string | null => {
    if (!session) return 'Sign in first.'
    const stored = loadAccounts()
    const { accounts: checked, result } = verifySignIn(stored, session.username, pin)
    if (!result.ok) {
      persistAccounts(checked)
      return result.message
    }
    const error = deleteProfile(session.profileId)
    if (error) return error
    persistAccounts(checked.filter((a) => a.profileId !== session.profileId))
    void deleteDocs([profileKey(session.profileId)]).catch(() => undefined).finally(() => { void cloudSignOut() })
    saveSession(null)
    setSession(null)
    window.location.hash = '#/'
    toast(`Account @${session.username} and its study data were deleted from this device.`, 'success')
    return null
  }, [session, persistAccounts, deleteProfile])

  const value = useMemo<AuthContextValue>(() => ({
    session,
    accounts: accounts.map((a) => ({ profileId: a.profileId, username: a.username, demo: Boolean(a.demo), googleLinked: Boolean(a.googleId), email: a.email })),
    signingUp,
    startSignUp: () => setSigningUp(true),
    cancelSignUp: () => setSigningUp(false),
    signIn,
    signInFromCloud,
    register,
    signOut,
    changePin,
    usernameFor: (profileId: string) => accounts.find((a) => a.profileId === profileId)?.username,
    signInWithEmail,
    linkEmail,
    unlinkEmail,
    signInWithGoogle,
    linkGoogle,
    unlinkGoogle,
    deleteAccount,
  }), [session, accounts, signingUp, signIn, signInFromCloud, register, signOut, changePin, signInWithEmail, linkEmail, unlinkEmail, signInWithGoogle, linkGoogle, unlinkGoogle, deleteAccount])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
