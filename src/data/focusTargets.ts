export type FocusTargetKind = 'app' | 'website'

export interface FocusTarget {
  id: string
  label: string
  kind: FocusTargetKind
}

/** Demonstration blocklist. A web page cannot block other apps system-wide. */
export const FOCUS_TARGETS: FocusTarget[] = [
  { id: 'app:tiktok', label: 'TikTok', kind: 'app' },
  { id: 'app:instagram', label: 'Instagram', kind: 'app' },
  { id: 'app:snapchat', label: 'Snapchat', kind: 'app' },
  { id: 'app:discord', label: 'Discord', kind: 'app' },
  { id: 'app:roblox', label: 'Roblox', kind: 'app' },
  { id: 'app:minecraft', label: 'Minecraft', kind: 'app' },
  { id: 'app:netflix', label: 'Netflix', kind: 'app' },
  { id: 'site:youtube.com', label: 'YouTube', kind: 'website' },
  { id: 'site:x.com', label: 'X / Twitter', kind: 'website' },
  { id: 'site:reddit.com', label: 'Reddit', kind: 'website' },
  { id: 'site:twitch.tv', label: 'Twitch', kind: 'website' },
  { id: 'site:facebook.com', label: 'Facebook', kind: 'website' },
  { id: 'site:coolmathgames.com', label: 'Coolmath Games', kind: 'website' },
  { id: 'site:spotify.com', label: 'Spotify', kind: 'website' },
]

export function focusTargetLabel(id: string): string {
  return FOCUS_TARGETS.find((target) => target.id === id)?.label ?? id.replace(/^(app|site):/, '')
}

export function normaliseWebsite(value: string): string {
  return value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '')
}
