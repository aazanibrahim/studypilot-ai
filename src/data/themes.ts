import type { AppearancePrefs, DesignPack, Role, Stage, ThemeTokens } from '../types'
import { gradeToStage } from '../lib/utils'

const lightBase: ThemeTokens = {
  primary: '#1e6f63',
  primaryContrast: '#ffffff',
  secondary: '#e9a23b',
  accent: '#e46945',
  bg: '#f5f2e9',
  surface: '#fffdf8',
  raised: '#ffffff',
  text: '#171922',
  muted: '#5d6270',
  faint: '#8b8f9b',
  border: '#e4dfd2',
  sidebar: '#efede2',
  sidebarText: '#23262f',
  gradient: 'linear-gradient(135deg, #1e6f63 0%, #2fa38d 55%, #e9a23b 130%)',
  pattern: 'orbit',
}

const darkBase: ThemeTokens = {
  primary: '#4fd6b4',
  primaryContrast: '#06241f',
  secondary: '#f2b64c',
  accent: '#ff8a61',
  bg: '#0d0f16',
  surface: '#151823',
  raised: '#1c2030',
  text: '#f4f1e8',
  muted: '#a8adbb',
  faint: '#737a8c',
  border: '#292f3f',
  sidebar: '#121520',
  sidebarText: '#e8e6dd',
  gradient: 'linear-gradient(135deg, #0f3b36 0%, #1c6b5d 50%, #6e4a12 130%)',
  pattern: 'orbit',
}

interface PresetDef {
  id: string
  name: string
  blurb: string
  light: Partial<ThemeTokens>
  dark: Partial<ThemeTokens>
  swatch: [string, string]
  pack?: DesignPack
}

