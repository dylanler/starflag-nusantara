export type StarflagEggId =
  | 'space_myvi'
  | 'kopi_nine'
  | 'wau_harmonic'
  | 'merdeka_salute'
  | 'keris_overdrive'

export interface StarflagEggDef {
  id: StarflagEggId
  title: string
  subtitle: string
  hint: string
}

export const STARFLAG_EGGS: readonly StarflagEggDef[] = [
  {
    id: 'space_myvi',
    title: 'King of the Galaxy (Myvi 2157)',
    subtitle: 'Flashing high-beams across Nusantara low orbit',
    hint: 'Spot the rogue orbital Myvi shuttle or press B to flash high-beams',
  },
  {
    id: 'kopi_nine',
    title: 'Kopi-9 Regular',
    subtitle: 'Zero-G Teh Tarik Kurang Manis ordered!',
    hint: 'Warp into orbit around Kopi-9 Orbital Kopitiam',
  },
  {
    id: 'wau_harmonic',
    title: 'Wau Bulan Astral Chord',
    subtitle: 'Celestial Kelantan bamboo wind resonance',
    hint: 'Visit the Wau Nebula or type W-A-U in flight',
  },
  {
    id: 'merdeka_salute',
    title: 'Merdeka 1957–2157 Salute',
    subtitle: 'Bicentenary beacon & Jalur Gemilang honor',
    hint: 'Reach Merdeka Beacon Dyson Spire or plant a holo-flag',
  },
  {
    id: 'keris_overdrive',
    title: 'Taming Sari Plasma Overdrive',
    subtitle: 'Mythic golden aura across K.D. Hang Tuah',
    hint: 'Enter Konami code or tap K three times',
  },
] as const

const STORAGE_KEY = 'starflag-nusantara:easter-eggs:v1'
const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'KeyB',
  'KeyA',
]

export class StarflagEasterEggs {
  private found = new Set<StarflagEggId>()
  private listeners: Array<(egg: StarflagEggDef, isNew: boolean) => void> = []
  private seq: string[] = []
  private wauSeq: string[] = []
  private kTaps: number[] = []

  constructor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as unknown
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (STARFLAG_EGGS.some((e) => e.id === item)) this.found.add(item as StarflagEggId)
          }
        }
      }
    } catch {
      /* Storage unavailable */
    }
  }

  onUnlock(fn: (egg: StarflagEggDef, isNew: boolean) => void) {
    this.listeners.push(fn)
  }

  has(id: StarflagEggId) {
    return this.found.has(id)
  }

  getFoundCount() {
    return this.found.size
  }

  getSummary() {
    return STARFLAG_EGGS.map((e) => ({ ...e, found: this.found.has(e.id) }))
  }

  unlock(id: StarflagEggId): boolean {
    const def = STARFLAG_EGGS.find((e) => e.id === id)
    if (!def) return false
    const isNew = !this.found.has(id)
    if (isNew) {
      this.found.add(id)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.found]))
      } catch {
        /* Ignore storage quota errors */
      }
    }
    if (isNew || id === 'keris_overdrive' || id === 'space_myvi') {
      for (const fn of this.listeners) fn(def, isNew)
    }
    return isNew
  }

  handleKey(code: string) {
    this.seq.push(code)
    if (this.seq.length > KONAMI.length) this.seq.shift()
    if (this.seq.length === KONAMI.length && KONAMI.every((k, i) => this.seq[i] === k)) {
      this.seq.length = 0
      this.unlock('keris_overdrive')
      return
    }

    this.wauSeq.push(code)
    if (this.wauSeq.length > 3) this.wauSeq.shift()
    if (this.wauSeq.length === 3 && this.wauSeq[0] === 'KeyW' && this.wauSeq[1] === 'KeyA' && this.wauSeq[2] === 'KeyU') {
      this.wauSeq.length = 0
      this.unlock('wau_harmonic')
    }

    if (code === 'KeyK') {
      const now = performance.now()
      this.kTaps = this.kTaps.filter((t) => now - t < 1600)
      this.kTaps.push(now)
      if (this.kTaps.length >= 3) {
        this.kTaps.length = 0
        this.unlock('keris_overdrive')
      }
    }
  }
}
