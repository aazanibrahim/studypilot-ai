import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, Check, Coins, Eye, Image as ImageIcon, Lock, Palette, Pencil, ShoppingBag,
  Sparkles, Trophy, Upload, Wand2,
} from 'lucide-react'
import { useApp, toast } from '../../store/AppStore'
import type { CharacterLook } from '../../types'
import type { ShopItem } from '../../data/shop'
import {
  CHARACTER_ACCESSORIES, CHARACTER_BASES, CHARACTER_BACKGROUNDS, CHARACTER_HATS, CHARACTER_SETS,
  FREE_AVATARS, SHOP_ITEMS, backgroundFor, baseFor, characterUnlocked,
  communityCharacter, defaultCharacter, hasGalleryPass, ownsItem, shopItem,
} from '../../data/shop'
import { AVATARS } from '../../data/seed'
import { quizCoinReward, streakMultiplier, multiplierLabel, nextStreakMultiplier } from '../../lib/economy'
import { studyStreak } from '../../lib/priority'
import { fileToAvatarDataUrl } from '../../lib/avatarImage'
import { minutesLabel, relativeDay } from '../../lib/utils'
import { Avatar, Button, Card, EmptyState, Field, Input, Modal, SectionHeader, Select, Tabs } from '../../components/ui'
import { CharacterCard } from '../../components/CharacterCard'
import { CharacterArt, defaultCharacterColors } from '../../components/CharacterArt'

type Tab = 'pictures' | 'character' | 'studio' | 'gallery'

