import type { CharacterLook, CommunityStudent, PlayerShop } from '../types'
import { AVATARS } from './avatars'

export type ShopItemKind = 'avatar' | 'customAvatar' | 'character' | 'base' | 'hat' | 'accessory' | 'background' | 'gallery'

export interface ShopItem {
  id: string
  name: string
  description: string
  price: number
  kind: ShopItemKind
  color?: string
  assetId?: string
}

export const FREE_AVATARS = ['fox', 'rocket', 'owl', 'panda', 'turtle', 'bee', 'whale']

export const CHARACTER_BASES = [
  { id: 'explorer', name: 'Explorer', price: 0, color: '#2fa38d' },
  { id: 'scientist', name: 'Scientist', price: 120, color: '#5b9be0' },
  { id: 'artist', name: 'Artist', price: 140, color: '#e46945' },
  { id: 'athlete', name: 'Athlete', price: 120, color: '#e9a23b' },
  { id: 'wizard', name: 'Wizard', price: 220, color: '#7a5af5' },
  { id: 'astronaut', name: 'Astronaut', price: 260, color: '#5476c9' },
  { id: 'chef', name: 'Chef', price: 130, color: '#d8574a' },
  { id: 'musician', name: 'Musician', price: 150, color: '#8a5bd6' },
  { id: 'detective', name: 'Detective', price: 160, color: '#a9835c' },
  { id: 'knight', name: 'Knight', price: 240, color: '#9aa6b8' },
  { id: 'pirate', name: 'Pirate', price: 180, color: '#c44f4f' },
  { id: 'ninja', name: 'Ninja', price: 200, color: '#4a5878' },
  { id: 'doctor', name: 'Doctor', price: 170, color: '#2f9e8f' },
  { id: 'viking', name: 'Viking', price: 210, color: '#b07a43' },
]

export const CHARACTER_HATS = [
  { id: 'none', name: 'No hat', price: 0 },
  { id: 'cap', name: 'Baseball cap', price: 60 },
  { id: 'graduate', name: 'Graduation cap', price: 120 },
  { id: 'wizardhat', name: 'Wizard hat', price: 150 },
  { id: 'headphones', name: 'Headphones', price: 80 },
  { id: 'crown', name: 'Crown', price: 180 },
  { id: 'beanie', name: 'Beanie', price: 60 },
  { id: 'cowboy', name: 'Cowboy hat', price: 140 },
  { id: 'party', name: 'Party hat', price: 70 },
  { id: 'beret', name: 'Beret', price: 90 },
  { id: 'knighthelm', name: 'Knight helmet', price: 220 },
  { id: 'astrohelmet', name: 'Astronaut helmet', price: 240 },
  { id: 'piratehat', name: 'Pirate hat', price: 150 },
  { id: 'flowercrown', name: 'Flower crown', price: 100 },
  { id: 'tophat', name: 'Top hat', price: 130 },
]

export const CHARACTER_ACCESSORIES = [
  { id: 'none', name: 'No prop', price: 0 },
  { id: 'glasses', name: 'Glasses', price: 70 },
  { id: 'backpack', name: 'Backpack', price: 90 },
  { id: 'book', name: 'Study book', price: 60 },
  { id: 'potion', name: 'Potion', price: 120 },
  { id: 'mic', name: 'Microphone', price: 80 },
  { id: 'sword', name: 'Sword', price: 140 },
  { id: 'laptop', name: 'Laptop', price: 180 },
  { id: 'camera', name: 'Camera', price: 120 },
  { id: 'paintbrush', name: 'Paintbrush', price: 70 },
  { id: 'basketball', name: 'Basketball', price: 90 },
  { id: 'guitar', name: 'Guitar', price: 220 },
  { id: 'shield', name: 'Shield', price: 180 },
  { id: 'rocket', name: 'Rocket pack', price: 260 },
  { id: 'telescope', name: 'Telescope', price: 160 },
  { id: 'skateboard', name: 'Skateboard', price: 140 },
  { id: 'violin', name: 'Violin', price: 200 },
  { id: 'chefpan', name: 'Chef pan', price: 80 },
  { id: 'nunchucks', name: 'Nunchucks', price: 120 },
  { id: 'axe', name: 'Battle axe', price: 170 },
]

