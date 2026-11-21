import type { Layer, SpriteClip } from '../types'

export interface SpriteAtlasFrame {
  id: string
  x: number
  y: number
  width: number
  height: number
}

export interface SpriteAtlasAnimation {
  fps: number
  loop?: boolean
  frames: SpriteAtlasFrame[]
}

export interface SpriteAtlasManifest {
  format: 'animasi2d.character-sprite-atlas'
  format_version: 1
  frame: { width: number; height: number; pivot?: { x: number; y: number } }
  atlas: { width: number; height: number; columns: number; rows: number }
  animations: Record<string, SpriteAtlasAnimation>
}

export interface ResolvedSpriteAnimation {
  id: string
  fps: number
  loop: boolean
  pivot: { x: number; y: number }
  frameWidth: number
  frameHeight: number
  frames: SpriteAtlasFrame[]
}

export function parseSpriteAtlasManifest(value: unknown): SpriteAtlasManifest {
  if (!value || typeof value !== 'object') throw new Error('Manifest sprite atlas tidak valid.')
  const manifest = value as Partial<SpriteAtlasManifest>
  if (manifest.format !== 'animasi2d.character-sprite-atlas' || manifest.format_version !== 1) {
    throw new Error('Format manifest sprite atlas tidak didukung.')
  }
  if (!manifest.frame || manifest.frame.width !== 1024 || manifest.frame.height !== 1024) {
    throw new Error('Ukuran frame manifest harus 1024 × 1024.')
  }
  if (!manifest.atlas || !Number.isInteger(manifest.atlas.width) || !Number.isInteger(manifest.atlas.height)) {
    throw new Error('Dimensi atlas tidak valid.')
  }
  if (!manifest.animations || typeof manifest.animations !== 'object' || !Object.keys(manifest.animations).length) {
    throw new Error('Manifest tidak memiliki animasi.')
  }
  for (const [name, animation] of Object.entries(manifest.animations)) {
    if (!animation || !Array.isArray(animation.frames) || !animation.frames.length) {
      throw new Error(`Animasi "${name}" tidak memiliki frame.`)
    }
    if (!Number.isFinite(animation.fps) || animation.fps < 1 || animation.fps > 60) {
      throw new Error(`FPS animasi "${name}" tidak valid.`)
    }
    for (const frame of animation.frames) {
      if (!frame || !frame.id || frame.width !== 1024 || frame.height !== 1024
        || !Number.isInteger(frame.x) || !Number.isInteger(frame.y)
        || frame.x < 0 || frame.y < 0
        || frame.x + frame.width > manifest.atlas.width
        || frame.y + frame.height > manifest.atlas.height) {
        throw new Error(`Frame pada animasi "${name}" berada di luar atlas atau tidak valid.`)
      }
    }
  }
  return manifest as SpriteAtlasManifest
}

export function resolveSpriteAnimation(manifestValue: unknown, animationId?: string): ResolvedSpriteAnimation {
  const manifest = parseSpriteAtlasManifest(manifestValue)
  const id = animationId && manifest.animations[animationId] ? animationId : Object.keys(manifest.animations)[0]
  const animation = manifest.animations[id]
  return {
    id,
    fps: animation.fps,
    loop: animation.loop !== false,
    pivot: manifest.frame.pivot ?? { x: 512, y: 1024 },
    frameWidth: manifest.frame.width,
    frameHeight: manifest.frame.height,
    frames: animation.frames,
  }
}

// ---- timeline-driven playback (shared by editor preview, scrubbing and export) -------------------------------------------

/** The part of a clip the evaluator needs. */
export interface ClipTiming { start: number; duration?: number; speed: number; loop?: boolean }

/**
 * Index of the atlas frame to show at a scene frame, or null when the clip is not visible (before its start, past its duration).
 * Pure: depends only on its arguments, never on a ticker. `timelineFrame` may be fractional (real-time recording).
 *   seconds = (timelineFrame - start) / projectFps * speed;   index = floor(seconds * animationFps)
 */
