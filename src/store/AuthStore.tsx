import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useApp, toast } from './AppStore'
import {
  changePin as changePinPure,
  createAccount,
  findAccount,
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
}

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
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { state, setActiveProfile, finishOnboarding } = useApp()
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

  const value = useMemo<AuthContextValue>(() => ({
    session,
    accounts: accounts.map((a) => ({ profileId: a.profileId, username: a.username, demo: Boolean(a.demo) })),
    signingUp,
    startSignUp: () => setSigningUp(true),
    cancelSignUp: () => setSigningUp(false),
    signIn,
    register,
    signOut,
    changePin,
    usernameFor: (profileId: string) => accounts.find((a) => a.profileId === profileId)?.username,
  }), [session, accounts, signingUp, signIn, register, signOut, changePin])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
