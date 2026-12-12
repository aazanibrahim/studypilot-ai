import type { CharacterLook } from '../types'
import { backgroundFor, baseFor } from '../data/shop'
import { cx } from '../lib/utils'
import { CharacterArt } from './CharacterArt'

export function CharacterCard({
  look,
  size = 'md',
  showName = true,
  className,
  onClick,
  dimmed,
}: {
  look: CharacterLook
  size?: 'sm' | 'md' | 'lg'
  showName?: boolean
  className?: string
  onClick?: () => void
  dimmed?: boolean
}) {
  const stage = size === 'lg' ? 230 : size === 'sm' ? 92 : 150
  const base = baseFor(look.baseId)
  const bg = backgroundFor(look.backgroundId)
  const Wrapper = onClick ? 'button' : 'div'
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx('group flex flex-col items-center text-center', onClick && 'transition-transform hover:-translate-y-0.5', className)}
      aria-label={onClick ? `View ${look.name}'s character` : `${look.name}'s character`}
    >
      <div
        className="relative overflow-hidden border-2 shadow-card"
        style={{
          width: stage,
          height: stage,
          borderRadius: '38%',
          background: bg.gradient,
          borderColor: look.accentColor,
          filter: dimmed ? 'grayscale(.35) blur(1px)' : undefined,
        }}
      >
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.7) 1px, transparent 1.5px)', backgroundSize: '18px 18px' }} />
        <CharacterArt look={look} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: 'linear-gradient(to top, rgba(0,0,0,.45), transparent)' }} />
        {showName ? (
          <div className="absolute inset-x-0 bottom-0 px-2 pb-2 text-white">
            <p className="truncate text-[0.7rem] font-bold drop-shadow">{look.name}</p>
            <p className="truncate text-[0.55rem] text-white/75">{base.name}</p>
          </div>
        ) : null}
      </div>
      {!showName ? <p className="mt-1 text-[0.65rem] font-semibold truncate max-w-[130px]">{look.name}</p> : null}
    </Wrapper>
  )
}
