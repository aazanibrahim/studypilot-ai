import { Cloud, CloudOff, RefreshCw } from 'lucide-react'
import { useApp } from '../store/AppStore'
import type { CloudStatus } from '../store/useCloudSync'

/** Plain-language status of live shared data, used by the top-bar badge and Settings. */
export function cloudStatusText(status: CloudStatus): { short: string; long: string } {
  switch (status.mode) {
    case 'off':
      return { short: 'This device only', long: 'Data is saved only in this browser. Cloud sync is not set up for this copy of StudyPilot.' }
    case 'signed-out':
      return { short: 'Cloud: signed out', long: 'Cloud sync is set up but not connected. Sign in again to sync. Changes are saved on this device meanwhile.' }
    case 'connecting':
      return { short: 'Cloud: connecting…', long: 'Connecting to the cloud and downloading the latest shared data.' }
    case 'live':
      return {
        short: 'Cloud: live',
        long: `Live shared data is on: changes upload a moment after you make them, and changes from other devices appear here live. If two people change the same thing at once, the last change wins. Last synced ${new Date(status.lastSyncedAt).toLocaleTimeString()}.`,
      }
    case 'error':
      return { short: 'Cloud: retrying', long: `The cloud could not be reached (${status.message}). Changes are saved on this device and will upload when it reconnects.` }
  }
}

/** Small top-bar badge. Hidden when cloud sync is not set up, so local-only builds look as before. */
export function CloudBadge() {
  const { cloudStatus } = useApp()
  if (cloudStatus.mode === 'off') return null
  const { short, long } = cloudStatusText(cloudStatus)
  const Icon = cloudStatus.mode === 'live' ? Cloud : cloudStatus.mode === 'connecting' ? RefreshCw : CloudOff
  return (
    <span
      className="hidden md:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[0.72rem] font-semibold badge mr-1"
      title={long}
      role="status"
    >
      <Icon size={12} className={cloudStatus.mode === 'connecting' ? 'animate-spin' : undefined} /> {short}
    </span>
  )
}
