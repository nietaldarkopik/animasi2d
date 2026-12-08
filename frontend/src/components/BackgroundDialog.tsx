import { useEffect, useState } from 'react'
import { api } from '../api'
import { absUrl, backgroundPng } from '../builder/render'
import type { LibAsset, LibCategory } from '../builder/types'
import { uid, useEditor } from '../store'

/** Pick a location (school, home, park…) from the library and place it as the bottom, locked layer of the active scene. */
export function BackgroundDialog({ projectId, onClose }: { projectId: number; onClose: () => void }) {
  const s = useEditor()
  const [bgs, setBgs] = useState<LibAsset[] | null>(null)
  const [cats, setCats] = useState<LibCategory[]>([])
  const [catFilter, setCatFilter] = useState('')
  const [orient, setOrient] = useState<'all' | 'landscape' | 'portrait'>('all')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    Promise.all([api.libAssets({ kind: 'background' }), api.libCategories()]).then(([a, c]) => { setBgs(a); setCats(c) }).catch((e) => setError((e as Error).message))
  }, [])

  async function use(a: LibAsset) {
    if (!s.doc) return
    setBusy(a.id); setError(''); setNote('')
    try {
      const { width: W, height: H } = s.doc.settings
      const asset = await api.uploadAsset(projectId, await backgroundPng(a, W, H), `latar-${a.key ?? a.id}.png`)
      useEditor.getState().addAsset(asset)
      useEditor.getState().edit((d) => {
        // replace a previous location layer instead of stacking them
        d.layers = d.layers.filter((l) => !l.name.startsWith('Latar: '))
        d.layers.unshift({ id: uid(), type: 'image', name: `Latar: ${a.name}`, assetId: asset.id, x: W / 2, y: H / 2, scaleX: 1, scaleY: 1, rotation: 0, opacity: 1, visible: true, locked: true })
      })
      setNote(`Latar “${a.name}” dipasang di scene aktif (layer paling bawah, terkunci).`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const catName = (slug: string) => cats.find((c) => c.slug === slug)?.name ?? slug
  const bgCats = cats.filter((c) => c.kind === 'background')
  const qLower = q.trim().toLowerCase()
  const filtered = (bgs ?? []).filter((a) => {
    if (catFilter && a.category !== catFilter) return false
    if (orient === 'landscape' && a.height > a.width) return false
    if (orient === 'portrait' && a.width >= a.height) return false
    if (qLower && !`${a.name} ${a.tags.join(' ')}`.toLowerCase().includes(qLower)) return false
    return true
  })
  return (
    <div className="modal" onClick={() => busy === null && onClose()}>
      <div role="dialog" aria-modal="true" className="card dialog wide" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '88vh', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="row between">
          <h2 style={{ margin: 0 }}>Latar / lokasi ({filtered.length})</h2>
          <button onClick={onClose} disabled={busy !== null}>Tutup</button>
        </div>
        <p className="muted small" style={{ margin: 0 }}>Pilih lokasi untuk scene aktif. Gambar dibuat sesuai ukuran kanvas proyek. Tambah lokasi sendiri atau dengan AI di halaman Library Aset.</p>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} style={{ width: 'auto' }} aria-label="Filter kategori latar">
            <option value="">Semua kategori</option>
            {bgCats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
          <select value={orient} onChange={(e) => setOrient(e.target.value as 'all' | 'landscape' | 'portrait')} style={{ width: 'auto' }} aria-label="Filter rasio">
            <option value="all">Semua rasio</option>
            <option value="landscape">16:9 Landscape</option>
            <option value="portrait">9:16 Portrait</option>
          </select>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari tempat / tag…" style={{ flex: 1, minWidth: 160 }} aria-label="Cari latar" />
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        {note && <p className="small" style={{ color: 'var(--ok)', margin: 0 }}>{note}</p>}
        <div style={{ overflow: 'auto', flex: 1, minHeight: 160 }}>
          {bgs === null ? <p className="muted">Memuat…</p> : filtered.length === 0 ? <p className="muted">Tidak ada lokasi yang cocok.</p> : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 12 }}>
              {filtered.map((a) => {
                const isPortrait = a.height > a.width
                return (
                  <button key={a.id} disabled={busy !== null} onClick={() => void use(a)} style={{ padding: 6, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <img src={absUrl(a.url)} alt={a.name} style={{ width: '100%', aspectRatio: isPortrait ? '9 / 16' : '16 / 9', maxHeight: 160, objectFit: 'cover', borderRadius: 4, background: '#11161f' }} loading="lazy" />
                    <div className="small">
                      <strong>{a.name}</strong><br />
                      <span className="muted">{catName(a.category)} · {isPortrait ? '9:16' : '16:9'}{busy === a.id ? ' · memasang…' : ''}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