export const THEME_PRESETS: PresetDef[] = [
  {
    id: 'ocean',
    name: 'Ocean',
    blurb: 'Calm teal, warm paper. The StudyPilot signature.',
    light: {},
    dark: {},
    swatch: ['#1e6f63', '#4fd6b4'],
  },
  {
    id: 'playful',
    name: 'Playful',
    blurb: 'Coral, sunshine and a big smile.',
    light: { primary: '#e85d45', primaryContrast: '#241c18', secondary: '#f5b82e', accent: '#2fa38d', bg: '#fff6e8', surface: '#fffdf7', raised: '#ffffff', border: '#f2ddc4', sidebar: '#ffeed8', text: '#241c18', gradient: 'linear-gradient(135deg, #e85d45, #f5b82e 60%, #2fa38d)' },
    dark: { primary: '#ff8a6f', primaryContrast: '#2a0d07', secondary: '#ffd166', accent: '#47e0c0', bg: '#191014', surface: '#241820', raised: '#2e1f29', border: '#432c38', sidebar: '#20151c', text: '#fff3e8' },
    swatch: ['#e85d45', '#ff8a6f'],
    pack: 'playful',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    blurb: 'Quiet ink, generous space, nothing extra.',
    light: { primary: '#2c2c2a', primaryContrast: '#ffffff', secondary: '#8a8a83', accent: '#5b6cff', bg: '#f6f6f3', surface: '#ffffff', raised: '#ffffff', border: '#e4e4de', sidebar: '#efefeb', text: '#1a1a19', muted: '#65655f', gradient: 'linear-gradient(135deg, #2c2c2a, #76766d)', pattern: 'dots' },
    dark: { primary: '#f2f1ea', primaryContrast: '#111111', secondary: '#a8a8a0', accent: '#8b98ff', bg: '#101110', surface: '#181918', raised: '#202120', border: '#2f302e', sidebar: '#141514', text: '#f3f3ee', muted: '#a3a39b', gradient: 'linear-gradient(135deg, #3b3b38, #1a1a19)', pattern: 'dots' },
    swatch: ['#2c2c2a', '#f2f1ea'],
    pack: 'minimal',
  },
  {
    id: 'professional',
    name: 'Professional',
    blurb: 'Scholarly navy with a brass edge.',
    light: { primary: '#1f3c5c', primaryContrast: '#ffffff', secondary: '#b7863c', accent: '#2b6cb0', bg: '#f3f5f7', surface: '#ffffff', raised: '#ffffff', border: '#dde3e9', sidebar: '#e9eef3', text: '#131c26', muted: '#5b6875', gradient: 'linear-gradient(135deg, #1f3c5c, #2b6cb0 65%, #b7863c)' },
    dark: { primary: '#7fb3e0', primaryContrast: '#0a1c2c', secondary: '#d9ab60', accent: '#6da7d8', bg: '#0c1218', surface: '#131b23', raised: '#1a242e', border: '#26333f', sidebar: '#111820', text: '#edf2f6', muted: '#9aabba', gradient: 'linear-gradient(135deg, #0e2234, #1d4f75)', pattern: 'grid' },
    swatch: ['#1f3c5c', '#7fb3e0'],
    pack: 'professional',
  },
  {
    id: 'futuristic',
    name: 'Futuristic',
    blurb: 'Ion violet and electric mint.',
    light: { primary: '#5b3df5', primaryContrast: '#ffffff', secondary: '#00b7a5', accent: '#ff5fa2', bg: '#f4f2ff', surface: '#fdfcff', raised: '#ffffff', border: '#e1dcfb', sidebar: '#ece8ff', text: '#171331', gradient: 'linear-gradient(135deg, #5b3df5, #00b7a5 60%, #ff5fa2)' },
    dark: { primary: '#9d8cff', primaryContrast: '#120b30', secondary: '#4ff0d9', accent: '#ff7bb5', bg: '#0b0918', surface: '#13102a', raised: '#1a1636', border: '#2b2452', sidebar: '#100d22', text: '#f1eeff', gradient: 'linear-gradient(135deg, #2a1878, #0b6d63 65%, #6c1742)', pattern: 'grid' },
    swatch: ['#5b3df5', '#9d8cff'],
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    blurb: 'Neon magenta, cyan circuitry and midnight.',
    light: { primary: '#c2187a', primaryContrast: '#ffffff', secondary: '#0aa8b7', accent: '#f5b82e', bg: '#fff1fa', surface: '#fffbfd', raised: '#ffffff', border: '#f5d0e7', sidebar: '#ffe6f4', text: '#28101d', muted: '#725566', gradient: 'linear-gradient(135deg, #c2187a, #0aa8b7)' },
    dark: { primary: '#ff4fb0', primaryContrast: '#1b0411', secondary: '#3ff5ff', accent: '#ffe14f', bg: '#0a0810', surface: '#151020', raised: '#1e152c', border: '#37244a', sidebar: '#0f0a17', text: '#fdeeff', muted: '#bfa7cc', gradient: 'linear-gradient(135deg, #5c0a4a, #073e45 60%, #5c3d07)', pattern: 'grid' },
    swatch: ['#c2187a', '#ff4fb0'],
  },
  {
    id: 'forest',
    name: 'Forest',
    blurb: 'Moss, bark and morning light.',
    light: { primary: '#356b3f', primaryContrast: '#ffffff', secondary: '#c08a3e', accent: '#7a9b45', bg: '#f3f4e9', surface: '#fdfcf5', raised: '#ffffff', border: '#dce0c9', sidebar: '#e9ecd9', text: '#1d2418', gradient: 'linear-gradient(135deg, #315e38, #7a9b45 65%, #c08a3e)' },
    dark: { primary: '#8fce82', primaryContrast: '#0d230f', secondary: '#e0b26a', accent: '#b6d97a', bg: '#10150e', surface: '#171d14', raised: '#1f271b', border: '#2e3a28', sidebar: '#141a11', text: '#eff4e7', muted: '#a9b6a0', gradient: 'linear-gradient(135deg, #162d18, #3d5a25)', pattern: 'waves' },
    swatch: ['#356b3f', '#8fce82'],
  },
  {
    id: 'pastel',
    name: 'Pastel',
    blurb: 'Sherbet skies and gentle contrast.',
    light: { primary: '#7b61c9', primaryContrast: '#ffffff', secondary: '#e7a06b', accent: '#e08fb4', bg: '#fbf4fa', surface: '#fffbfe', raised: '#ffffff', border: '#eedcec', sidebar: '#f8eaf5', text: '#2a2135', muted: '#6d5f78', gradient: 'linear-gradient(135deg, #a18be0, #f0b9d1 55%, #f4c98a)' },
    dark: { primary: '#bfa9ff', primaryContrast: '#211738', secondary: '#f4bd8c', accent: '#f3a8c8', bg: '#151019', surface: '#1d1622', raised: '#271d2d', border: '#3a2c40', sidebar: '#19121d', text: '#f9f0fa', muted: '#c0adc7', gradient: 'linear-gradient(135deg, #3b2a4f, #5c2c45)', pattern: 'dots' },
    swatch: ['#7b61c9', '#bfa9ff'],
    pack: 'playful',
  },
  {
    id: 'amoled',
    name: 'AMOLED Black',
    blurb: 'True black for OLED screens. Maximum battery calm.',
    light: { primary: '#1f6f63', primaryContrast: '#ffffff', secondary: '#d79a2b', accent: '#e46945', bg: '#f5f2e9', surface: '#fffdf8', raised: '#ffffff', border: '#e4dfd2', sidebar: '#efede2', gradient: 'linear-gradient(135deg, #1e6f63, #2fa38d)', pattern: 'none' },
    dark: { primary: '#4fe3b8', primaryContrast: '#00120d', secondary: '#ffc24f', accent: '#ff8a61', bg: '#000000', surface: '#050607', raised: '#0c0e10', border: '#202326', sidebar: '#000000', text: '#f4f6f4', muted: '#a0a7a5', faint: '#676e6c', gradient: 'linear-gradient(135deg, #002720, #063c31)', pattern: 'none' },
    swatch: ['#f5f2e9', '#000000'],
  },
  {
    id: 'classic',
    name: 'Classic',
    blurb: 'Cream paper, burgundy ink, old-library energy.',
    light: { primary: '#7d2436', primaryContrast: '#ffffff', secondary: '#b58a4a', accent: '#3f6153', bg: '#f8f1e3', surface: '#fffaf0', raised: '#fffdf7', border: '#e8dcc6', sidebar: '#f1e7d3', text: '#2a211b', gradient: 'linear-gradient(135deg, #7d2436, #b58a4a)', pattern: 'none' },
    dark: { primary: '#e79aa8', primaryContrast: '#2b0810', secondary: '#d6b47a', accent: '#9fc7b5', bg: '#171210', surface: '#201917', raised: '#2a211e', border: '#3b2d28', sidebar: '#1c1513', text: '#f6eee2', muted: '#c0ad9d', gradient: 'linear-gradient(135deg, #35131a, #4f3a22)', pattern: 'none' },
    swatch: ['#7d2436', '#e79aa8'],
  },
  {
    id: 'space',
    name: 'Space',
    blurb: 'Deep indigo, starlight and mission-control clarity.',
    light: { primary: '#33468f', primaryContrast: '#ffffff', secondary: '#c9a227', accent: '#7a5af5', bg: '#f0f2fa', surface: '#fbfbff', raised: '#ffffff', border: '#dde1f1', sidebar: '#e6e9f7', text: '#151a2e', gradient: 'linear-gradient(135deg, #1b2a5e, #4b5fb5 60%, #c9a227)', pattern: 'orbit' },
    dark: { primary: '#9db4ff', primaryContrast: '#0a1233', secondary: '#e3c15a', accent: '#b09cff', bg: '#070a16', surface: '#0e1324', raised: '#151c31', border: '#242e4a', sidebar: '#0a0e1c', text: '#eef1ff', muted: '#a2aecb', gradient: 'linear-gradient(135deg, #101d4a, #263d89 60%, #5a4713)', pattern: 'orbit' },
    swatch: ['#33468f', '#9db4ff'],
  },
  {
    id: 'custom',
    name: 'Custom',
    blurb: 'Make it yours. Start from the current colours.',
    light: { primary: '#6d4fc4', primaryContrast: '#ffffff', secondary: '#d99a54', accent: '#3f9a84', bg: '#f7f4ec', surface: '#fffdf8', raised: '#ffffff', border: '#e3ddd0', sidebar: '#f0ece1', text: '#1c1a22', gradient: 'linear-gradient(135deg, #6d4fc4, #3f9a84 60%, #d99a54)', pattern: 'dots' },
    dark: { primary: '#b9a3ff', primaryContrast: '#191033', secondary: '#e6b878', accent: '#6fd6bb', bg: '#0f0d16', surface: '#181520', raised: '#211d2c', border: '#322b40', sidebar: '#13101b', text: '#f3eff8', gradient: 'linear-gradient(135deg, #33245c, #164a40 65%, #5a3f1c)', pattern: 'dots' },
    swatch: ['#6d4fc4', '#b9a3ff'],
  },
]

