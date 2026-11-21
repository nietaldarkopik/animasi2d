import { describe, expect, it } from 'vitest'
import { evalAll } from '../anim'
import { migrate } from '../movie'
import type { Layer, ProjectDoc, SceneDocument, SpriteClip } from '../types'
import { evalSpriteClip, findPack, newSpriteLayer, normalizeSpriteClip, parseSpriteAtlasManifest, spriteFrameAt } from './spritePackRuntime'

const cell = (id: string, i: number) => ({ id, x: (i % 4) * 1024, y: Math.floor(i / 4) * 1024, width: 1024, height: 1024 })
const manifest = {
  format: 'animasi2d.character-sprite-atlas', format_version: 1,
  frame: { width: 1024, height: 1024, pivot: { x: 512, y: 900 } },
  atlas: { width: 4096, height: 2048, columns: 4, rows: 2 },
  animations: {
    walk: { fps: 12, loop: true, frames: Array.from({ length: 6 }, (_, i) => cell(`walk_${i}`, i)) },
    wave: { fps: 12, loop: false, frames: Array.from({ length: 4 }, (_, i) => cell(`wave_${i}`, i)) },
  },
}
const clip = (over: Partial<SpriteClip> = {}): SpriteClip => ({ packId: 1, characterId: 9, resource: 'builder', animation: 'walk', facing: 'front', outfitId: 'base', start: 0, speed: 1, ...over })
const walk = { fps: 12, loop: true, frameCount: 6 }
const idx = (c: SpriteClip, f: number, fps = 30, a = walk) => spriteFrameAt(c, a, f, fps)

describe('manifest validation', () => {
  it('accepts a valid manifest and rejects bad fps / empty animations / wrong frame size', () => {
    expect(() => parseSpriteAtlasManifest(manifest)).not.toThrow()
    expect(() => parseSpriteAtlasManifest({ ...manifest, animations: { a: { fps: 0, frames: manifest.animations.walk.frames } } })).toThrow(/FPS/)
    expect(() => parseSpriteAtlasManifest({ ...manifest, animations: { a: { fps: 12, frames: [] } } })).toThrow(/tidak memiliki frame/)
    expect(() => parseSpriteAtlasManifest({ ...manifest, frame: { width: 512, height: 512 } })).toThrow(/1024/)
  })
})

describe('frame selection from the timeline', () => {
  it('converts project fps (30) to sprite fps (12): a sprite frame lasts 2.5 timeline frames', () => {
    const seq = Array.from({ length: 11 }, (_, f) => idx(clip(), f))
    expect(seq).toEqual([0, 0, 0, 1, 1, 2, 2, 2, 3, 3, 4])
  })
  it('honours the start frame (hidden before it, frame 0 at it)', () => {
    expect(idx(clip({ start: 10 }), 9)).toBeNull()
    expect(idx(clip({ start: 10 }), 10)).toBe(0)
    expect(idx(clip({ start: 10 }), 10 + 30)).toBe(12 % 6)
  })
  it('hides the clip after its duration', () => {
    expect(idx(clip({ duration: 15 }), 14)).not.toBeNull()
    expect(idx(clip({ duration: 15 }), 15)).toBeNull()
  })
  it('loops', () => {
    expect(idx(clip(), 15)).toBe(0) // 0.5 s * 12 fps = 6 -> wraps to 0
    expect(idx(clip(), 30)).toBe(0)
    expect(idx(clip(), 33)).toBe(Math.floor(1.1 * 12) % 6)
  })
  it('non-looping holds the last frame (manifest flag and clip override)', () => {
    const wave = { fps: 12, loop: false, frameCount: 4 }
    expect(idx(clip({ animation: 'wave' }), 300, 30, wave)).toBe(3)
    expect(idx(clip({ loop: false }), 300)).toBe(5)
    expect(idx(clip({ animation: 'wave', loop: true }), 30, 30, wave)).toBe(0)
  })
  it('playback speed scales sprite time', () => {
    expect(idx(clip({ speed: 2 }), 5)).toBe(Math.floor((5 / 30) * 2 * 12) % 6)
    expect(idx(clip({ speed: 0.5 }), 15)).toBe(Math.floor((15 / 30) * 0.5 * 12) % 6)
    expect(idx(clip({ speed: -3 }), 5)).toBe(idx(clip({ speed: 1 }), 5)) // invalid speed falls back to 1
  })
  it('seeking is stateless: any visiting order gives the same frame, and returning to frame 0 gives frame 0', () => {
    const c = clip({ start: 2 })
    const expected = new Map([40, 3, 99, 0, 17].map((f) => [f, idx(c, f)]))
    for (const f of [40, 3, 99, 0, 17, 40, 0, 99]) expect(idx(c, f)).toBe(expected.get(f))
    expect(idx(clip(), 0)).toBe(0)
  })
  it('fractional timeline frames work (real-time recording)', () => {
    expect(idx(clip(), 2.4)).toBe(0)
    expect(idx(clip(), 2.6)).toBe(1)
  })
})

