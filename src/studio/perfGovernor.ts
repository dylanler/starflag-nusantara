import type * as T from 'three'
import type { CosmicMoodId } from './atmosphere'

export interface StarflagPerfTelemetry {
  fps: number
  frameMs: number
  drawCalls: number
  triangles: number
  geometries: number
  textures: number
  dpr: number
  qualityTier: 'ultra' | 'high' | 'balanced'
  easterEggsFound: number
  mood: CosmicMoodId
}

declare global {
  interface Window {
    __STUDIO_PERF__?: StarflagPerfTelemetry
  }
}

export class StarflagPerfGovernor {
  private emaMs = 16.67
  private lastPublish = 0
  private slowFrames = 0
  private fastFrames = 0
  private scale = 1
  private snapshot: StarflagPerfTelemetry = {
    fps: 60,
    frameMs: 16.7,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    dpr: 1,
    qualityTier: 'ultra',
    easterEggsFound: 0,
    mood: 'songket',
  }

  getScale() {
    return this.scale
  }

  getSnapshot() {
    return this.snapshot
  }

  tick(
    now: number,
    rawDtSec: number,
    renderer: T.WebGLRenderer,
    sceneCalls: number,
    sceneTris: number,
    eggsFound: number,
    mood: CosmicMoodId,
    isSoftware: boolean,
  ): number | null {
    const ms = Math.min(100, Math.max(4, rawDtSec * 1000))
    this.emaMs = this.emaMs * 0.9 + ms * 0.1

    let nextScale: number | null = null
    if (!isSoftware) {
      if (this.emaMs > 22) {
        this.slowFrames++
        this.fastFrames = 0
      } else if (this.emaMs < 15.5) {
        this.fastFrames++
        this.slowFrames = 0
      }
      if (this.slowFrames > 22 && this.scale > 0.7) {
        this.scale = Math.max(0.7, Number((this.scale - 0.125).toFixed(3)))
        this.slowFrames = 0
        nextScale = this.scale
      } else if (this.fastFrames > 55 && this.scale < 1) {
        this.scale = Math.min(1, Number((this.scale + 0.125).toFixed(3)))
        this.fastFrames = 0
        nextScale = this.scale
      }
    }

    if (now - this.lastPublish >= 240 || this.lastPublish === 0) {
      this.lastPublish = now
      const info = renderer.info
      const tier = this.scale >= 0.95 ? 'ultra' : this.scale >= 0.8 ? 'high' : 'balanced'
      this.snapshot = {
        fps: Math.min(120, Math.round(1000 / Math.max(1, this.emaMs))),
        frameMs: Number(this.emaMs.toFixed(1)),
        drawCalls: sceneCalls || info.render.calls,
        triangles: sceneTris || info.render.triangles,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
        dpr: Number(renderer.getPixelRatio().toFixed(2)),
        qualityTier: tier,
        easterEggsFound: eggsFound,
        mood,
      }
      window.__STUDIO_PERF__ = this.snapshot
    }

    return nextScale
  }
}