export const DEFAULT_FONTS = {
  display: 'Fraunces',
  body: 'DM Sans',
}

export function resolvePack(pack: DesignPack, role: Role, grade?: number): Exclude<DesignPack, 'auto'> {
  if (pack !== 'auto') return pack
  if (role === 'teacher') return 'professional'
  if (role === 'parent') return 'minimal'
  const stage = gradeToStage(grade)
  if (stage === 'junior' || stage === 'explorer') return 'playful'
  if (stage === 'scholar') return 'minimal'
  return 'professional'
}

export function packDefaults(pack: Exclude<DesignPack, 'auto'>): Pick<AppearancePrefs, 'fontDisplay' | 'fontBody' | 'fontScale' | 'radius' | 'shadow' | 'spacing'> {
  switch (pack) {
    case 'playful':
      return { fontDisplay: 'Outfit', fontBody: 'Outfit', fontScale: 1.06, radius: 24, shadow: 'lift', spacing: 'airy' }
    case 'minimal':
      return { fontDisplay: 'DM Sans', fontBody: 'DM Sans', fontScale: 1, radius: 14, shadow: 'soft', spacing: 'comfortable' }
    case 'professional':
      return { fontDisplay: 'Fraunces', fontBody: 'DM Sans', fontScale: 0.96, radius: 12, shadow: 'soft', spacing: 'compact' }
    case 'focus':
      return { fontDisplay: 'DM Sans', fontBody: 'DM Sans', fontScale: 1, radius: 10, shadow: 'none', spacing: 'airy' }
  }
}