describe('pivot and missing packs', () => {
  it('uses the manifest pivot unless the clip overrides it', () => {
    expect(evalSpriteClip(clip(), manifest, 0, 30)!.pivot).toEqual({ x: 512, y: 900 })
    expect(evalSpriteClip(clip({ pivot: { x: 100, y: 200 } }), manifest, 0, 30)!.pivot).toEqual({ x: 100, y: 200 })
  })
  it('evaluates the atlas rectangle of the chosen frame', () => {
    expect(evalSpriteClip(clip({ animation: 'wave' }), manifest, 6, 30)!.frame).toMatchObject({ id: 'wave_2', x: 2048, y: 0 })
  })
  it('falls back to the first animation for an unknown id, and to null for an unusable manifest', () => {
    expect(evalSpriteClip(clip({ animation: 'nope' }), manifest, 0, 30)!.animation).toBe('walk')
    expect(evalSpriteClip(clip(), { broken: true }, 0, 30)).toBeNull()
  })
  it('finds a pack by id, else by same character + outfit + facing, else null (missing pack)', () => {
    const packs = [
      { id: 5, character_id: 9, outfit_id: 'base', facing: 'front' },
      { id: 6, character_id: 9, outfit_id: 'school', facing: 'right' },
    ]
    expect(findPack(packs, clip({ packId: 6 }))!.id).toBe(6)
    expect(findPack(packs, clip({ packId: 99 }))!.id).toBe(5) // re-imported pack
    expect(findPack(packs, clip({ packId: 99, characterId: 1 }))).toBeNull()
    expect(findPack([], clip())).toBeNull()
  })
})

describe('scene serialization', () => {
  const pack = { id: 3, character_id: 9, outfit_id: 'base', facing: 'front' as const, name: 'Uki', sha256: 'abc', manifest }
  it('creates a layer that survives JSON + migrate unchanged', () => {
    const layer = newSpriteLayer(pack, 'card', { width: 1280, height: 720 }, 'L1', 12)
    expect(layer.type).toBe('sprite')
    expect(layer.sprite).toMatchObject({ packId: 3, characterId: 9, resource: 'card', animation: 'walk', start: 12, speed: 1 })
    const doc: ProjectDoc = { schema: 2, settings: { width: 1280, height: 720, fps: 30 }, audio: [], scenes: [{ id: 's', name: 'S', duration: 3, background: '#fff', transition: null, layers: [layer] }] }
    const back = migrate(JSON.parse(JSON.stringify(doc)))
    expect(back.scenes[0].layers[0]).toEqual(layer)
  })
  it('normalizes hand-edited clips and keeps unusable layers instead of dropping them', () => {
    expect(normalizeSpriteClip({ packId: 1, characterId: 2, animation: 'a', speed: 99, start: -4, facing: 'up' })).toMatchObject({ speed: 8, start: 0, facing: 'front', resource: 'builder', outfitId: 'base' })
    expect(normalizeSpriteClip({ nope: 1 })).toBeUndefined()
    const raw = { schema: 2, settings: { width: 1, height: 1, fps: 24 }, audio: [], scenes: [{ id: 's', name: 'S', duration: 1, background: '#fff', transition: null, layers: [{ id: 'x', type: 'sprite', name: 'x', x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1, visible: true, locked: false }] }] }
    expect(migrate(raw).scenes[0].layers).toHaveLength(1)
  })
})

describe('preview / export consistency', () => {
  it('export times (t * projectFps, any export fps) select the same frames as the timeline frames they represent', () => {
    for (const projectFps of [24, 30]) {
      const c = clip({ start: 5, speed: 1.25 })
      for (const exportFps of [24, 30, 60]) {
        for (let i = 0; i < 4 * exportFps; i++) {
          const t = i / exportFps
          // the editor plays frame = t * fps; ExportDialog.renderAt hands sync() exactly t * project fps as well
          expect(spriteFrameAt(c, walk, t * projectFps, projectFps)).toBe(spriteFrameAt(c, walk, (i * projectFps) / exportFps, projectFps))
        }
      }
      for (let f = 0; f < 100; f++) {
        expect(spriteFrameAt(c, walk, (f / projectFps) * projectFps, projectFps)).toBe(spriteFrameAt(c, walk, f, projectFps))
      }
    }
  })
})

describe('compatibility with rig animation', () => {
  const base = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1, visible: true, locked: false }
  it('a sprite layer next to a keyframed bone rig leaves the rig evaluation untouched', () => {
    const rig: Layer = { ...base, id: 'b', type: 'bone', name: 'b', length: 100, keyframes: { rotation: [{ f: 0, v: 0, e: 'linear' }, { f: 10, v: 90, e: 'linear' }] } }
    const sprite = newSpriteLayer({ id: 3, character_id: 9, outfit_id: 'base', facing: 'front', name: 'Uki', sha256: 'abc', manifest }, 'builder', { width: 1280, height: 720 }, 's')
    const settings = { width: 1280, height: 720, fps: 30, duration: 1, background: '#fff' }
    const withSprite: SceneDocument = { schema: 1, settings, layers: [rig, sprite] }
    const without: SceneDocument = { schema: 1, settings, layers: [rig] }
    for (const f of [0, 5, 10]) {
      expect(evalAll(withSprite, f).get('b')).toEqual(evalAll(without, f).get('b'))
      expect(evalAll(withSprite, f).get('s')!.sprite).toEqual(sprite.sprite)
    }
    expect(evalAll(withSprite, 5).get('b')!.rotation).toBeCloseTo(45)
  })
})
