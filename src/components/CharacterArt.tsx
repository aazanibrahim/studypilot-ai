import type { CharacterLook } from '../types'
import { baseFor } from '../data/shop'

const SKIN = '#f0c39c'
const OUTLINE = '#2b2630'

type Outfit = {
  shirt: string
  alt: string
  pants: string
  hair: string
  skin: string
}

const OUTFITS: Record<string, Outfit> = {
  explorer: { shirt: '#3f7f5c', alt: '#2c5f46', pants: '#4c3f33', hair: '#5a3a24', skin: SKIN },
  scientist: { shirt: '#eef2f7', alt: '#c9d6e4', pants: '#41566d', hair: '#2f2a2a', skin: '#d9a273' },
  artist: { shirt: '#e46945', alt: '#c95132', pants: '#4b3c58', hair: '#8a5428', skin: '#f3cba5' },
  athlete: { shirt: '#e9a23b', alt: '#c98327', pants: '#2f4056', hair: '#2d2622', skin: '#b97b4f' },
  wizard: { shirt: '#7052c4', alt: '#563b9e', pants: '#4a3580', hair: '#e3e0ef', skin: '#e6c2a4' },
  astronaut: { shirt: '#e3e9f1', alt: '#9fb0c4', pants: '#3f4f64', hair: '#3a2f2a', skin: SKIN },
  chef: { shirt: '#f7f7f2', alt: '#dfe3e7', pants: '#33363d', hair: '#3d2b1f', skin: '#d9a273' },
  musician: { shirt: '#3d2f56', alt: '#2c203f', pants: '#2b2b34', hair: '#1f1a1a', skin: '#b97b4f' },
  detective: { shirt: '#a9835c', alt: '#7e5f3f', pants: '#3b332c', hair: '#3b2a1e', skin: '#f0c39c' },
  knight: { shirt: '#aab4c3', alt: '#808b9c', pants: '#4a5260', hair: '#6b4a2f', skin: '#e6c2a4' },
  pirate: { shirt: '#c44f4f', alt: '#8f3737', pants: '#33323b', hair: '#2b1e16', skin: '#e6c2a4' },
  ninja: { shirt: '#2c3347', alt: '#1d2231', pants: '#232838', hair: '#15151c', skin: '#d9a273' },
  doctor: { shirt: '#2f9e8f', alt: '#237b70', pants: '#3d5560', hair: '#3a2f2a', skin: '#d9a273' },
  viking: { shirt: '#7a5a3f', alt: '#5b3f2b', pants: '#3f3630', hair: '#c58a3d', skin: '#e6c2a4' },
}

export function defaultCharacterColors(baseId: string) {
  const outfit = OUTFITS[baseId] ?? OUTFITS.explorer
  return { skin: outfit.skin, hair: outfit.hair, outfit: outfit.shirt }
}

function colorOr(value: string | undefined, fallback: string) {
  return value && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback
}

/** Darken a hex colour for lapels, pockets and shading. */
function shade(hex: string, amount: number) {
  const value = Math.max(0, Math.min(255, Math.round(Number.parseInt(hex.slice(1), 16))))
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel * (1 + amount)))))
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

/**
 * Hand-drawn SVG character. Hats, glasses and props are anchored to fixed
 * head/hand coordinates so every combination lines up instead of floating.
 */
