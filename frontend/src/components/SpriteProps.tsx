import { useEffect, useState } from 'react'
import { ensureSpritePacks, packForClip, spritePacksOf, subscribeSpritePacks } from '../builder/spritePackStore'
import { resolveSpriteAnimation } from '../builder/spritePackRuntime'
import { totalFrames } from '../anim'
import { useEditor } from '../store'
import type { Layer, SpriteClip } from '../types'

/** Re-renders when the sprite-pack registry changes (packs finished loading). */
export function useSpritePackRegistry(clip: SpriteClip | undefined) {
  const [, bump] = useState(0)
  useEffect(() => subscribeSpritePacks(() => bump((n) => n + 1)), [])
  useEffect(() => { if (clip) void ensureSpritePacks(clip.characterId, clip.resource).catch(() => {}) }, [clip?.characterId, clip?.resource]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Properties of a sprite clip: pack (outfit + facing), animation, timing, loop and pivot. Position / scale / rotation use the normal fields. */
export function SpriteProps({ layer }: { layer: Layer }) {
  const clip = layer.sprite
  const doc = useEditor((s) => s.doc)
  const updateLayer = useEditor((s) => s.updateLayer)
  useSpritePackRegistry(clip)
  if (!clip || !doc) return null
  const set = (patch: Partial<SpriteClip>, key = 'sprite:' + layer.id) => updateLayer(layer.id, { sprite: { ...clip, ...patch } }, key)
  const pack = packForClip(clip)
  const siblings = spritePacksOf(clip.characterId)
  const outfits = [...new Map(siblings.map((p) => [p.outfit_id, p.outfit_name])).entries()]
  const facings = [...new Set(siblings.filter((p) => p.outfit_id === clip.outfitId).map((p) => p.facing))]
  let anims: string[] = []
  let manifestPivot = { x: 512, y: 1024 }
  let animInfo = ''
  if (pack) {
    try {
      const res = resolveSpriteAnimation(pack.manifest, clip.animation)
      anims = Object.keys((pack.manifest as { animations: object }).animations)
      manifestPivot = res.pivot
      animInfo = `${res.frames.length} frame @ ${res.fps} fps · ${(res.loop ? 'loop' : 'sekali')} (manifest)`
    } catch (e) { animInfo = (e as Error).message }
  }
  const choose = (outfitId: string, facing: SpriteClip['facing']) => {
    const next = siblings.find((p) => p.outfit_id === outfitId && p.facing === facing) ?? siblings.find((p) => p.outfit_id === outfitId)
    if (next) set({ packId: next.id, sha256: next.sha256, outfitId: next.outfit_id, facing: next.facing, animation: (next.manifest as { animations: Record<string, unknown> }).animations[clip.animation] ? clip.animation : Object.keys((next.manifest as { animations: object }).animations)[0] })
  }
  const total = totalFrames(doc)
  const num = (v: number, fn: (n: number) => void, min: number, max: number, step = 1) => (
    <input type="number" value={v} min={min} max={max} step={step} onChange={(e) => { const n = e.target.valueAsNumber; if (Number.isFinite(n)) fn(Math.min(max, Math.max(min, n))) }} />
  )
  return (
    <section>
      <h3>Sprite animation</h3>
      {!pack && <p className="error small" role="alert">Sprite pack tidak ditemukan (dihapus atau karakter tidak tersedia). Layer disembunyikan; ekspor akan ditolak sampai diperbaiki.</p>}
      {pack && (
        <>
          <label className="field"><span>Outfit</span>
            <select value={clip.outfitId} onChange={(e) => choose(e.target.value, clip.facing)}>
              {outfits.map(([id, name]) => <option key={id} value={id}>{name || id}</option>)}
            </select>
          </label>
          <label className="field"><span>Arah (facing)</span>
            <select value={clip.facing} onChange={(e) => choose(clip.outfitId, e.target.value as SpriteClip['facing'])}>
              {facings.map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </label>
          <label className="field"><span>Animation ID</span>
            <select value={clip.animation} onChange={(e) => set({ animation: e.target.value })}>
              {anims.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <p className="muted small">{animInfo}</p>
        </>
      )}
      <div className="grid2">
        <label className="field"><span>Start (frame)</span>{num(clip.start, (n) => set({ start: Math.round(n) }), 0, total)}</label>
        <label className="field"><span>Durasi (frame)</span>
          {num(clip.duration ?? Math.max(1, total - clip.start), (n) => set({ duration: Math.round(n) }), 1, 100000)}
        </label>
        <label className="field"><span>Kecepatan ×</span>{num(clip.speed, (n) => set({ speed: n }), 0.05, 8, 0.05)}</label>
        <label className="field"><span>Loop</span>
          <select value={clip.loop === undefined ? 'manifest' : clip.loop ? 'on' : 'off'} onChange={(e) => { const v = e.target.value; const { loop: _l, ...rest } = clip; updateLayer(layer.id, { sprite: v === 'manifest' ? rest : { ...rest, loop: v === 'on' } }, 'sprite:' + layer.id) }}>
            <option value="manifest">Ikuti manifest</option><option value="on">Loop</option><option value="off">Sekali (tahan frame akhir)</option>
          </select>
        </label>
        <label className="field"><span>Pivot X (px)</span>{num(clip.pivot?.x ?? manifestPivot.x, (n) => set({ pivot: { x: n, y: clip.pivot?.y ?? manifestPivot.y } }), -2048, 3072)}</label>
        <label className="field"><span>Pivot Y (px)</span>{num(clip.pivot?.y ?? manifestPivot.y, (n) => set({ pivot: { x: clip.pivot?.x ?? manifestPivot.x, y: n } }), -2048, 3072)}</label>
      </div>
      <div className="row" style={{ gap: 4 }}>
        <button onClick={() => set({ duration: undefined as unknown as number })} title="Klip berjalan sampai akhir scene">Durasi: sampai akhir scene</button>
        <button disabled={!clip.pivot} onClick={() => { const { pivot: _p, ...rest } = clip; updateLayer(layer.id, { sprite: rest }, 'sprite:' + layer.id) }}>Pivot bawaan</button>
      </div>
      <p className="muted small">Frame mengikuti timeline proyek (FPS proyek → FPS animasi), jadi scrub, play, dan ekspor selalu menampilkan frame yang sama.</p>
    </section>
  )
}