export const CHARACTER_BACKGROUNDS = [
  { id: 'studio', name: 'Studio', price: 0, gradient: 'linear-gradient(145deg, #dfeae1, #f4eadb)' },
  { id: 'sunrise', name: 'Sunrise', price: 70, gradient: 'linear-gradient(145deg, #ff9a76, #ffd56b 60%, #ffedc2)' },
  { id: 'space', name: 'Space', price: 150, gradient: 'linear-gradient(145deg, #101b42, #28345e 55%, #5b4a8b)' },
  { id: 'forest', name: 'Forest', price: 90, gradient: 'linear-gradient(145deg, #17301f, #2f5d3d 60%, #7c9b5a)' },
  { id: 'ocean', name: 'Ocean', price: 90, gradient: 'linear-gradient(145deg, #0c3b4a, #1e7488 58%, #89d6d6)' },
  { id: 'neon', name: 'Neon', price: 130, gradient: 'linear-gradient(145deg, #120020, #4d0e61 55%, #0e6068)' },
  { id: 'library', name: 'Library', price: 100, gradient: 'linear-gradient(145deg, #3c2418, #6b4a2e 55%, #c19460)' },
  { id: 'classroom', name: 'Classroom', price: 100, gradient: 'linear-gradient(145deg, #1e4034, #3b6653 55%, #a9c69a)' },
  { id: 'mountains', name: 'Mountains', price: 120, gradient: 'linear-gradient(145deg, #203a5f, #5b8ab0 55%, #d8e6e8)' },
  { id: 'city', name: 'City dusk', price: 110, gradient: 'linear-gradient(145deg, #1a1630, #4b2a5f 55%, #d77a5f)' },
  { id: 'aurora', name: 'Aurora', price: 160, gradient: 'linear-gradient(145deg, #061a24, #0d4d5c 55%, #59c3a2)' },
  { id: 'castle', name: 'Castle hall', price: 130, gradient: 'linear-gradient(145deg, #2a2739, #54506e 55%, #b9a58a)' },
  { id: 'moon', name: 'Moon base', price: 170, gradient: 'linear-gradient(145deg, #0b1024, #262b52 55%, #9ea9c9)' },
  { id: 'dojo', name: 'Dojo', price: 90, gradient: 'linear-gradient(145deg, #3a2119, #6f412b 55%, #d3a36d)' },
  { id: 'harbor', name: 'Harbor', price: 110, gradient: 'linear-gradient(145deg, #0b2f42, #1d6076 55%, #e3b26d)' },
  { id: 'concert', name: 'Concert', price: 150, gradient: 'linear-gradient(145deg, #17002a, #4a1259 50%, #13a0a8)' },
]

const AVATAR_PRICES: Record<string, number> = {
  octopus: 110,
  lion: 120,
  penguin: 120,
  unicorn: 160,
  butterfly: 100,
  dragon: 260,
  robot: 200,
  alien: 180,
  wizard: 220,
  cat: 90,
  frog: 90,
  ghost: 150,
}

function avatarItem(id: string): ShopItem | null {
  const avatar = AVATARS.find((a) => a.id === id)
  if (!avatar || FREE_AVATARS.includes(id)) return null
  return {
    id: `avatar:${id}`,
    name: `${avatar.name} profile picture`,
    description: 'Buy once, use any time on this profile.',
    price: AVATAR_PRICES[id] ?? 120,
    kind: 'avatar',
    color: avatar.color,
    assetId: id,
  }
}