export function CharacterArt({ look, className }: { look: CharacterLook; className?: string }) {
  const base = baseFor(look.baseId)
  const raw = OUTFITS[look.baseId] ?? OUTFITS.explorer
  const shirt = colorOr(look.outfitColor, raw.shirt)
  const outfit: Outfit = {
    ...raw,
    skin: colorOr(look.skinColor, raw.skin),
    hair: colorOr(look.hairColor, raw.hair),
    shirt,
    alt: look.outfitColor ? shade(shirt, -0.28) : raw.alt,
  }
  const holding = look.accessoryId
  const accent = look.accentColor

  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role="img"
      aria-label={`${look.name}'s ${base.name} character`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="100" cy="179" rx="46" ry="8" fill="rgba(0,0,0,.2)" />

      {holding === 'backpack' ? (
        <g>
          <rect x="56" y="96" width="88" height="56" rx="18" fill="#6d4c33" />
          <rect x="61" y="104" width="78" height="40" rx="14" fill="#8d6746" />
          <rect x="91" y="91" width="18" height="10" rx="4" fill="#513927" />
          <rect x="72" y="128" width="56" height="10" rx="5" fill="#a77d55" opacity=".7" />
        </g>
      ) : null}

      {look.baseId === 'wizard' ? null : (
        <>
          <rect x="78" y="144" width="18" height="29" rx="7" fill={outfit.pants} />
          <rect x="104" y="144" width="18" height="29" rx="7" fill={outfit.pants} />
          <rect x="74" y="168" width="25" height="10" rx="5" fill={OUTLINE} />
          <rect x="101" y="168" width="25" height="10" rx="5" fill={OUTLINE} />
        </>
      )}

      <path d="M70 106 Q100 96 130 106 L122 149 Q100 157 78 149 Z" fill={outfit.shirt} />
      <rect x="92" y="86" width="16" height="16" rx="5" fill={outfit.skin} />

      <BaseDetails baseId={look.baseId} outfit={outfit} accent={accent} />

      {look.baseId === 'wizard' ? (
        <path d="M72 106 Q100 98 128 106 L141 166 Q100 178 59 166 Z" fill={outfit.shirt} />
      ) : null}

      <path
        d={
          holding === 'book' || holding === 'laptop' ? 'M72 106 Q76 120 84 137'
            : holding === 'guitar' || holding === 'violin' ? 'M72 106 Q66 98 62 91'
              : holding === 'shield' ? 'M72 106 Q64 116 58 126'
                : 'M72 106 Q62 120 62 140'
        }
        stroke={outfit.shirt}
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={
          holding === 'mic' || holding === 'camera' ? 'M128 106 Q136 110 133 121'
            : holding === 'potion' ? 'M128 106 Q138 112 137 122'
              : holding === 'paintbrush' ? 'M128 106 Q137 116 138 127'
                : holding === 'book' || holding === 'laptop' ? 'M128 106 Q124 120 116 137'
                  : holding === 'rocket' || holding === 'chefpan' ? 'M128 106 Q137 116 138 126'
                    : holding === 'telescope' ? 'M128 106 Q138 96 132 82'
                      : holding === 'violin' ? 'M128 106 Q134 116 130 130'
                        : holding === 'nunchucks' ? 'M128 106 Q136 110 133 121'
                          : 'M128 106 Q138 120 138 140'
        }
        stroke={outfit.shirt}
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />

      {holding === 'backpack' ? (
        <>
          <path d="M83 100 Q80 121 84 142" stroke="#5c3f2b" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M117 100 Q120 121 116 142" stroke="#5c3f2b" strokeWidth="6" strokeLinecap="round" fill="none" />
        </>
      ) : null}

      <circle cx="72" cy="69" r="5" fill={outfit.skin} />
      <circle cx="128" cy="69" r="5" fill={outfit.skin} />
      <circle cx="100" cy="66" r="27" fill={outfit.skin} />
      <path d="M73 66 Q71 37 100 37 Q129 37 127 66 Q123 53 100 51 Q77 53 73 66 Z" fill={outfit.hair} />
      {look.baseId === 'artist' ? <path d="M75 45 Q100 28 125 45 L118 50 Q100 38 82 50 Z" fill={accent} /> : null}

      <circle cx="90" cy="67" r="2.6" fill={OUTLINE} />
      <circle cx="110" cy="67" r="2.6" fill={OUTLINE} />
      <path d="M91 78 Q100 85 109 78" stroke="#8a543d" strokeWidth="2" strokeLinecap="round" fill="none" />

      {look.baseId === 'wizard' ? (
        <path d="M85 82 Q100 122 115 82 Q100 95 85 82 Z" fill={outfit.hair} />
      ) : null}
      {look.baseId === 'viking' ? (
        <path d="M84 80 Q100 116 116 80 Q100 96 84 80 Z" fill={outfit.hair} />
      ) : null}
      {look.baseId === 'ninja' ? (
        <path d="M76 77 Q100 88 124 77 L120 91 Q100 100 80 91 Z" fill={outfit.alt} />
      ) : null}
      {look.baseId === 'pirate' ? (
        <g>
          <path d="M73 64 L127 70" stroke="#242028" strokeWidth="2.5" />
          <rect x="84" y="62" width="13" height="10" rx="3" fill="#242028" />
        </g>
      ) : null}

      {look.accessoryId === 'glasses' ? (
        <g fill="none" stroke="#26303a" strokeWidth="2.5">
          <rect x="81" y="61" width="16" height="11" rx="4" fill="rgba(190,225,255,.35)" />
          <rect x="103" y="61" width="16" height="11" rx="4" fill="rgba(190,225,255,.35)" />
          <path d="M97 66 H103" />
          <path d="M81 65 L74 63" />
          <path d="M119 65 L126 63" />
        </g>
      ) : null}

      <Hat id={look.hatId} accent={accent} />

      {holding === 'book' ? (
        <g transform="rotate(-4 100 132)">
          <rect x="83" y="119" width="34" height="28" rx="3" fill="#3d6fa8" />
          <rect x="87" y="123" width="26" height="20" rx="2" fill="#f6efdc" />
          <path d="M100 123 V143" stroke="#c9c0aa" strokeWidth="2" />
        </g>
      ) : null}

      {holding === 'laptop' ? (
        <g>
          <rect x="79" y="114" width="42" height="22" rx="3" fill="#2c3444" />
          <rect x="83" y="118" width="34" height="14" rx="2" fill="#7fb0d8" />
          <rect x="76" y="135" width="48" height="7" rx="3" fill="#556277" />
          <circle cx="84" cy="139" r="7.5" fill={outfit.skin} />
          <circle cx="116" cy="139" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'potion' ? (
        <g>
          <path d="M136 117 H144 V123 L151 134 A11 11 0 1 1 129 134 L136 123 Z" fill="#b8e6d8" stroke="#3b8d78" strokeWidth="2" />
          <rect x="137" y="112" width="6" height="6" rx="2" fill="#8a6a4f" />
          <circle cx="137" cy="138" r="3" fill="#62c9a5" />
          <circle cx="137" cy="121" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'mic' ? (
        <g transform="rotate(18 127 107)">
          <rect x="123" y="102" width="7" height="20" rx="3" fill="#2c3444" />
          <circle cx="126.5" cy="98" r="7" fill="#4a5568" />
          <path d="M118 98 A8.5 8.5 0 0 0 135 98" stroke="#2c3444" strokeWidth="2" fill="none" />
          <circle cx="126" cy="118" r="6.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'sword' ? (
        <g>
          <g transform="rotate(10 145 120)">
            <path d="M145 66 L148 72 L148 128 L142 128 L142 72 Z" fill="#cfd8e3" stroke="#8a97a8" strokeWidth="1.5" />
            <rect x="133" y="127" width="24" height="5" rx="2" fill="#c9a23b" />
            <rect x="143" y="132" width="4" height="12" rx="2" fill="#7a4a2f" />
          </g>
          <circle cx="145" cy="141" r="7" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'camera' ? (
        <g>
          <rect x="122" y="102" width="24" height="17" rx="3" fill="#2c3444" />
          <rect x="126" y="98" width="8" height="6" rx="2" fill="#2c3444" />
          <circle cx="134" cy="111" r="6" fill="#6b7d96" stroke="#18202a" strokeWidth="1.5" />
          <circle cx="134" cy="111" r="2.5" fill="#18202a" />
          <circle cx="133" cy="121" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'paintbrush' ? (
        <g>
          <path d="M138 128 L155 96" stroke="#8a5428" strokeWidth="4" strokeLinecap="round" />
          <path d="M155 96 L159 88" stroke="#c9cdd4" strokeWidth="5" strokeLinecap="round" />
          <path d="M159 88 Q166 80 169 91 Q164 97 157 95 Z" fill={accent} />
          <circle cx="138" cy="128" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'basketball' ? (
        <g>
          <circle cx="148" cy="139" r="14" fill="#d97a36" stroke="#a55622" strokeWidth="2" />
          <path d="M148 125 Q142 139 148 153 M134 139 H162" stroke="#a55622" strokeWidth="1.6" fill="none" />
          <circle cx="138" cy="141" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'guitar' ? (
        <g>
          <path d="M62 92 L98 130" stroke="#7a4a2f" strokeWidth="8" strokeLinecap="round" />
          <rect x="54" y="80" width="12" height="14" rx="2" fill="#5b3a24" transform="rotate(35 60 87)" />
          <ellipse cx="112" cy="140" rx="22" ry="17" fill="#b97b4f" />
          <ellipse cx="112" cy="140" rx="14" ry="10" fill="#8a5428" opacity=".5" />
          <circle cx="112" cy="138" r="5" fill="#2b1e16" />
          <path d="M62 94 L112 138" stroke="#efe3c8" strokeWidth="1.5" />
          <circle cx="62" cy="93" r="7.5" fill={outfit.skin} />
          <circle cx="112" cy="146" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'shield' ? (
        <g>
          <path d="M48 104 Q48 96 62 94 Q76 96 76 104 V128 Q76 145 62 153 Q48 145 48 128 Z" fill={accent} stroke="#5c6878" strokeWidth="2.5" />
          <path d="M62 103 V143" stroke="#f6efdc" strokeWidth="2" opacity=".7" />
          <path d="M50 113 H74" stroke="#f6efdc" strokeWidth="2" opacity=".7" />
          <circle cx="58" cy="126" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'rocket' ? (
        <g>
          <path d="M138 72 Q149 86 145 118 H131 Q127 86 138 72 Z" fill="#e6edf5" stroke="#8a97a8" strokeWidth="2" />
          <path d="M138 72 Q134 82 134 88 H142 Q142 82 138 72 Z" fill={accent} />
          <circle cx="138" cy="94" r="6" fill="#7fb0d8" stroke="#8a97a8" strokeWidth="1.5" />
          <path d="M131 108 L122 122 L133 118 Z M145 108 L154 122 L143 118 Z" fill={accent} />
          <path d="M134 120 Q138 132 142 120 Q138 126 134 120 Z" fill="#f5a623" />
          <circle cx="138" cy="126" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'telescope' ? (
        <g>
          <g transform="rotate(12 124 72)">
            <rect x="108" y="66" width="44" height="11" rx="5" fill="#c9a23b" />
            <rect x="146" y="64" width="8" height="15" rx="3" fill="#8a6a1f" />
            <rect x="104" y="68" width="8" height="7" rx="2" fill="#2c3444" />
          </g>
          <circle cx="126" cy="82" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'skateboard' ? (
        <g>
          <rect x="139" y="94" width="13" height="66" rx="6" fill="#3d6fa8" />
          <rect x="141" y="104" width="9" height="46" rx="4" fill={accent} opacity=".7" />
          <circle cx="145" cy="101" r="4" fill="#2b2630" />
          <circle cx="145" cy="153" r="4" fill="#2b2630" />
          <circle cx="138" cy="128" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'violin' ? (
        <g>
          <path d="M78 94 L112 124" stroke="#7a4a2f" strokeWidth="7" strokeLinecap="round" />
          <rect x="72" y="86" width="9" height="13" rx="2" fill="#5b3a24" transform="rotate(40 76 92)" />
          <ellipse cx="122" cy="132" rx="21" ry="15" fill="#b97b4f" transform="rotate(-22 122 132)" />
          <ellipse cx="122" cy="132" rx="12" ry="8" fill="#8a5428" opacity=".55" transform="rotate(-22 122 132)" />
          <circle cx="122" cy="130" r="4" fill="#2b1e16" />
          <path d="M78 98 L122 132" stroke="#efe3c8" strokeWidth="1.5" />
          <path d="M96 96 L146 152" stroke="#d9c4a3" strokeWidth="2" />
          <circle cx="78" cy="95" r="7.5" fill={outfit.skin} />
          <circle cx="122" cy="140" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'chefpan' ? (
        <g>
          <circle cx="146" cy="124" r="14" fill="#3d4a58" stroke="#2b3440" strokeWidth="2" />
          <circle cx="146" cy="122" r="10" fill="#5b6b7c" />
          <rect x="124" y="130" width="16" height="5" rx="2" fill="#7a4a2f" transform="rotate(20 132 132)" />
          <circle cx="138" cy="128" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'nunchucks' ? (
        <g>
          <rect x="129" y="108" width="6" height="20" rx="3" fill="#7a4a2f" transform="rotate(-28 132 118)" />
          <rect x="135" y="128" width="6" height="20" rx="3" fill="#7a4a2f" transform="rotate(28 138 138)" />
          <path d="M136 120 Q146 124 141 131" stroke="#c9cdd4" strokeWidth="1.5" fill="none" />
          <circle cx="133" cy="121" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'axe' ? (
        <g>
          <path d="M138 104 V150" stroke="#7a4a2f" strokeWidth="5" strokeLinecap="round" />
          <path d="M136 109 Q120 101 116 113 Q122 121 136 117 Z" fill="#cfd8e3" stroke="#8a97a8" strokeWidth="1.5" />
          <circle cx="138" cy="132" r="7.5" fill={outfit.skin} />
        </g>
      ) : null}

      {holding === 'book' ? (
        <>
          <circle cx="84" cy="139" r="7.5" fill={outfit.skin} />
          <circle cx="116" cy="139" r="7.5" fill={outfit.skin} />
        </>
      ) : holding === 'laptop' || holding === 'guitar' || holding === 'violin' || holding === 'shield' ? null : (
        <circle cx="62" cy="141" r="7.5" fill={outfit.skin} />
      )}
      {['book', 'laptop', 'guitar', 'violin', 'potion', 'mic', 'sword', 'camera', 'paintbrush', 'basketball', 'rocket', 'telescope', 'skateboard', 'chefpan', 'nunchucks', 'axe'].includes(holding) ? null : (
        <circle cx="138" cy="141" r="7.5" fill={outfit.skin} />
      )}
    </svg>
  )
}

function BaseDetails({ baseId, outfit, accent }: { baseId: string; outfit: Outfit; accent: string }) {
  if (baseId === 'explorer') {
    return (
      <g>
        <path d="M82 100 Q100 108 118 100 L116 111 Q100 119 84 111 Z" fill={accent} />
        <path d="M86 108 L114 145" stroke="#5c3f2b" strokeWidth="6" strokeLinecap="round" />
        <rect x="108" y="140" width="18" height="14" rx="4" fill="#6d4c33" />
      </g>
    )
  }
  if (baseId === 'scientist') {
    return (
      <g>
        <path d="M82 100 L88 118 L94 104 Z" fill={outfit.alt} />
        <path d="M118 100 L112 118 L106 104 Z" fill={outfit.alt} />
        <rect x="108" y="123" width="13" height="12" rx="2" fill="none" stroke={outfit.alt} strokeWidth="2" />
        <rect x="93" y="118" width="4" height="4" rx="1" fill="#5b9be0" />
        <rect x="93" y="126" width="4" height="4" rx="1" fill="#5b9be0" />
      </g>
    )
  }
  if (baseId === 'artist') {
    return (
      <g>
        <path d="M84 112 H116 V146 H84 Z" fill={accent} opacity=".85" />
        <circle cx="91" cy="123" r="3" fill="#f6efdc" />
        <circle cx="101" cy="132" r="2.5" fill="#3d6fa8" />
        <circle cx="109" cy="120" r="2" fill="#e9b949" />
      </g>
    )
  }
  if (baseId === 'athlete') {
    return (
      <g>
        <rect x="82" y="116" width="36" height="5" rx="2" fill="#f6efdc" opacity=".85" />
        <path d="M96 126 H104 L102 141 H98 Z" fill="#f6efdc" opacity=".85" />
      </g>
    )
  }
  if (baseId === 'astronaut') {
    return (
      <g>
        <rect x="88" y="111" width="24" height="15" rx="3" fill={outfit.alt} />
        <circle cx="94" cy="118" r="2" fill="#e46945" />
        <circle cx="100" cy="118" r="2" fill="#7bc47f" />
        <rect x="87" y="105" width="26" height="4" rx="2" fill={accent} />
      </g>
    )
  }
  if (baseId === 'wizard') {
    return (
      <g>
        <path d="M86 104 Q100 112 114 104" stroke={accent} strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M80 111 L70 148 L82 151 L88 118 Z" fill={outfit.alt} opacity=".6" />
        <path d="M120 111 L130 148 L118 151 L112 118 Z" fill={outfit.alt} opacity=".6" />
      </g>
    )
  }
  if (baseId === 'chef') {
    return (
      <g>
        <path d="M84 100 Q100 110 116 100 L112 108 Q100 114 88 108 Z" fill="#d8574a" />
        <circle cx="94" cy="119" r="2" fill="#8a8f98" />
        <circle cx="94" cy="128" r="2" fill="#8a8f98" />
        <circle cx="94" cy="137" r="2" fill="#8a8f98" />
        <circle cx="106" cy="119" r="2" fill="#8a8f98" />
        <circle cx="106" cy="128" r="2" fill="#8a8f98" />
        <circle cx="106" cy="137" r="2" fill="#8a8f98" />
        <rect x="84" y="144" width="32" height="5" rx="2" fill="#dfe3e7" />
      </g>
    )
  }
  if (baseId === 'musician') {
    return (
      <g>
        <path d="M86 104 L118 148" stroke="#c9a23b" strokeWidth="5" strokeLinecap="round" />
        <path d="M104 118 L99 126 L105 126 L100 136 L110 123 L103 123 Z" fill={accent} />
        <rect x="84" y="144" width="32" height="5" rx="2" fill={outfit.alt} />
      </g>
    )
  }
  if (baseId === 'detective') {
    return (
      <g>
        <path d="M82 100 L90 118 L96 104 Z" fill={outfit.alt} />
        <path d="M118 100 L110 118 L104 104 Z" fill={outfit.alt} />
        <path d="M97 108 H103 L105 118 H95 Z" fill="#6b3f35" />
        <path d="M80 135 H120" stroke="#5b4530" strokeWidth="6" />
        <rect x="95" y="132" width="10" height="7" rx="2" fill="#c9a23b" />
        <path d="M76 122 Q80 148 78 160 H122 Q120 148 124 122 Z" fill={outfit.shirt} opacity=".55" />
      </g>
    )
  }
  if (baseId === 'knight') {
    return (
      <g>
        <path d="M82 100 Q100 108 118 100 L116 112 Q100 120 84 112 Z" fill={outfit.alt} />
        <circle cx="72" cy="108" r="11" fill={outfit.alt} />
        <circle cx="128" cy="108" r="11" fill={outfit.alt} />
        <path d="M90 118 H110 L108 138 H92 Z" fill={outfit.alt} opacity=".5" />
        <path d="M100 118 V138" stroke="#5c6878" strokeWidth="3" />
        <rect x="82" y="142" width="36" height="6" rx="2" fill="#5c6878" />
      </g>
    )
  }
  if (baseId === 'pirate') {
    return (
      <g>
        <path d="M82 100 L94 116 L100 104 L106 116 L118 100 L116 146 H84 Z" fill={outfit.alt} opacity=".85" />
        <path d="M94 106 H106 L103 118 H97 Z" fill="#f3ead8" />
        <path d="M80 113 L120 145" stroke={accent} strokeWidth="7" strokeLinecap="round" />
        <rect x="82" y="142" width="36" height="6" rx="2" fill="#2b1e16" />
        <rect x="95" y="141" width="10" height="8" rx="2" fill="#e9b949" />
      </g>
    )
  }
  if (baseId === 'ninja') {
    return (
      <g>
        <path d="M82 104 L118 132" stroke={outfit.alt} strokeWidth="7" strokeLinecap="round" />
        <path d="M118 104 L82 132" stroke={outfit.alt} strokeWidth="7" strokeLinecap="round" opacity=".75" />
        <rect x="82" y="140" width="36" height="7" rx="3" fill="#15151c" />
        <path d="M84 143 H116" stroke={accent} strokeWidth="2" />
        <path d="M114 143 L122 150 L118 140 Z" fill="#15151c" />
      </g>
    )
  }
  if (baseId === 'doctor') {
    return (
      <g>
        <path d="M90 102 L100 114 L110 102 L108 100 H92 Z" fill={outfit.alt} />
        <path d="M88 106 Q88 126 100 130 Q112 126 112 106" stroke="#3d5560" strokeWidth="3" fill="none" />
        <circle cx="100" cy="133" r="5" fill="#8a97a8" />
        <rect x="105" y="120" width="12" height="12" rx="2" fill="none" stroke={outfit.alt} strokeWidth="2" />
        <rect x="84" y="144" width="32" height="5" rx="2" fill={outfit.alt} />
      </g>
    )
  }
  if (baseId === 'viking') {
    return (
      <g>
        <path d="M74 100 Q82 112 92 104 Q100 116 108 104 Q118 112 126 100 L122 111 Q100 119 78 111 Z" fill="#d9c4a3" />
        <path d="M80 112 L120 112" stroke={outfit.alt} strokeWidth="6" />
        <rect x="82" y="136" width="36" height="8" rx="2" fill="#3f3630" />
        <rect x="94" y="134" width="12" height="12" rx="2" fill="#c9a23b" />
        <circle cx="100" cy="140" r="3" fill="#7a5a3f" />
      </g>
    )
  }
  return null
}

function Hat({ id, accent }: { id: string; accent: string }) {
  if (id === 'cap') {
    return (
      <g>
        <path d="M73 49 Q72 30 100 30 Q128 30 127 49 Z" fill="#3468a8" />
        <path d="M92 44 H143 Q147 44 147 48 Q147 52 143 52 H92 Z" fill="#2a558c" />
        <circle cx="100" cy="30" r="3" fill="#2a558c" />
      </g>
    )
  }
  if (id === 'graduate') {
    return (
      <g>
        <path d="M79 42 H121 V51 H79 Z" fill="#2c3444" />
        <path d="M59 37 L100 23 L141 37 L100 50 Z" fill="#1f2735" />
        <path d="M138 37 V55" stroke="#e9b949" strokeWidth="2" />
        <circle cx="138" cy="56" r="3" fill="#e9b949" />
      </g>
    )
  }
  if (id === 'wizardhat') {
    return (
      <g>
        <path d="M100 3 Q88 33 72 47 H128 Q112 33 100 3 Z" fill="#5b3fa3" />
        <ellipse cx="100" cy="47" rx="39" ry="7" fill="#4b3388" />
        <rect x="82" y="42" width="36" height="6" rx="3" fill="#e9b949" />
        <circle cx="116" cy="29" r="2.5" fill="#e9b949" />
        <circle cx="108" cy="38" r="1.8" fill="#e9b949" />
      </g>
    )
  }
  if (id === 'headphones') {
    return (
      <g>
        <path d="M74 58 Q74 28 100 28 Q126 28 126 58" stroke="#2c3444" strokeWidth="7" fill="none" strokeLinecap="round" />
        <rect x="66" y="54" width="11" height="21" rx="5" fill="#2c3444" />
        <rect x="123" y="54" width="11" height="21" rx="5" fill="#2c3444" />
        <rect x="68" y="58" width="7" height="13" rx="3" fill={accent} />
        <rect x="125" y="58" width="7" height="13" rx="3" fill={accent} />
      </g>
    )
  }
  if (id === 'crown') {
    return (
      <g>
        <path d="M74 46 L80 28 L90 39 L100 23 L110 39 L120 28 L126 46 Z" fill="#e9b949" stroke="#c08a1d" strokeWidth="1.5" />
        <rect x="74" y="44" width="52" height="6" rx="2" fill="#e9b949" />
        <circle cx="100" cy="33" r="2" fill="#d64545" />
        <circle cx="85" cy="40" r="1.5" fill="#3d6fa8" />
        <circle cx="115" cy="40" r="1.5" fill="#3d6fa8" />
      </g>
    )
  }
  if (id === 'beanie') {
    return (
      <g>
        <path d="M73 48 Q73 28 100 28 Q127 28 127 48 Z" fill="#3d6fa8" />
        <rect x="71" y="42" width="58" height="9" rx="4" fill="#2a558c" />
        <circle cx="100" cy="24" r="5" fill="#e9b949" />
      </g>
    )
  }
  if (id === 'cowboy') {
    return (
      <g>
        <ellipse cx="100" cy="47" rx="47" ry="8" fill="#8a5a32" />
        <path d="M79 45 Q80 27 91 29 L100 21 L109 29 Q120 27 121 45 Z" fill="#a97443" />
        <rect x="80" y="40" width="40" height="5" rx="2" fill="#5c3a1f" />
      </g>
    )
  }
  if (id === 'party') {
    return (
      <g>
        <path d="M100 10 L126 46 H74 Z" fill="#e45d91" />
        <path d="M87 29 L113 29 L119 36 H81 Z" fill="#f5d36b" />
        <path d="M81 39 L119 39 L123 45 H77 Z" fill="#6cc4c9" />
        <circle cx="100" cy="9" r="4.5" fill="#f5d36b" />
      </g>
    )
  }
  if (id === 'beret') {
    return (
      <g>
        <path d="M68 41 Q74 24 100 24 Q126 24 132 41 Q116 35 100 37 Q84 35 68 41 Z" fill={accent} />
        <path d="M70 42 Q84 36 100 38 Q116 36 130 42 Q116 46 100 46 Q84 46 70 42 Z" fill="#2b2630" opacity=".25" />
        <path d="M99 25 Q98 19 102 17" stroke={accent} strokeWidth="2" fill="none" strokeLinecap="round" />
      </g>
    )
  }
  if (id === 'knighthelm') {
    return (
      <g>
        <path d="M72 55 Q72 26 100 26 Q128 26 128 55 V78 H72 Z" fill="#9aa6b8" stroke="#5c6878" strokeWidth="2" />
        <rect x="80" y="55" width="40" height="10" rx="3" fill="#2b2630" />
        <path d="M82 62 H118" stroke="#c6d0df" strokeWidth="1.5" />
        <path d="M100 52 V78" stroke="#5c6878" strokeWidth="3" />
        <circle cx="100" cy="42" r="3" fill="#5c6878" />
      </g>
    )
  }
  if (id === 'astrohelmet') {
    return (
      <g>
        <ellipse cx="100" cy="62" rx="37" ry="35" fill="rgba(190,225,255,.28)" stroke="#e3e9f1" strokeWidth="3" />
        <path d="M69 87 Q100 97 131 87" stroke="#c6d0df" strokeWidth="4" fill="none" />
        <path d="M78 40 Q86 30 98 29" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
      </g>
    )
  }
  if (id === 'piratehat') {
    return (
      <g>
        <path d="M57 46 Q100 15 143 46 Q129 42 100 55 Q71 42 57 46 Z" fill="#2b2630" />
        <path d="M80 44 Q100 27 120 44 Q100 38 80 44 Z" fill="#3b3542" />
        <path d="M63 46 Q100 57 137 46" stroke="#e9b949" strokeWidth="2" fill="none" />
        <circle cx="100" cy="36" r="4" fill="#e9b949" />
      </g>
    )
  }
  if (id === 'flowercrown') {
    return (
      <g>
        <path d="M74 44 Q100 30 126 44" stroke="#4f7a3a" strokeWidth="3" fill="none" />
        {[78, 90, 102, 114, 126].map((x, index) => (
          <g key={x}>
            <circle cx={x} cy={index % 2 ? 40 : 43} r="5" fill={['#e45d91', '#f5d36b', '#ffffff', accent, '#e45d91'][index]} />
            <circle cx={x} cy={index % 2 ? 40 : 43} r="2" fill="#f5d36b" />
          </g>
        ))}
      </g>
    )
  }
  if (id === 'tophat') {
    return (
      <g>
        <ellipse cx="100" cy="45" rx="39" ry="7" fill="#2b2630" />
        <rect x="76" y="16" width="48" height="30" rx="4" fill="#2b2630" />
        <rect x="76" y="36" width="48" height="7" fill={accent} />
        <rect x="91" y="37" width="10" height="5" rx="1" fill="#e9b949" />
      </g>
    )
  }
  return null
}