export function defaultAppearance(role: Role, grade?: number): AppearancePrefs {
  const pack = resolvePack('auto', role, grade)
  const presetId = role === 'teacher' ? 'professional' : role === 'parent' ? 'minimal' : grade && grade >= 10 ? 'professional' : grade && grade <= 3 ? 'playful' : 'ocean'
  const preset = THEME_PRESETS.find((p) => p.id === presetId) ?? THEME_PRESETS[0]
  return {
    mode: 'system',
    presetId,
    pack: 'auto',
    light: { ...lightBase, ...preset.light },
    dark: { ...darkBase, ...preset.dark },
    ...packDefaults(pack),
    iconStyle: pack === 'playful' ? 'rounded' : 'rounded',
    transparency: 0,
    blur: 0,
    animation: pack === 'playful' ? 1.2 : 1,
    highContrast: false,
    reducedMotion: false,
    gradientEnabled: true,
    backgroundPattern: 'preset',
    backgroundImage: null,
    customThemes: [],
  }
}

export function presetTokens(presetId: string, theme: 'light' | 'dark'): ThemeTokens {
  const preset = THEME_PRESETS.find((p) => p.id === presetId) ?? THEME_PRESETS[0]
  const base = theme === 'light' ? lightBase : darkBase
  return { ...base, ...(theme === 'light' ? preset.light : preset.dark) }
}

export { lightBase as LIGHT_BASE, darkBase as DARK_BASE }
