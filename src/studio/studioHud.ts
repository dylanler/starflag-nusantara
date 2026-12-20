import { COSMIC_MOODS, type CosmicAtmosphere, type CosmicMoodId } from './atmosphere'
import type { StarflagEasterEggs } from './easterEggs'
import type { StarflagPerfTelemetry } from './perfGovernor'

export interface StarflagStudioHudOpts {
  atmosphere: CosmicAtmosphere
  eggs: StarflagEasterEggs
  getVolume: () => number
  setVolume: (v: number) => void
  onMoodChange: (id: CosmicMoodId) => void
  onUiTick: () => void
  onToggleClean: () => void
}

/**
 * Hidden-by-default Studio Director / Photo Mode HUD for Starflag: Nusantara 2157.
 * Toggled via F2 or a sleek matching square nav icon next to Help.
 */
export function installStarflagStudioHud(opts: StarflagStudioHudOpts) {
  let open = false
  const nav = document.querySelector('#hud header nav')
  const trigger = document.createElement('button')
  trigger.className = 'square studio-btn'
  trigger.id = 'studio-trigger'
  trigger.title = 'Studio Director (F2)'
  trigger.setAttribute('aria-label', 'Studio Director (F2)')
  trigger.setAttribute('aria-expanded', 'false')
  trigger.innerHTML = `<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" fill="none" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.2" fill="currentColor"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2.2" fill="currentColor"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="11" cy="17" r="2.2" fill="currentColor"/></svg>`
  nav?.append(trigger)

  const drawer = document.createElement('aside')
  drawer.id = 'studio-drawer'
  drawer.hidden = true
  drawer.setAttribute('aria-label', 'Studio Director')
  drawer.innerHTML = `
    <div class="sd-head">
      <div>
        <div class="sd-kicker">STUDIO DIRECTOR · F2</div>
        <h3>Nusantara 2157</h3>
      </div>
      <button id="sd-close" class="square sd-mini" aria-label="Close Studio Director">×</button>
    </div>

    <div class="sd-section">
      <div class="sd-label">Cosmic Lighting Mood</div>
      <div class="sd-moods">
        ${COSMIC_MOODS.map(
          (m) =>
            `<button class="sd-mood${m.id === opts.atmosphere.currentMood ? ' active' : ''}" data-mood="${m.id}">${m.name}</button>`,
        ).join('')}
      </div>
    </div>

    <div class="sd-section sd-sliders">
      <label class="sd-row">
        <span>Exposure</span><output id="sd-exp-val">1.02</output>
        <input id="sd-exp" type="range" min="-0.3" max="0.4" step="0.02" value="0" />
      </label>
      <label class="sd-row">
        <span>Nebula & Bloom</span><output id="sd-atm-val">100%</output>
        <input id="sd-atm" type="range" min="0.4" max="1.6" step="0.05" value="1" />
      </label>
      <label class="sd-row">
        <span>Flight Feel</span><output id="sd-feel-val">1.00×</output>
        <input id="sd-feel" type="range" min="0.65" max="1.5" step="0.05" value="1" />
      </label>
      <label class="sd-row">
        <span>Master Audio</span><output id="sd-vol-val">${Math.round(opts.getVolume() * 100)}%</output>
        <input id="sd-vol" type="range" min="0" max="100" step="2" value="${Math.round(opts.getVolume() * 100)}" />
      </label>
    </div>

    <div class="sd-section">
      <button id="sd-photo" class="sd-photo-btn">Clean Photo Mode (H)</button>
    </div>

    <div class="sd-section">
      <div class="sd-label-row">
        <span class="sd-label">Nusantara 2157 Secrets</span>
        <strong id="sd-egg-count">0/5</strong>
      </div>
      <ul class="sd-eggs" id="sd-eggs"></ul>
    </div>

    <div class="sd-perf" id="sd-perf">60 FPS · 16.7ms · ultra</div>
  `
  document.body.append(drawer)

  const eggList = drawer.querySelector<HTMLUListElement>('#sd-eggs')!
  const eggCount = drawer.querySelector<HTMLElement>('#sd-egg-count')!
  const perfEl = drawer.querySelector<HTMLElement>('#sd-perf')!
  const expInput = drawer.querySelector<HTMLInputElement>('#sd-exp')!
  const expVal = drawer.querySelector<HTMLOutputElement>('#sd-exp-val')!
  const atmInput = drawer.querySelector<HTMLInputElement>('#sd-atm')!
  const atmVal = drawer.querySelector<HTMLOutputElement>('#sd-atm-val')!
  const feelInput = drawer.querySelector<HTMLInputElement>('#sd-feel')!
  const feelVal = drawer.querySelector<HTMLOutputElement>('#sd-feel-val')!
  const volInput = drawer.querySelector<HTMLInputElement>('#sd-vol')!
  const volVal = drawer.querySelector<HTMLOutputElement>('#sd-vol-val')!

  function renderEggs() {
    const items = opts.eggs.getSummary()
    const found = items.filter((i) => i.found).length
    eggCount.textContent = `${found}/${items.length}`
    eggList.innerHTML = items
      .map(
        (item) => `<li class="${item.found ? 'found' : ''}">
          <span class="sd-dot"></span>
          <div><strong>${item.found ? item.title : 'Classified Signal'}</strong><small>${item.found ? item.subtitle : item.hint}</small></div>
        </li>`,
      )
      .join('')
  }
  renderEggs()

  function setOpen(next: boolean) {
    open = next
    drawer.hidden = !open
    trigger.setAttribute('aria-expanded', String(open))
    if (open) renderEggs()
    opts.onUiTick()
  }

  trigger.onclick = () => setOpen(!open)
  drawer.querySelector<HTMLButtonElement>('#sd-close')!.onclick = () => setOpen(false)

  drawer.querySelectorAll<HTMLButtonElement>('.sd-mood').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.mood as CosmicMoodId
      opts.atmosphere.setMood(id)
      opts.onMoodChange(id)
      drawer.querySelectorAll('.sd-mood').forEach((b) => b.classList.toggle('active', b === btn))
      expVal.value = (opts.atmosphere.getPreset().exposure + opts.atmosphere.exposureOffset).toFixed(2)
    }
  })

  expInput.oninput = () => {
    opts.atmosphere.exposureOffset = Number(expInput.value)
    expVal.value = (opts.atmosphere.getPreset().exposure + opts.atmosphere.exposureOffset).toFixed(2)
  }
  atmInput.oninput = () => {
    opts.atmosphere.atmosphereScale = Number(atmInput.value)
    atmVal.value = `${Math.round(opts.atmosphere.atmosphereScale * 100)}%`
  }
  feelInput.oninput = () => {
    opts.atmosphere.feelScale = Number(feelInput.value)
    feelVal.value = `${opts.atmosphere.feelScale.toFixed(2)}×`
  }
  volInput.oninput = () => {
    const v = Number(volInput.value) / 100
    opts.setVolume(v)
    volVal.value = `${Math.round(v * 100)}%`
  }
  drawer.querySelector<HTMLButtonElement>('#sd-photo')!.onclick = () => {
    setOpen(false)
    opts.onToggleClean()
  }

  return {
    isOpen: () => open,
    toggle: () => setOpen(!open),
    refreshEggs: renderEggs,
    updatePerf(p: StarflagPerfTelemetry) {
      if (!open) return
      perfEl.textContent = `${p.fps} FPS · ${p.frameMs}ms · ${p.drawCalls} draws · ${(p.triangles / 1000).toFixed(0)}k tris · DPR ${p.dpr}`
    },
  }
}
