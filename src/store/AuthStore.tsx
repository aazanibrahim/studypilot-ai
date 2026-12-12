import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useApp, toast } from './AppStore'
import {
  changePin as changePinPure,
  createAccount,
  findAccount,
  findByGoogle,
  googleIdHash,
  linkGoogle as linkGooglePure,
  parseGoogleCredential,
  unlinkGoogle as unlinkGooglePure,
  linkEmail as linkEmailPure,
  unlinkEmail as unlinkEmailPure,
  resetPinByEmail,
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
  /** Links a username + PIN to a profile and signs in. Returns an error message or null. */
  register: (profileId: string, username: string, pin: string) => string | null
  signOut: () => void
  changePin: (currentPin: string, nextPin: string) => string | null
  usernameFor: (profileId: string) => string | undefined
  /** Signs in with a Google ID token. Returns an error message or null. */
  signInWithGoogle: (credential: string) => string | null
  /** Links the signed-in account to a Google account. Returns an error message or null. */
  linkGoogle: (credential: string) => string | null
  unlinkGoogle: () => void
  /** Records a verified email on the signed-in account. Call only after the code was verified. */
  linkEmail: (email: string) => string | null
  unlinkEmail: () => void
  /** Sets a new PIN for the account with this verified email and signs in. Call only after the code was verified. */
  resetPinWithEmail: (email: string, nextPin: string) => string | null
  /** Deletes the signed-in account and its study data after checking its PIN. Returns an error message or null. */
  deleteAccount: (pin: string) => string | null
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { state, setActiveProfile, finishOnboarding, deleteProfile } = useApp()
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
      toast(`Signed in as ${result.account.username}.`, 'success')
    }
    return result
  }, [accounts, persistAccounts, startSession, state.profiles])

  const register = useCallback((profileId: string, username: string, pin: string): string | null => {
    const usernameError = validateUsername(username)
    if (usernameError) return usernameError
    const pinError = validatePin(pin)
    if (pinError) return pinError
    const current = loadAccounts()
    if (findAccount(current, username)) return 'That username is already used on this device.'
    if (current.some((a) => a.profileId === profileId)) return 'This profile already has an account.'
    const account = createAccount(profileId, username, pin)
    persistAccounts([...current, account])
    startSession(account)
    return null
  }, [persistAccounts, startSession])

  const signOut = useCallback(() => {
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

  const linkEmail = useCallback((email: string): string | null => {
    if (!session) return 'Sign in first.'
    const { accounts: next, error } = linkEmailPure(loadAccounts(), session.profileId, email)
    if (error) return error
    persistAccounts(next)
    toast('Email verified and linked. You can sign in with it and reset your PIN.', 'success')
    return null
  }, [session, persistAccounts])

  const unlinkEmail = useCallback(() => {
    if (!session) return
    persistAccounts(unlinkEmailPure(loadAccounts(), session.profileId))
    toast('Email removed from this account.', 'info')
  }, [session, persistAccounts])

  const resetPinWithEmail = useCallback((email: string, nextPin: string): string | null => {
    const { accounts: next, account, error } = resetPinByEmail(loadAccounts(), email, nextPin)
    if (error || !account) return error ?? 'PIN could not be reset.'
    if (!state.profiles.some((p) => p.id === account.profileId)) return 'This account’s study data is no longer on this device.'
    persistAccounts(next)
    startSession(account)
    toast(`PIN reset. Signed in as @${account.username}.`, 'success')
    return null
  }, [persistAccounts, startSession, state.profiles])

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
    register,
    signOut,
    changePin,
    usernameFor: (profileId: string) => accounts.find((a) => a.profileId === profileId)?.username,
    signInWithGoogle,
    linkGoogle,
    unlinkGoogle,
    linkEmail,
    unlinkEmail,
    resetPinWithEmail,
    deleteAccount,
  }), [session, accounts, signingUp, signIn, register, signOut, changePin, signInWithGoogle, linkGoogle, unlinkGoogle, linkEmail, unlinkEmail, resetPinWithEmail, deleteAccount])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