export function spriteFrameAt(clip: ClipTiming, anim: { fps: number; loop: boolean; frameCount: number }, timelineFrame: number, projectFps: number): number | null {
  if (!(anim.frameCount > 0) || !(projectFps > 0)) return null
  const elapsed = timelineFrame - clip.start
  if (elapsed < -1e-6) return null
  if (clip.duration !== undefined && elapsed >= clip.duration - 1e-6) return null
  const speed = Number.isFinite(clip.speed) && clip.speed > 0 ? clip.speed : 1
  const raw = Math.floor((Math.max(0, elapsed) / projectFps) * speed * anim.fps + 1e-6)
  const loop = clip.loop ?? anim.loop
  return loop ? raw % anim.frameCount : Math.min(raw, anim.frameCount - 1)
}

/** Pack of a clip: by id, else (pack deleted / re-imported) the same character's pack with the same outfit and facing. */
export function findPack<P extends { id: number; character_id: number; outfit_id: string; facing: string }>(packs: Iterable<P>, clip: Pick<SpriteClip, 'packId' | 'characterId' | 'outfitId' | 'facing'>): P | null {
  let alt: P | null = null
  for (const p of packs) {
    if (p.id === clip.packId) return p
    if (!alt && p.character_id === clip.characterId && p.outfit_id === clip.outfitId && p.facing === clip.facing) alt = p
  }
  return alt
}

export interface SpriteFrameRef { frame: SpriteAtlasFrame; pivot: { x: number; y: number }; frameWidth: number; frameHeight: number; animation: string }

/** Everything the renderer needs for a clip at a scene frame; null = draw nothing (hidden, or the manifest is unusable). */
export function evalSpriteClip(clip: SpriteClip, manifest: unknown, timelineFrame: number, projectFps: number): SpriteFrameRef | null {
  let res: ResolvedSpriteAnimation
  try { res = resolveSpriteAnimation(manifest, clip.animation) } catch { return null }
  const i = spriteFrameAt(clip, { fps: res.fps, loop: res.loop, frameCount: res.frames.length }, timelineFrame, projectFps)
  if (i === null) return null
  return { frame: res.frames[i], pivot: clip.pivot ?? res.pivot, frameWidth: res.frameWidth, frameHeight: res.frameHeight, animation: res.id }
}

/** A new sprite layer for `pack`, centred horizontally with its feet at ~88% of the scene height. */
export function newSpriteLayer(pack: { id: number; character_id: number; outfit_id: string; facing: SpriteClip['facing']; name: string; sha256: string; manifest: unknown }, resource: SpriteClip['resource'], settings: { width: number; height: number }, id: string, start = 0): Layer {
  const res = resolveSpriteAnimation(pack.manifest)
  const k = Math.round(((settings.height * 0.7) / res.frameHeight) * 1000) / 1000
  return {
    id, type: 'sprite', name: `Sprite: ${pack.name}`, x: Math.round(settings.width / 2), y: Math.round(settings.height * 0.88),
    scaleX: k, scaleY: k, rotation: 0, opacity: 1, visible: true, locked: false,
    sprite: { packId: pack.id, characterId: pack.character_id, resource, sha256: pack.sha256, animation: res.id, facing: pack.facing, outfitId: pack.outfit_id, start, speed: 1 },
  }
}

/** Defensive clean-up of a stored clip (hand-edited / older documents); returns undefined when unusable. */
export function normalizeSpriteClip(raw: unknown): SpriteClip | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const c = raw as Partial<SpriteClip>
  if (!Number.isInteger(c.packId) || !Number.isInteger(c.characterId) || typeof c.animation !== 'string') return undefined
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
  return {
    packId: c.packId!, characterId: c.characterId!, resource: c.resource === 'card' ? 'card' : 'builder',
    ...(typeof c.sha256 === 'string' ? { sha256: c.sha256 } : {}),
    animation: c.animation, facing: (['front', 'right', 'left', 'back'] as const).includes(c.facing as never) ? c.facing! : 'front',
    outfitId: typeof c.outfitId === 'string' ? c.outfitId : 'base',
    start: Math.max(0, Math.round(num(c.start, 0))),
    ...(c.duration !== undefined && num(c.duration, 0) >= 1 ? { duration: Math.round(c.duration) } : {}),
    speed: Math.min(8, Math.max(0.05, num(c.speed, 1))),
    ...(typeof c.loop === 'boolean' ? { loop: c.loop } : {}),
    ...(c.pivot && Number.isFinite(c.pivot.x) && Number.isFinite(c.pivot.y) ? { pivot: { x: c.pivot.x, y: c.pivot.y } } : {}),
  }
}