export const SHOP_ITEMS: ShopItem[] = [
  ...Object.keys(AVATAR_PRICES).map(avatarItem).filter((item): item is ShopItem => Boolean(item)),
  { id: 'custom_avatar', name: 'Custom portrait', description: 'Unlock a custom profile picture you can upload and reuse.', price: 320, kind: 'customAvatar', color: '#9a6bd8' },
  { id: 'character_unlock', name: 'Character creator', description: 'Unlock your own 2D study character and start customising it.', price: 450, kind: 'character', color: '#2fa38d' },
  { id: 'gallery_pass', name: 'Character gallery pass', description: 'View the characters created by other demonstration students.', price: 300, kind: 'gallery', color: '#7a5af5' },
  ...CHARACTER_BASES.filter((b) => b.price > 0).map((b): ShopItem => ({ id: `base_${b.id}`, name: `${b.name} character`, description: 'A new base character look.', price: b.price, kind: 'base', color: b.color, assetId: b.id })),
  ...CHARACTER_HATS.filter((h) => h.price > 0).map((h): ShopItem => ({ id: `hat_${h.id}`, name: h.name, description: 'A wearable hat for your character.', price: h.price, kind: 'hat', assetId: h.id })),
  ...CHARACTER_ACCESSORIES.filter((a) => a.price > 0).map((a): ShopItem => ({ id: `accessory_${a.id}`, name: a.name, description: 'A prop your character can carry.', price: a.price, kind: 'accessory', assetId: a.id })),
  ...CHARACTER_BACKGROUNDS.filter((b) => b.price > 0).map((b): ShopItem => ({ id: `background_${b.id}`, name: `${b.name} background`, description: 'A scene behind your character.', price: b.price, kind: 'background', assetId: b.id })),
]

export function shopItem(id: string) {
  return SHOP_ITEMS.find((item) => item.id === id)
}

export interface CharacterSet {
  id: string
  name: string
  description: string
  look: CharacterLook
  items: string[]
}

