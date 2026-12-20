import { Orchestra } from '../audio'

/**
 * Studio sound wrapper extending Orchestra with volume scaling, autoplay-safe
 * unlock, visibilitychange ducking, reactive UI ticks, boost ignition cues,
 * Myvi double-honk Easter egg, and royal Nusantara gong fanfares.
 */
export class StarflagSoundscape {
  private core = new Orchestra()
  private fxCtx?: AudioContext
  private fxMaster?: GainNode
  private volume = 0.75
  private hidden = false

  get active() {
    return this.core.active
  }

  private ensureFx() {
    if (!this.fxCtx) {
      const ctx = (this.fxCtx = new AudioContext())
      const comp = ctx.createDynamicsCompressor()
      comp.threshold.value = -14
      comp.ratio.value = 4
      const eq = ctx.createBiquadFilter()
      eq.type = 'lowshelf'
      eq.frequency.value = 200
      eq.gain.value = 2.5
      const g = (this.fxMaster = ctx.createGain())
      g.gain.value = this.effectiveGain()
      g.connect(eq).connect(comp).connect(ctx.destination)
    }
    if (this.fxCtx.state === 'suspended') void this.fxCtx.resume()
  }

  private effectiveGain() {
    return this.core.active && !this.hidden ? this.volume * 0.65 : 0
  }

  private syncFx() {
    if (this.fxMaster && this.fxCtx) {
      this.fxMaster.gain.setTargetAtTime(this.effectiveGain(), this.fxCtx.currentTime, 0.06)
    }
  }

  toggle() {
    this.core.toggle()
    if (this.core.active) this.ensureFx()
    this.syncFx()
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v))
    this.syncFx()
  }

  getVolume() {
    return this.volume
  }

  setHidden(hidden: boolean) {
    this.hidden = hidden
    this.syncFx()
  }

  flight(speed: number, boost: number, lift: number, parked: boolean) {
    this.core.flight(speed, boost, lift, parked || this.hidden)
  }

  warp() {
    this.core.warp()
  }

  celebrate() {
    this.core.celebrate()
  }

  private pulse(hz: number, endHz: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0, pan = 0) {
    if (!this.core.active || this.hidden) return
    this.ensureFx()
    const c = this.fxCtx!
    const t = c.currentTime + delay
    const osc = c.createOscillator()
    const env = c.createGain()
    const panner = c.createStereoPanner()
    panner.pan.value = Math.max(-1, Math.min(1, pan))
    osc.type = type
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), t + dur)
    env.gain.setValueAtTime(0.0001, t)
    env.gain.linearRampToValueAtTime(vol, t + 0.012)
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(env).connect(panner).connect(this.fxMaster!)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  playUiTick(pitch = 1) {
    this.pulse(680 * pitch, 820 * pitch, 0.065, 0.06, 'sine')
  }

  playBoostEngage() {
    this.pulse(92, 260, 0.28, 0.14, 'sawtooth', 0, -0.25)
    this.pulse(184, 520, 0.22, 0.08, 'triangle', 0.03, 0.25)
  }

  playMoodShift() {
    this.pulse(330, 328, 0.55, 0.08, 'triangle', 0, -0.35)
    this.pulse(495, 492, 0.7, 0.065, 'sine', 0.09, 0.35)
  }

  playMyviHorn(pan = 0) {
    // Classic Malaysian double-honk "Pinn! Pinn!" with 3D camera-relative spatial pan
    this.pulse(440, 438, 0.13, 0.13, 'sawtooth', 0, pan)
    this.pulse(554, 551, 0.13, 0.11, 'sawtooth', 0, pan)
    this.pulse(440, 438, 0.18, 0.13, 'sawtooth', 0.18, pan)
    this.pulse(554, 551, 0.18, 0.11, 'sawtooth', 0.18, pan)
  }

  playBeaconPing(pan = 0, distance = 100) {
    const att = Math.max(0.15, Math.min(1, 220 / Math.max(40, distance)))
    this.pulse(587.33, 584, 0.35, 0.07 * att, 'sine', 0, pan)
    this.pulse(880, 876, 0.28, 0.04 * att, 'triangle', 0.06, pan)
  }

  playEasterEggChime() {
    const notes = [293.66, 369.99, 440, 587.33, 739.99]
    notes.forEach((hz, i) => {
      const pan = (i - 2) * 0.32
      this.pulse(hz, hz * 0.996, 1.3, 0.09, 'triangle', i * 0.09, pan)
      this.pulse(hz * 2.01, hz * 2, 0.7, 0.03, 'sine', i * 0.09, -pan)
    })
  }
}
