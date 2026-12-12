export type FocusTargetKind = 'app' | 'website'

export interface FocusTarget {
  id: string
  label: string
  kind: FocusTargetKind
  /** Websites the StudyPilot Focus Guard extension blocks for this target. */
  domains: string[]
}

/**
 * Parent blocklist. The StudyPilot Focus Guard Chrome extension (see /extension) blocks the
 * listed websites in Chrome until the goal is met. Phone and desktop apps cannot be blocked
 * from a browser; for those the web versions are blocked.
 */
export const FOCUS_TARGETS: FocusTarget[] = [
  { id: 'app:tiktok', domains: ['tiktok.com'], label: 'TikTok', kind: 'app' },
  { id: 'app:instagram', domains: ['instagram.com'], label: 'Instagram', kind: 'app' },
  { id: 'app:snapchat', domains: ['snapchat.com'], label: 'Snapchat', kind: 'app' },
  { id: 'app:discord', domains: ['discord.com'], label: 'Discord', kind: 'app' },
  { id: 'app:roblox', domains: ['roblox.com'], label: 'Roblox', kind: 'app' },
  { id: 'app:minecraft', domains: ['minecraft.net'], label: 'Minecraft', kind: 'app' },
  { id: 'app:netflix', domains: ['netflix.com'], label: 'Netflix', kind: 'app' },
  { id: 'site:youtube.com', domains: ['youtube.com'], label: 'YouTube', kind: 'website' },
  { id: 'site:x.com', domains: ['x.com', 'twitter.com'], label: 'X / Twitter', kind: 'website' },
  { id: 'site:reddit.com', domains: ['reddit.com'], label: 'Reddit', kind: 'website' },
  { id: 'site:twitch.tv', domains: ['twitch.tv'], label: 'Twitch', kind: 'website' },
  { id: 'site:facebook.com', domains: ['facebook.com'], label: 'Facebook', kind: 'website' },
  { id: 'site:coolmathgames.com', domains: ['coolmathgames.com'], label: 'Coolmath Games', kind: 'website' },
  { id: 'site:spotify.com', domains: ['spotify.com'], label: 'Spotify', kind: 'website' },
]

export function focusTargetLabel(id: string): string {
  return FOCUS_TARGETS.find((target) => target.id === id)?.label ?? id.replace(/^(app|site):/, '')
}

export function normaliseWebsite(value: string): string {
  return value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '')
}

/** Websites to block for a list of target ids (catalogue entries and custom `site:` ids). */
export function focusTargetDomains(ids: string[]): string[] {
  const domains = ids.flatMap((id) => {
    const known = FOCUS_TARGETS.find((target) => target.id === id)
    if (known) return known.domains
    return id.startsWith('site:') ? [normaliseWebsite(id.slice(5))] : []
  })
  return Array.from(new Set(domains.filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d))))
}