/** Coordinated looks covering every paid outfit, hat, prop and background. */
export const CHARACTER_SETS: CharacterSet[] = [
  {
    id: 'scholar', name: 'Scholar', description: 'Lab coat, graduation cap, book and a quiet library.',
    look: { name: 'Scholar', baseId: 'scientist', hatId: 'graduate', accessoryId: 'book', backgroundId: 'library', accentColor: '#5b9be0', skinColor: '#d9a273', hairColor: '#2f2a2a', outfitColor: '#eef2f7' },
    items: ['base_scientist', 'hat_graduate', 'accessory_book', 'background_library'],
  },
  {
    id: 'trailblazer', name: 'Trailblazer', description: 'Beanie, backpack and a mountain trail.',
    look: { name: 'Trailblazer', baseId: 'explorer', hatId: 'beanie', accessoryId: 'backpack', backgroundId: 'mountains', accentColor: '#2fa38d', skinColor: '#f0c39c', hairColor: '#5a3a24', outfitColor: '#3f7f5c' },
    items: ['hat_beanie', 'accessory_backpack', 'background_mountains'],
  },
  {
    id: 'arcane', name: 'Arcane', description: 'Wizard robe, pointed hat, potion and an aurora sky.',
    look: { name: 'Arcane', baseId: 'wizard', hatId: 'wizardhat', accessoryId: 'potion', backgroundId: 'aurora', accentColor: '#7a5af5', skinColor: '#e6c2a4', hairColor: '#e3e0ef', outfitColor: '#7052c4' },
    items: ['base_wizard', 'hat_wizardhat', 'accessory_potion', 'background_aurora'],
  },
  {
    id: 'atelier', name: 'Atelier', description: 'Beret, paintbrush and a bright studio.',
    look: { name: 'Atelier', baseId: 'artist', hatId: 'beret', accessoryId: 'paintbrush', backgroundId: 'studio', accentColor: '#e46945', skinColor: '#f3cba5', hairColor: '#8a5428', outfitColor: '#e46945' },
    items: ['base_artist', 'hat_beret', 'accessory_paintbrush'],
  },
  {
    id: 'coastal', name: 'Coastal athlete', description: 'Cap, basketball and an ocean backdrop.',
    look: { name: 'Coastal athlete', baseId: 'athlete', hatId: 'cap', accessoryId: 'basketball', backgroundId: 'ocean', accentColor: '#e9a23b', skinColor: '#b97b4f', hairColor: '#2d2622', outfitColor: '#e9a23b' },
    items: ['base_athlete', 'hat_cap', 'accessory_basketball', 'background_ocean'],
  },
  {
    id: 'stage', name: 'Stage', description: 'Beanie, guitar and neon city lights.',
    look: { name: 'Stage', baseId: 'musician', hatId: 'beanie', accessoryId: 'guitar', backgroundId: 'neon', accentColor: '#8a5bd6', skinColor: '#b97b4f', hairColor: '#1f1a1a', outfitColor: '#3d2f56' },
    items: ['base_musician', 'hat_beanie', 'accessory_guitar', 'background_neon'],
  },
  {
    id: 'casefile', name: 'Case file', description: 'Cowboy hat, camera and a city dusk stakeout.',
    look: { name: 'Case file', baseId: 'detective', hatId: 'cowboy', accessoryId: 'camera', backgroundId: 'city', accentColor: '#a9835c', skinColor: '#f0c39c', hairColor: '#3b2a1e', outfitColor: '#a9835c' },
    items: ['base_detective', 'hat_cowboy', 'accessory_camera', 'background_city'],
  },
  {
    id: 'paladin', name: 'Paladin', description: 'Crown, sword and mountain armour.',
    look: { name: 'Paladin', baseId: 'knight', hatId: 'crown', accessoryId: 'sword', backgroundId: 'mountains', accentColor: '#9aa6b8', skinColor: '#e6c2a4', hairColor: '#6b4a2f', outfitColor: '#aab4c3' },
    items: ['base_knight', 'hat_crown', 'accessory_sword', 'background_mountains'],
  },
  {
    id: 'sunrisechef', name: 'Sunrise chef', description: 'Party hat, recipe book and a warm morning classroom.',
    look: { name: 'Sunrise chef', baseId: 'chef', hatId: 'party', accessoryId: 'book', backgroundId: 'sunrise', accentColor: '#d8574a', skinColor: '#d9a273', hairColor: '#3d2b1f', outfitColor: '#f7f7f2' },
    items: ['base_chef', 'hat_party', 'accessory_book', 'background_sunrise'],
  },
  {
    id: 'orbit', name: 'Orbit', description: 'Headphones, backpack and a view of space.',
    look: { name: 'Orbit', baseId: 'astronaut', hatId: 'headphones', accessoryId: 'backpack', backgroundId: 'space', accentColor: '#5476c9', skinColor: '#f0c39c', hairColor: '#3a2f2a', outfitColor: '#e3e9f1' },
    items: ['base_astronaut', 'hat_headphones', 'accessory_backpack', 'background_space'],
  },
  {
    id: 'broadcast', name: 'Broadcast', description: 'Headphones, microphone and a night-city studio.',
    look: { name: 'Broadcast', baseId: 'artist', hatId: 'headphones', accessoryId: 'mic', backgroundId: 'city', accentColor: '#e46945', skinColor: '#f3cba5', hairColor: '#8a5428', outfitColor: '#c95132' },
    items: ['base_artist', 'hat_headphones', 'accessory_mic', 'background_city'],
  },
  {
    id: 'studyhall', name: 'Study hall', description: 'Cap, glasses and a laptop in class.',
    look: { name: 'Study hall', baseId: 'scientist', hatId: 'cap', accessoryId: 'glasses', backgroundId: 'classroom', accentColor: '#5b9be0', skinColor: '#d9a273', hairColor: '#2f2a2a', outfitColor: '#eef2f7' },
    items: ['base_scientist', 'hat_cap', 'accessory_glasses', 'background_classroom'],
  },
  {
    id: 'producer', name: 'Producer', description: 'Cap, laptop and neon lights.',
    look: { name: 'Producer', baseId: 'musician', hatId: 'cap', accessoryId: 'laptop', backgroundId: 'neon', accentColor: '#8a5bd6', skinColor: '#b97b4f', hairColor: '#1f1a1a', outfitColor: '#2c203f' },
    items: ['base_musician', 'hat_cap', 'accessory_laptop', 'background_neon'],
  },
  {
    id: 'ranger', name: 'Forest ranger', description: 'Cowboy hat, backpack and a forest trail.',
    look: { name: 'Forest ranger', baseId: 'explorer', hatId: 'cowboy', accessoryId: 'backpack', backgroundId: 'forest', accentColor: '#2fa38d', skinColor: '#f0c39c', hairColor: '#5a3a24', outfitColor: '#2c5f46' },
    items: ['hat_cowboy', 'accessory_backpack', 'background_forest'],
  },
  {
    id: 'knightkeep', name: "Knight's keep", description: 'Full knight helmet, shield and a castle hall.',
    look: { name: "Knight's keep", baseId: 'knight', hatId: 'knighthelm', accessoryId: 'shield', backgroundId: 'castle', accentColor: '#9aa6b8', skinColor: '#e6c2a4', hairColor: '#6b4a2f', outfitColor: '#aab4c3' },
    items: ['base_knight', 'hat_knighthelm', 'accessory_shield', 'background_castle'],
  },
  {
    id: 'moonmission', name: 'Moon mission', description: 'Astronaut helmet, rocket pack and a moon base.',
    look: { name: 'Moon mission', baseId: 'astronaut', hatId: 'astrohelmet', accessoryId: 'rocket', backgroundId: 'moon', accentColor: '#5476c9', skinColor: '#f0c39c', hairColor: '#3a2f2a', outfitColor: '#e3e9f1' },
    items: ['base_astronaut', 'hat_astrohelmet', 'accessory_rocket', 'background_moon'],
  },
  {
    id: 'piratecove', name: 'Pirate cove', description: 'Pirate hat, telescope and a lantern-lit harbor.',
    look: { name: 'Pirate cove', baseId: 'pirate', hatId: 'piratehat', accessoryId: 'telescope', backgroundId: 'harbor', accentColor: '#c44f4f', skinColor: '#e6c2a4', hairColor: '#2b1e16', outfitColor: '#c44f4f' },
    items: ['base_pirate', 'hat_piratehat', 'accessory_telescope', 'background_harbor'],
  },
  {
    id: 'nightdojo', name: 'Night dojo', description: 'Ninja wraps and nunchucks in a quiet dojo.',
    look: { name: 'Night dojo', baseId: 'ninja', hatId: 'none', accessoryId: 'nunchucks', backgroundId: 'dojo', accentColor: '#4a5878', skinColor: '#d9a273', hairColor: '#15151c', outfitColor: '#2c3347' },
    items: ['base_ninja', 'accessory_nunchucks', 'background_dojo'],
  },
  {
    id: 'clinic', name: 'Clinic', description: 'Doctor scrubs, cap and a laptop in class.',
    look: { name: 'Clinic', baseId: 'doctor', hatId: 'cap', accessoryId: 'laptop', backgroundId: 'classroom', accentColor: '#2f9e8f', skinColor: '#d9a273', hairColor: '#2f2a2a', outfitColor: '#2f9e8f' },
    items: ['base_doctor', 'hat_cap', 'accessory_laptop', 'background_classroom'],
  },
  {
    id: 'longhouse', name: 'Longhouse', description: 'Viking fur, crown and a battle axe in the castle hall.',
    look: { name: 'Longhouse', baseId: 'viking', hatId: 'crown', accessoryId: 'axe', backgroundId: 'castle', accentColor: '#b07a43', skinColor: '#e6c2a4', hairColor: '#c58a3d', outfitColor: '#7a5a3f' },
    items: ['base_viking', 'hat_crown', 'accessory_axe', 'background_castle'],
  },
  {
    id: 'skater', name: 'Skater', description: 'Cap, skateboard and city dusk.',
    look: { name: 'Skater', baseId: 'athlete', hatId: 'cap', accessoryId: 'skateboard', backgroundId: 'city', accentColor: '#e9a23b', skinColor: '#b97b4f', hairColor: '#2d2622', outfitColor: '#c98327' },
    items: ['base_athlete', 'hat_cap', 'accessory_skateboard', 'background_city'],
  },
  {
    id: 'recital', name: 'Recital', description: 'Flower crown, violin and a concert stage.',
    look: { name: 'Recital', baseId: 'musician', hatId: 'flowercrown', accessoryId: 'violin', backgroundId: 'concert', accentColor: '#8a5bd6', skinColor: '#f3cba5', hairColor: '#8a5428', outfitColor: '#3d2f56' },
    items: ['base_musician', 'hat_flowercrown', 'accessory_violin', 'background_concert'],
  },
  {
    id: 'linecook', name: 'Line cook', description: 'Beanie, chef pan and a busy classroom kitchen.',
    look: { name: 'Line cook', baseId: 'chef', hatId: 'beanie', accessoryId: 'chefpan', backgroundId: 'classroom', accentColor: '#d8574a', skinColor: '#d9a273', hairColor: '#3d2b1f', outfitColor: '#f7f7f2' },
    items: ['base_chef', 'hat_beanie', 'accessory_chefpan', 'background_classroom'],
  },
  {
    id: 'magician', name: 'Magician', description: 'Top hat, potion and a concert spotlight.',
    look: { name: 'Magician', baseId: 'wizard', hatId: 'tophat', accessoryId: 'potion', backgroundId: 'concert', accentColor: '#7a5af5', skinColor: '#e6c2a4', hairColor: '#e3e0ef', outfitColor: '#563b9e' },
    items: ['base_wizard', 'hat_tophat', 'accessory_potion', 'background_concert'],
  },
]