export function ShopPage() {
  const { state, activeProfile, activeStudent, purchaseShopItem, equipAvatar, setCustomAvatar, saveCharacter, applyCharacterSet } = useApp()
  const shop = activeStudent.shop
  const [tab, setTab] = useState<Tab>('pictures')
  const [customError, setCustomError] = useState('')
  const [characterDraft, setCharacterDraft] = useState<CharacterLook>(() => shop.character ?? defaultCharacter(activeProfile.displayName.split(' ')[0], '#2fa38d'))
  const [selectedPeer, setSelectedPeer] = useState<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const streak = studyStreak(activeStudent.sessions)
  const streakMult = streakMultiplier(streak)
  const nextMult = nextStreakMultiplier(streak)
  const unlocked = characterUnlocked(shop)
  const gallery = hasGalleryPass(shop)
  const coins = shop.coins
  const ownedAvatarItems = SHOP_ITEMS.filter((item) => item.kind === 'avatar')
  const characterItems = SHOP_ITEMS.filter((item) => ['base', 'hat', 'accessory', 'background'].includes(item.kind))
  const customOwned = ownsItem(shop, 'custom_avatar')
  const activeIsCustom = activeProfile.avatar.startsWith('data:image/')

  useEffect(() => {
    if (shop.character) setCharacterDraft(shop.character)
  }, [shop.character])

  const fail = (message: string) => toast(message, 'warning')

  const buy = (item: ShopItem) => {
    const result = purchaseShopItem(item.id)
    if (!result.ok) fail(result.message)
  }

  const useAvatar = (avatarId: string) => {
    const result = equipAvatar(avatarId)
    if (!result.ok) fail(result.message)
  }

  const uploadCustom = async (file?: File) => {
    setCustomError('')
    if (!file) return
    try {
      const dataUrl = await fileToAvatarDataUrl(file)
      const result = setCustomAvatar(dataUrl)
      if (!result.ok) setCustomError(result.message)
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : 'That image could not be used.')
    }
  }

  const saveLook = () => {
    const result = saveCharacter(characterDraft)
    if (!result.ok) fail(result.message)
  }

  const applySet = (setId: string) => {
    const result = applyCharacterSet(setId)
    if (!result.ok) fail(result.message)
  }

  const colors = defaultCharacterColors(characterDraft.baseId)

  const rewardExample = quizCoinReward({
    id: 'preview', title: 'Example quiz', subjectId: '', topicKeys: ['algebra'], answers: [], score: 6, total: 6,
    accuracy: 100, difficulty: 'standard', questionCount: 6, completedAt: '', startedAt: '', mode: 'practice',
    rankedEligible: true, quizKey: 'preview', xpEarned: 0,
  }, streak)

  if (activeProfile.role !== 'student') {
    return (
      <Card className="card-pad">
        <EmptyState icon={<ShoppingBag size={24} />} title="Student reward shop" description="The coin economy and character creator are available on student profiles." />
      </Card>
    )
  }

  return (
    <div className="animate-fade-up space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Earn it, then make it yours</p>
          <h1 className="display-title mt-1 text-3xl md:text-4xl">Reward Shop</h1>
          <p className="mt-1.5 max-w-xl text-sm faint">Coins come from completed quizzes. Accuracy, difficulty and your study streak all increase the reward. Spend coins on profile pictures, a custom character and access to other students’ fictional characters.</p>
        </div>
        <div className="flex items-center gap-2 rounded-[calc(var(--radius)*0.7)] border px-4 py-2" style={{ borderColor: 'color-mix(in srgb, var(--secondary) 35%, var(--border))', background: 'color-mix(in srgb, var(--secondary) 10%, var(--surface))' }}>
          <span className="grid h-9 w-9 place-items-center rounded-full" style={{ background: 'color-mix(in srgb, var(--secondary) 20%, transparent)', color: 'var(--secondary)' }}><Coins size={18} /></span>
          <div><p className="text-[0.6rem] font-bold uppercase tracking-wider faint">Coin balance</p><p className="display-title text-2xl leading-tight">{coins.toLocaleString()}</p></div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="card-pad lg:col-span-2">
          <SectionHeader title="How coins work" description="Every completed quiz pays out once. No coins for unfinished attempts." icon={<Coins size={16} />} />
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Accuracy</p><p className="mt-1 text-sm font-semibold">More correct = more coins</p><p className="mt-0.5 text-[0.65rem] faint">Score × 3 + accuracy bonus, plus a perfect-score bonus.</p></div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Difficulty</p><p className="mt-1 text-sm font-semibold">Easy 0.9× · Standard 1.2× · Hard 1.75×</p><p className="mt-0.5 text-[0.65rem] faint">Hard Mode earns more but uses tighter time limits.</p></div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}><p className="text-[0.62rem] font-bold uppercase tracking-wider faint">Streak multiplier</p><p className="mt-1 text-sm font-semibold">{streak}-day streak → {multiplierLabel(streakMult)}</p><p className="mt-0.5 text-[0.65rem] faint">+2% per streak day, no cap. Tomorrow would be {multiplierLabel(nextMult)}.</p></div>
          </div>
          <div className="mt-3 rounded-xl p-3" style={{ background: 'var(--primary-faint)' }}>
            <p className="text-[0.7rem] muted leading-relaxed">Example: 6 questions, 100% accuracy, Standard difficulty, current streak → about <strong>{rewardExample.coins} coins</strong> ({rewardExample.base}+{rewardExample.accuracyBonus}+{rewardExample.perfectBonus} base, ×{rewardExample.difficultyMultiplier}, ×{multiplierLabel(rewardExample.streakMultiplier)} streak).</p>
            <p className="mt-1 text-[0.62rem] faint">Coins and purchases persist only in this demonstration browser. Purchases are cosmetic and never affect grades or mastery.</p>
          </div>
        </Card>
        <Card className="card-pad">
          <SectionHeader title="Recent coin activity" description="Latest earnings and purchases" icon={<Trophy size={15} />} />
          <div className="mt-2 max-h-[220px] overflow-y-auto">
            {shop.ledger.slice(0, 8).map((entry) => (
              <div key={entry.id} className="flex items-center gap-2 border-b py-2 last:border-0" style={{ borderColor: 'var(--border)' }}>
                <span className="grid h-6 w-6 flex-shrink-0 place-items-center rounded-full" style={{ background: entry.kind === 'earn' ? 'var(--primary-soft)' : 'var(--accent-soft)', color: entry.kind === 'earn' ? 'var(--primary)' : 'var(--accent)' }}>{entry.kind === 'earn' ? <Coins size={11} /> : <ShoppingBag size={11} />}</span>
                <div className="min-w-0 flex-1"><p className="truncate text-[0.68rem] font-medium">{entry.label}</p><p className="text-[0.58rem] faint">{relativeDay(entry.at)}</p></div>
                <span className="text-[0.7rem] font-bold numeric" style={{ color: entry.amount >= 0 ? 'var(--primary)' : 'var(--accent)' }}>{entry.amount >= 0 ? '+' : ''}{entry.amount}</span>
              </div>
            ))}
            {!shop.ledger.length ? <p className="py-6 text-center text-xs faint">Complete a quiz to earn your first coins.</p> : null}
          </div>
        </Card>
      </div>

      <Tabs<Tab> value={tab} onChange={setTab} tabs={[
        { id: 'pictures', label: <><ImageIcon size={11} className="inline mr-1" />Profile pictures</> },
        { id: 'character', label: <><Palette size={11} className="inline mr-1" />Character shop</> },
        { id: 'studio', label: <><Pencil size={11} className="inline mr-1" />My character</> },
        { id: 'gallery', label: <><Eye size={11} className="inline mr-1" />Gallery{gallery ? '' : ' 🔒'}</> },
      ]} />

      {tab === 'pictures' ? (
        <div className="space-y-4">
          <Card className="card-pad">
            <SectionHeader title="Free profile pictures" description="Included with every student profile" icon={<Avatar avatar={activeProfile.avatar} size={28} />} />
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
              {AVATARS.filter((a) => FREE_AVATARS.includes(a.id)).map((a) => {
                const active = activeProfile.avatar === a.id
                return (
                  <button key={a.id} onClick={() => useAvatar(a.id)} className="flex flex-col items-center gap-1.5 rounded-xl border p-3 transition-colors" style={{ borderColor: active ? 'var(--primary)' : 'var(--border)', background: active ? 'var(--primary-faint)' : 'var(--surface)' }}>
                    <Avatar avatar={a.id} size={45} />
                    <span className="text-[0.63rem] font-semibold">{a.name}</span>
                    {active ? <span className="badge badge-primary" style={{ fontSize: '0.52rem' }}><Check size={8} /> In use</span> : <span className="text-[0.55rem] faint">Free</span>}
                  </button>
                )
              })}
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeader title="Premium profile pictures" description={`${coins} coins available · purchases apply immediately`} icon={<ShoppingBag size={16} />} />
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {ownedAvatarItems.map((item) => {
                const owned = Boolean(item.assetId && shop.ownedAvatars.includes(item.assetId))
                const active = Boolean(item.assetId && activeProfile.avatar === item.assetId)
                return (
                  <div key={item.id} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: active ? 'var(--primary)' : 'var(--border)' }}>
                    <Avatar avatar={item.assetId ?? 'fox'} size={44} />
                    <div className="min-w-0 flex-1"><p className="text-xs font-semibold truncate">{item.name}</p><p className="flex items-center gap-1 text-[0.65rem] faint"><Coins size={10} /> {item.price}</p></div>
                    {active ? <span className="badge badge-primary">In use</span> : owned ? <Button size="sm" variant="secondary" onClick={() => useAvatar(item.assetId!)}>Use</Button> : <Button size="sm" onClick={() => buy(item)} disabled={coins < item.price}>Buy</Button>}
                  </div>
                )
              })}
            </div>
          </Card>

          <Card className="card-pad">
            <SectionHeader title="Custom profile picture" description="Upload a square image. It is cropped, compressed and stored only in this browser." icon={<Upload size={16} />} />
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <Avatar avatar={activeIsCustom ? activeProfile.avatar : activeStudent.shop.customAvatarDataUrl ?? activeProfile.avatar} size={64} ring={activeIsCustom} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold">{customOwned ? 'Custom portrait unlocked' : 'Custom portrait locked'}</p>
                <p className="mt-0.5 text-[0.68rem] faint">{customOwned ? 'Upload a new image or use the saved one. JPG/PNG/WebP, 8 MB max.' : `Buy the unlock for ${shopItem('custom_avatar')?.price ?? 320} coins, then upload your own picture.`}</p>
                {customError ? <p className="mt-1 text-[0.65rem]" style={{ color: 'var(--accent)' }}>{customError}</p> : null}
              </div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" className="hidden" onChange={(e) => { void uploadCustom(e.target.files?.[0]); e.target.value = '' }} />
              {!customOwned ? (
                <Button onClick={() => buy(shopItem('custom_avatar')!)} disabled={coins < (shopItem('custom_avatar')?.price ?? 0)}><Coins size={13} /> Unlock for {shopItem('custom_avatar')?.price}</Button>
              ) : (
                <>
                  {shop.customAvatarDataUrl ? <Button variant="secondary" onClick={() => useAvatar(shop.customAvatarDataUrl!)} disabled={activeIsCustom}><Check size={13} /> Use custom</Button> : null}
                  <Button onClick={() => fileRef.current?.click()}><Upload size={13} /> Upload image</Button>
                </>
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {tab === 'character' ? (
        <div className="space-y-4">
          {!unlocked ? (
            <Card className="overflow-hidden">
              <div className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:p-6" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--primary) 10%, var(--surface)), var(--surface))' }}>
                <div>
                  <span className="badge badge-primary"><Lock size={10} /> Locked</span>
                  <h2 className="display-title mt-2 text-2xl">Unlock the Character Creator</h2>
                  <p className="mt-1.5 max-w-lg text-sm muted">Build a study character with a base, hat, prop and background. Buy it once, then customise it as you earn more coins. Your character is visible to students with a gallery pass.</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2"><Button onClick={() => buy(shopItem('character_unlock')!)} disabled={coins < (shopItem('character_unlock')?.price ?? 0)}><Coins size={14} /> Unlock for {shopItem('character_unlock')?.price} coins</Button><span className="badge">Balance {coins}</span></div>
                  {coins < (shopItem('character_unlock')?.price ?? 0) ? <p className="mt-2 text-[0.68rem] faint">You need {Math.max(0, (shopItem('character_unlock')?.price ?? 450) - coins)} more coins. Complete quizzes to earn them.</p> : null}
                </div>
                <CharacterCard look={defaultCharacter(activeProfile.displayName.split(' ')[0], '#2fa38d')} size="md" />
              </div>
            </Card>
          ) : (
            <Card className="card-pad">
              <SectionHeader title="Character unlocked" description="Buy more looks below, then equip them in My Character." icon={<Check size={16} />} action={<Button size="sm" variant="secondary" onClick={() => setTab('studio')}><Pencil size={12} /> Customise</Button>} />
            </Card>
          )}

          <Card className="card-pad">
            <SectionHeader title="Gallery pass" description="View other students’ characters — a paid social feature, not a ranking advantage." icon={<Eye size={16} />} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3" style={{ borderColor: gallery ? 'var(--primary)' : 'var(--border)', background: gallery ? 'var(--primary-faint)' : 'var(--surface)' }}>
              <div><p className="text-xs font-semibold">{gallery ? 'Gallery pass active' : 'Gallery pass locked'}</p><p className="mt-0.5 text-[0.68rem] faint">{gallery ? 'Open the Gallery tab to see other demonstration students’ characters.' : 'Buy once to view the character gallery. No private grades or learning data are shown.'}</p></div>
              {gallery ? <Button size="sm" variant="secondary" onClick={() => setTab('gallery')}>Open gallery <ArrowRight size={12} /></Button> : <Button onClick={() => buy(shopItem('gallery_pass')!)} disabled={coins < (shopItem('gallery_pass')?.price ?? 0)}><Coins size={13} /> Buy for {shopItem('gallery_pass')?.price}</Button>}
            </div>
          </Card>

          {unlocked ? (
            <>
              <Card className="card-pad">
                <SectionHeader title="Matching sets" description="One click applies a coordinated outfit, hat, prop and background. Missing items are bought together." icon={<Sparkles size={16} />} />
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {CHARACTER_SETS.map((set) => {
                    const missing = set.items.filter((itemId) => !ownsItem(shop, itemId))
                    const cost = missing.reduce((sum, itemId) => sum + (shopItem(itemId)?.price ?? 0), 0)
                    return (
                      <div key={set.id} className="flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center" style={{ borderColor: missing.length ? 'var(--border)' : 'var(--primary)' }}>
                        <CharacterCard look={set.look} size="sm" />
                        <p className="text-[0.68rem] font-semibold leading-tight">{set.name}</p>
                        <p className="text-[0.58rem] faint leading-snug">{set.description}</p>
                        {missing.length ? (
                          <p className="text-[0.58rem] faint">{missing.length} item{missing.length > 1 ? 's' : ''} to complete · {cost} coins</p>
                        ) : <span className="badge badge-primary" style={{ fontSize: '0.55rem' }}><Check size={8} /> Ready to wear</span>}
                        <Button size="sm" onClick={() => applySet(set.id)} disabled={coins < cost}>
                          {missing.length ? <><Coins size={10} /> Buy set · {cost}</> : 'Apply set'}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              </Card>
              <ShopGroup title="Base characters" items={characterItems.filter((i) => i.kind === 'base')} shop={shop} onBuy={buy} />
              <ShopGroup title="Hats" items={characterItems.filter((i) => i.kind === 'hat')} shop={shop} onBuy={buy} />
              <ShopGroup title="Props & accessories" items={characterItems.filter((i) => i.kind === 'accessory')} shop={shop} onBuy={buy} />
              <ShopGroup title="Backgrounds" items={characterItems.filter((i) => i.kind === 'background')} shop={shop} onBuy={buy} />
            </>
          ) : null}
        </div>
      ) : null}

      {tab === 'studio' ? (
        !unlocked ? (
          <Card><EmptyState icon={<Lock size={24} />} title="Character creator is locked" description="Unlock it in the Character shop, then come back to build your look." action={<Button onClick={() => setTab('character')}>Open Character shop</Button>} /></Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[1fr_1.25fr]">
            <Card className="card-pad">
              <SectionHeader title="Preview" description="Live preview of your saved character edits" icon={<Sparkles size={15} />} />
              <div className="mt-4 flex flex-col items-center gap-3">
                <CharacterCard look={characterDraft} size="lg" />
                <div className="flex flex-wrap justify-center gap-1.5">
                  <span className="badge" style={{ borderColor: characterDraft.accentColor, color: characterDraft.accentColor }}>Accent {characterDraft.accentColor}</span>
                  <span className="badge">{baseFor(characterDraft.baseId).name}</span>
                  <span className="badge">{backgroundFor(characterDraft.backgroundId).name}</span>
                </div>
              </div>
              <p className="mt-4 text-[0.65rem] faint text-center">Your character is cosmetic. It never affects mastery, leaderboard rank or grades.</p>
            </Card>
            <Card className="card-pad">
              <SectionHeader title="Customise" description="Only items you own appear here" icon={<Wand2 size={16} />} />
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Character name" className="sm:col-span-2"><Input value={characterDraft.name} maxLength={24} onChange={(e) => setCharacterDraft({ ...characterDraft, name: e.target.value })} /></Field>
                <Field label="Base"><Select value={characterDraft.baseId} onChange={(e) => setCharacterDraft({ ...characterDraft, baseId: e.target.value })}>{CHARACTER_BASES.map((b) => <option key={b.id} value={b.id} disabled={!ownedCharacter(b.id, shop, 'base')}>{b.name}{ownedCharacter(b.id, shop, 'base') ? '' : ' 🔒'}</option>)}</Select></Field>
                <Field label="Hat"><Select value={characterDraft.hatId} onChange={(e) => setCharacterDraft({ ...characterDraft, hatId: e.target.value })}>{CHARACTER_HATS.map((h) => <option key={h.id} value={h.id} disabled={!ownedCharacter(h.id, shop, 'hat')}>{h.name}{ownedCharacter(h.id, shop, 'hat') ? '' : ' 🔒'}</option>)}</Select></Field>
                <Field label="Accessory"><Select value={characterDraft.accessoryId} onChange={(e) => setCharacterDraft({ ...characterDraft, accessoryId: e.target.value })}>{CHARACTER_ACCESSORIES.map((a) => <option key={a.id} value={a.id} disabled={!ownedCharacter(a.id, shop, 'accessory')}>{a.name}{ownedCharacter(a.id, shop, 'accessory') ? '' : ' 🔒'}</option>)}</Select></Field>
                <Field label="Background"><Select value={characterDraft.backgroundId} onChange={(e) => setCharacterDraft({ ...characterDraft, backgroundId: e.target.value })}>{CHARACTER_BACKGROUNDS.map((b) => <option key={b.id} value={b.id} disabled={!ownedCharacter(b.id, shop, 'background')}>{b.name}{ownedCharacter(b.id, shop, 'background') ? '' : ' 🔒'}</option>)}</Select></Field>
                <Field label="Accent colour" hint="Border, name accent and small details"><ColorRow value={characterDraft.accentColor} onChange={(v) => setCharacterDraft({ ...characterDraft, accentColor: v })} /></Field>
                <Field label="Skin colour"><ColorRow value={characterDraft.skinColor ?? colors.skin} onChange={(v) => setCharacterDraft({ ...characterDraft, skinColor: v })} /></Field>
                <Field label="Hair colour"><ColorRow value={characterDraft.hairColor ?? colors.hair} onChange={(v) => setCharacterDraft({ ...characterDraft, hairColor: v })} /></Field>
                <Field label="Outfit colour"><ColorRow value={characterDraft.outfitColor ?? colors.outfit} onChange={(v) => setCharacterDraft({ ...characterDraft, outfitColor: v })} /></Field>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={saveLook}><Check size={14} /> Save character</Button>
                <Button variant="ghost" onClick={() => setCharacterDraft(shop.character ?? defaultCharacter(activeProfile.displayName.split(' ')[0], '#2fa38d'))}>Reset edits</Button>
              </div>
              <p className="mt-2 text-[0.65rem] faint">Some items are locked. Buy them in the Character shop with coins, then return here.</p>
            </Card>
          </div>
        )
      ) : null}

      {tab === 'gallery' ? (
        !gallery ? (
          <Card>
            <EmptyState
              icon={<Eye size={26} />}
              title="The character gallery is locked"
              description="Buy the gallery pass to view the characters other demonstration students have made. Your own character is never required."
              action={<Button onClick={() => buy(shopItem('gallery_pass')!)} disabled={coins < (shopItem('gallery_pass')?.price ?? 0)}><Coins size={13} /> Buy gallery pass for {shopItem('gallery_pass')?.price}</Button>}
            />
            <div className="grid grid-cols-2 gap-2 px-4 pb-5 sm:grid-cols-4 lg:grid-cols-6">
              {state.community.slice(0, 6).map((c, i) => (
                <div key={c.id} className="relative">
                  <CharacterCard look={communityCharacter(c, i)} size="sm" dimmed />
                  <div className="absolute inset-0 grid place-items-center rounded-[38%] bg-black/25"><Lock size={18} className="text-white" /></div>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            <Card className="card-pad">
              <SectionHeader title="Character gallery" description={`${state.community.length} fictional public characters · gallery pass active`} icon={<Eye size={16} />} />
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {state.community.map((peer, index) => (
                  <CharacterCard key={peer.id} look={communityCharacter(peer, index)} size="sm" onClick={() => setSelectedPeer(index)} className="rounded-xl border p-2" />
                ))}
              </div>
              <p className="mt-3 text-[0.65rem] faint">All peers and characters are fictional demonstration data. Private grades, notes, mistakes and detailed learning history are never shown.</p>
            </Card>
          </div>
        )
      ) : null}

      <Modal open={selectedPeer !== null} onClose={() => setSelectedPeer(null)} title={selectedPeer !== null ? `${communityCharacter(state.community[selectedPeer], selectedPeer).name}'s character` : ''} description="Fictional demonstration character · public gallery" size="sm">
        {selectedPeer !== null && state.community[selectedPeer] ? (
          <div className="flex flex-col items-center">
            <CharacterCard look={communityCharacter(state.community[selectedPeer], selectedPeer)} size="lg" />
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              <span className="badge">Grade {state.community[selectedPeer].gradeLevel}</span>
              <span className="badge">{state.classrooms.find((c) => c.id === state.community[selectedPeer].classroomId)?.name}</span>
              <span className="badge">{baseFor(communityCharacter(state.community[selectedPeer], selectedPeer).baseId).name}</span>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

function ColorRow({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex items-center gap-3">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-14 rounded border" style={{ borderColor: 'var(--border)' }} aria-label="Choose colour" />
      <span className="text-xs faint">{value}</span>
    </div>
  )
}

function ownedCharacter(id: string, shop: NonNullable<ReturnType<typeof useApp>['activeStudent']['shop']>, kind: 'base' | 'hat' | 'accessory' | 'background') {
  if (kind === 'base' && id === 'explorer') return true
  if (kind === 'hat' && id === 'none') return true
  if (kind === 'accessory' && id === 'none') return true
  if (kind === 'background' && id === 'studio') return true
  return shop.ownedItems.includes(`${kind === 'base' ? 'base' : kind}_${id}`)
}

function ShopGroup({ title, items, shop, onBuy }: { title: string; items: ShopItem[]; shop: NonNullable<ReturnType<typeof useApp>['activeStudent']['shop']>; onBuy: (item: ShopItem) => void }) {
  return (
    <Card className="card-pad">
      <SectionHeader title={title} description="Buy once, keep forever" />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((item) => {
          const owned = shop.ownedItems.includes(item.id)
          const swatch = item.kind === 'background' ? backgroundFor(item.assetId ?? '').gradient : null
          const previewLook: CharacterLook = {
            name: 'Preview',
            baseId: item.kind === 'base' ? item.assetId ?? 'explorer' : 'explorer',
            hatId: item.kind === 'hat' ? item.assetId ?? 'none' : 'none',
            accessoryId: item.kind === 'accessory' ? item.assetId ?? 'none' : 'none',
            backgroundId: 'studio',
            accentColor: item.color ?? '#2fa38d',
          }
          return (
            <div key={item.id} className="flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center" style={{ borderColor: owned ? 'var(--primary)' : 'var(--border)' }}>
              {swatch ? <span className="h-14 w-full rounded-lg" style={{ background: swatch }} /> : <div className="h-14 w-full overflow-hidden rounded-lg" style={{ background: backgroundFor('studio').gradient }}><CharacterArt look={previewLook} className="h-full w-full" /></div>}
              <p className="text-[0.7rem] font-semibold leading-tight">{item.name}</p>
              <p className="text-[0.6rem] faint flex items-center gap-1"><Coins size={9} /> {owned ? 'Owned' : item.price}</p>
              {owned ? <span className="badge badge-primary" style={{ fontSize: '0.55rem' }}><Check size={8} /> In collection</span> : <Button size="sm" onClick={() => onBuy(item)} disabled={shop.coins < item.price}>Buy</Button>}
            </div>
          )
        })}
      </div>
    </Card>
  )
}
