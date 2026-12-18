/**
 * Live shared data through Supabase (optional; see lib/cloud.ts).
 *
 * While someone is signed in to the cloud:
 *  1. On connect, the space's documents are downloaded and laid over the local copy (cloud wins);
 *     local documents the cloud does not have yet are uploaded.
 *  2. Local changes are uploaded ~0.7 s after they stop, one document at a time (only the ones that changed).
 *  3. Changes from other devices arrive live and are applied straight away.
 * The last change to a document wins. The local copy keeps working offline and catches up on reconnect.
 */
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { AppState } from '../types'
import { normaliseState } from '../lib/storage'
import { applyDocs, diffDocs, fingerprint, splitState, type CloudDocs } from '../lib/cloudDocs'
import { cloud, cloudConfigured, deleteDocs, fetchAllDocs, fetchDoc, subscribeDocs, upsertDocs } from '../lib/cloud'

export type CloudStatus =
  | { mode: 'off' }
  | { mode: 'signed-out' }
  | { mode: 'connecting' }
  | { mode: 'live'; lastSyncedAt: string }
  | { mode: 'error'; message: string }

const PUSH_DELAY_MS = 700
const RETRY_MS = 10_000

export function useCloudSync(state: AppState, setState: Dispatch<SetStateAction<AppState>>) {
  const [status, setStatus] = useState<CloudStatus>(cloudConfigured ? { mode: 'signed-out' } : { mode: 'off' })
  const [userId, setUserId] = useState<string | null>(null)
  const [retryTick, setRetryTick] = useState(0)
  const synced = useRef<Record<string, string>>({})
  const ready = useRef(false)
  const stateRef = useRef(state)
  stateRef.current = state

  // Follow the cloud sign-in.
  useEffect(() => {
    const sb = cloud()
    if (!sb) return
    void sb.auth.getSession().then(({ data }) => setUserId(data.session?.user.id ?? null))
    const { data } = sb.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  /** Lays cloud documents over local state and remembers them as already in sync. */
  const applyRemote = useCallback((docs: CloudDocs, removed: string[]) => {
    setState((prev) => {
      const next = normaliseState(applyDocs(prev, docs, removed))
      const now = fingerprint(splitState(next))
      for (const key of Object.keys(docs)) if (now[key] !== undefined) synced.current[key] = now[key]
      for (const key of removed) delete synced.current[key]
      return next
    })
  }, [setState])

  // Connect: download everything, then listen for other devices' changes.
  useEffect(() => {
    ready.current = false
    if (!userId) {
      setStatus(cloudConfigured ? { mode: 'signed-out' } : { mode: 'off' })
      return
    }
    let cancelled = false
    setStatus({ mode: 'connecting' })
    void (async () => {
      try {
        const remote = await fetchAllDocs()
        if (cancelled) return
        synced.current = {}
        if (Object.keys(remote).length) applyRemote(remote, [])
        ready.current = true
        setStatus({ mode: 'live', lastSyncedAt: new Date().toISOString() })
        setRetryTick((t) => t + 1) // upload anything the cloud does not have yet
      } catch (err) {
        if (!cancelled) setStatus({ mode: 'error', message: err instanceof Error ? err.message : 'Could not reach the cloud.' })
      }
    })()
    const unsubscribe = subscribeDocs((key, kind, fromThisTab) => {
      if (fromThisTab || !ready.current) return
      if (kind === 'delete') {
        applyRemote({}, [key])
        return
      }
      // Fetch the row instead of trusting the live message, which Supabase may cut short for big rows.
      void fetchDoc(key)
        .then((row) => {
          if (row.found) applyRemote({ [key]: row.data }, [])
          else applyRemote({}, [key])
          setStatus({ mode: 'live', lastSyncedAt: new Date().toISOString() })
        })
        .catch(() => undefined)
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [userId, applyRemote])

  // Upload local changes, one changed document at a time.
  useEffect(() => {
    if (!userId || !ready.current) return
    const timer = window.setTimeout(async () => {
      const docs = splitState(stateRef.current)
      const current = fingerprint(docs)
      const { changed, removed } = diffDocs(current, synced.current)
      if (!changed.length && !removed.length) return
      try {
        await upsertDocs(Object.fromEntries(changed.map((key) => [key, docs[key]])))
        await deleteDocs(removed)
        for (const key of changed) synced.current[key] = current[key]
        for (const key of removed) delete synced.current[key]
        setStatus({ mode: 'live', lastSyncedAt: new Date().toISOString() })
      } catch (err) {
        setStatus({ mode: 'error', message: err instanceof Error ? err.message : 'Upload failed.' })
        window.setTimeout(() => setRetryTick((t) => t + 1), RETRY_MS)
      }
    }, PUSH_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [state, userId, retryTick])

  /** Used by cloud sign-in on a new device: lay a full download over local data straight away. */
  const applyCloudDocs = useCallback((docs: CloudDocs) => applyRemote(docs, []), [applyRemote])

  return { cloudStatus: status, applyCloudDocs }
}