export function characterSet(id: string) {
  return CHARACTER_SETS.find((set) => set.id === id)
}

export function defaultCharacter(name: string, accentColor = '#2fa38d'): CharacterLook {
  return { name, baseId: 'explorer', hatId: 'none', accessoryId: 'none', backgroundId: 'studio', accentColor }
}

export function defaultShop(currentAvatar = 'fox', coins = 250): PlayerShop {
  const now = new Date().toISOString()
  return {
    coins,
    ownedAvatars: [currentAvatar],
    ownedItems: [],
    customAvatarDataUrl: null,
    character: undefined,
    ledger: [{ id: `coin_start_${Date.now()}`, label: 'Starting coin grant', amount: coins, at: now, kind: 'earn' }],
  }
}

export function isAvatarOwned(avatarId: string, shop: PlayerShop): boolean {
  return FREE_AVATARS.includes(avatarId) || shop.ownedAvatars.includes(avatarId) || avatarId.startsWith('data:image/')
}

export function ownsItem(shop: PlayerShop, itemId: string): boolean {
  return shop.ownedItems.includes(itemId)
}

export function characterUnlocked(shop: PlayerShop): boolean {
  return ownsItem(shop, 'character_unlock') && Boolean(shop.character)
}

export function hasGalleryPass(shop: PlayerShop): boolean {
  return ownsItem(shop, 'gallery_pass')
}

export function ownedCharacterOption(shop: PlayerShop, kind: 'base' | 'hat' | 'accessory' | 'background', id: string): boolean {
  if (kind === 'base' && id === 'explorer') return true
  if (kind === 'hat' && id === 'none') return true
  if (kind === 'accessory' && id === 'none') return true
  if (kind === 'background' && id === 'studio') return true
  return ownsItem(shop, `${kind === 'base' ? 'base' : kind}_${id}`)
}

export function backgroundFor(id: string) {
  return CHARACTER_BACKGROUNDS.find((b) => b.id === id) ?? CHARACTER_BACKGROUNDS[0]
}

export function baseFor(id: string) {
  return CHARACTER_BASES.find((b) => b.id === id) ?? CHARACTER_BASES[0]
}

export function hatFor(id: string) {
  return CHARACTER_HATS.find((h) => h.id === id) ?? CHARACTER_HATS[0]
}

export function accessoryFor(id: string) {
  return CHARACTER_ACCESSORIES.find((a) => a.id === id) ?? CHARACTER_ACCESSORIES[0]
}

/** Deterministic fictional character for community profiles in the paid gallery. */
export function communityCharacter(peer: CommunityStudent, index: number): CharacterLook {
  const bases = CHARACTER_BASES
  const hats = CHARACTER_HATS.filter((h) => h.id !== 'none')
  const accessories = CHARACTER_ACCESSORIES.filter((a) => a.id !== 'none')
  const backgrounds = CHARACTER_BACKGROUNDS
  return {
    name: peer.name.replace(/\s+[A-Z]\.?$/, ''),
    baseId: bases[index % bases.length].id,
    hatId: hats[index % hats.length].id,
    accessoryId: accessories[(index + 2) % accessories.length].id,
    backgroundId: backgrounds[(index + 1) % backgrounds.length].id,
    accentColor: AVATARS.find((a) => a.id === peer.avatar)?.color ?? '#2fa38d',
  }
}
