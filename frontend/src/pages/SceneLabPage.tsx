import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { api } from '../api'
import { absUrl } from '../builder/render'
import type { LibAsset } from '../builder/types'
import { AppNav } from '../components/AppNav'

type Kind = 'place' | 'prop' | 'character'
type Shape = 'box' | 'sphere' | 'cylinder' | 'plane' | 'model'
interface SceneItem {
  id: string
  name: string
  kind: Kind
  shape: Shape
  x: number; y: number; z: number
  width: number; height: number; depth: number
  color: string
  imageData?: string
  modelUrl?: string
  libraryAssetId?: number
}
interface SceneDraft { placeName: string; items: SceneItem[] }

const KEY = 'cm_three_scene_lab_v1'
const uid = () => Math.random().toString(36).slice(2, 10)
const starter = (): SceneDraft => ({
  placeName: 'Kamar mandi',
  items: [
    { id: 'floor', name: 'Lantai', kind: 'place', shape: 'box', x: 0, y: -0.12, z: 0, width: 8, height: .2, depth: 7, color: '#777f89' },
    { id: 'back-wall', name: 'Dinding belakang', kind: 'place', shape: 'box', x: 0, y: 1.7, z: -3.45, width: 8, height: 3.4, depth: .12, color: '#c8d1d8' },
    { id: 'left-wall', name: 'Dinding kiri', kind: 'place', shape: 'box', x: -3.95, y: 1.7, z: 0, width: .12, height: 3.4, depth: 7, color: '#b8c4ce' },
    { id: 'door', name: 'Pintu', kind: 'prop', shape: 'box', x: 2.5, y: 1.05, z: -3.36, width: 1.25, height: 2.1, depth: .08, color: '#80583d' },
    { id: 'sink', name: 'Wastafel', kind: 'prop', shape: 'box', x: -2.2, y: .75, z: -2.5, width: 1.1, height: .22, depth: .55, color: '#e8edf0' },
    { id: 'mirror', name: 'Cermin', kind: 'prop', shape: 'box', x: -2.2, y: 1.8, z: -3.35, width: .9, height: 1, depth: .06, color: '#8fc4d7' },
  ],
})


type SavedEnvironment = { id: string; name: string; draft: SceneDraft }
const SAVED_KEY = 'cm_three_scene_lab_presets_v1'
const box = (id: string, name: string, kind: Kind, x: number, y: number, z: number, width: number, height: number, depth: number, color: string): SceneItem =>
  ({ id, name, kind, shape: 'box', x, y, z, width, height, depth, color })
const room = (placeName: string, floorColor: string, wallColor: string, extras: SceneItem[]): SceneDraft => ({
  placeName,
  items: [
    box('floor', 'Lantai', 'place', 0, -.12, 0, 8, .2, 7, floorColor),
    box('back-wall', 'Dinding belakang', 'place', 0, 1.7, -3.45, 8, 3.4, .12, wallColor),
    box('left-wall', 'Dinding kiri', 'place', -3.95, 1.7, 0, .12, 3.4, 7, wallColor),
    ...extras,
  ],
})
const BUILT_IN_PRESETS: { id: string; name: string; create: () => SceneDraft }[] = [
  { id: 'bathroom', name: 'Kamar mandi', create: starter },
  { id: 'classroom', name: 'Ruang kelas', create: () => room('Ruang kelas', '#8c8170', '#e5dfd2', [
    box('board', 'Papan tulis', 'prop', 0, 2.1, -3.34, 3.6, 1.25, .08, '#287c68'),
    box('teacher-desk', 'Meja guru', 'prop', 0, .55, -2.2, 1.8, .9, .8, '#9b7048'),
    box('student-desk-1', 'Meja siswa 1', 'prop', -1.6, .55, .1, 1.2, .9, .7, '#b98958'),
    box('student-desk-2', 'Meja siswa 2', 'prop', 1.6, .55, .1, 1.2, .9, .7, '#b98958'),
    box('door', 'Pintu', 'prop', 3.2, 1.05, -3.35, .9, 2.1, .08, '#80583d'),
    box('window', 'Jendela', 'prop', -2.6, 2, -3.35, 1.5, 1.1, .06, '#8bc4dc'),
  ]) },
  { id: 'bedroom', name: 'Kamar tidur', create: () => room('Kamar tidur', '#8b7968', '#d8c8b7', [
    box('bed-base', 'Rangka tempat tidur', 'prop', -.7, .35, -1.3, 2.8, .55, 2.1, '#805b46'),
    box('mattress', 'Kasur', 'prop', -.7, .72, -1.3, 2.65, .25, 1.95, '#e8e0d7'),
    box('pillow', 'Bantal', 'prop', -.7, .91, -2.05, .85, .18, .55, '#f4f0e9'),
    box('wardrobe', 'Lemari pakaian', 'prop', 2.7, 1.25, -2.9, 1.1, 2.5, .8, '#80583d'),
    box('nightstand', 'Meja samping', 'prop', -2.5, .45, -1.7, .65, .9, .65, '#9a704d'),
    box('window', 'Jendela', 'prop', 0, 2.25, -3.35, 1.8, 1.1, .06, '#8bc4dc'),
  ]) },
  { id: 'living-room', name: 'Ruang tamu', create: () => room('Ruang tamu', '#8b8276', '#ddd8d0', [
    box('sofa-base', 'Sofa', 'prop', 0, .55, -1.8, 3.2, .9, 1.05, '#667f8e'),
    box('sofa-back', 'Sandaran sofa', 'prop', 0, 1.2, -2.25, 3.2, .8, .28, '#526c7b'),
    box('coffee-table', 'Meja tamu', 'prop', 0, .4, .2, 1.8, .15, .9, '#956c4b'),
    box('tv-cabinet', 'Meja TV', 'prop', 0, .45, -3.05, 2.5, .75, .4, '#604b3d'),
    box('tv', 'Televisi', 'prop', 0, 1.35, -3.1, 1.8, 1.05, .12, '#202a35'),
    box('door', 'Pintu', 'prop', 3.1, 1.05, -3.35, .9, 2.1, .08, '#80583d'),
  ]) },
  { id: 'office', name: 'Ruang kantor', create: () => room('Ruang kantor', '#77736d', '#d4d9dc', [
    box('desk', 'Meja kerja', 'prop', 0, .8, -1.5, 2.2, .14, 1.1, '#8b6344'),
    box('desk-leg-a', 'Kaki meja kiri', 'prop', -.9, .38, -1.5, .12, .76, .12, '#494d52'),
    box('desk-leg-b', 'Kaki meja kanan', 'prop', .9, .38, -1.5, .12, .76, .12, '#494d52'),
    box('monitor', 'Monitor', 'prop', 0, 1.55, -1.85, 1.1, .75, .1, '#263443'),
    box('cabinet', 'Lemari arsip', 'prop', 3, 1.15, -2.9, .9, 2.3, .8, '#777f89'),
    box('door', 'Pintu', 'prop', -3, 1.05, -3.35, .9, 2.1, .08, '#80583d'),
  ]) },
  { id: 'park', name: 'Taman', create: () => ({
    placeName: 'Taman',
    items: [
      box('ground', 'Tanah taman', 'place', 0, -.18, 0, 16, .3, 14, '#66834c'),
      box('path', 'Jalur pejalan kaki', 'place', 0, -.01, 1.5, 2.2, .08, 9, '#b6aa91'),
      box('trunk-1', 'Batang pohon kiri', 'prop', -3, 1.1, -2, .45, 2.2, .45, '#765039'),
      { id: 'leaves-1', name: 'Daun pohon kiri', kind: 'prop', shape: 'sphere', x: -3, y: 2.7, z: -2, width: 2.1, height: 2.1, depth: 2.1, color: '#477b48' },
      box('trunk-2', 'Batang pohon kanan', 'prop', 3.2, 1.1, -3, .45, 2.2, .45, '#765039'),
      { id: 'leaves-2', name: 'Daun pohon kanan', kind: 'prop', shape: 'sphere', x: 3.2, y: 2.7, z: -3, width: 2.1, height: 2.1, depth: 2.1, color: '#477b48' },
      box('bench-seat', 'Bangku taman', 'prop', 0, .65, -1.4, 1.8, .14, .55, '#8b603e'),
      box('bench-back', 'Sandaran bangku', 'prop', 0, 1.1, -1.65, 1.8, .75, .12, '#8b603e'),
    ],
  }) },
]
function readSavedPresets(): SavedEnvironment[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY)
    const parsed = raw ? JSON.parse(raw) as SavedEnvironment[] : []
    return Array.isArray(parsed) ? parsed.filter(x => x && x.id && x.name && x.draft?.items) : []
  } catch { return [] }
}

function readDraft(): SceneDraft {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return starter()
    const parsed = JSON.parse(raw) as SceneDraft
    return parsed.placeName && Array.isArray(parsed.items) ? parsed : starter()
  } catch { return starter() }
}
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

export function SceneLabPage() {
  const [draft, setDraft] = useState<SceneDraft>(readDraft)
  const [savedPresets, setSavedPresets] = useState<SavedEnvironment[]>(readSavedPresets)
  const [selectedId, setSelectedId] = useState<string | null>('sink')
  const [prompt, setPrompt] = useState('')
  const [message, setMessage] = useState('Scene tersimpan otomatis di browser ini.')
  const [environmentAssets, setEnvironmentAssets] = useState<LibAsset[]>([])
  const [uploadingEnvironment, setUploadingEnvironment] = useState(false)
  const modelInput = useRef<HTMLInputElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const runtime = useRef<{ renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; controls: OrbitControls; meshes: Map<string, THREE.Object3D>; raf: number } | null>(null)
  const selected = draft.items.find(x => x.id === selectedId) ?? null

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(draft)) }, [draft])
  useEffect(() => {
    api.environments().then(assets => {
      setEnvironmentAssets(assets)
      const byId = new Map(assets.map(asset => [asset.id, asset]))
      const refresh = (items: SceneItem[]) => items.map(item => {
        const asset = item.libraryAssetId ? byId.get(item.libraryAssetId) : undefined
        return asset ? { ...item, modelUrl: asset.url } : item
      })
      setDraft(d => ({ ...d, items: refresh(d.items) }))
      setSavedPresets(presets => presets.map(p => ({ ...p, draft: { ...p.draft, items: refresh(p.draft.items) } })))
    }).catch(() => setMessage('Environment Library belum dapat dimuat.'))
  }, [])
  useEffect(() => { localStorage.setItem(SAVED_KEY, JSON.stringify(savedPresets)) }, [savedPresets])

  useEffect(() => {
    const el = host.current
    if (!el) return
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#202a35')
    const camera = new THREE.PerspectiveCamera(42, 1, .1, 100000)
    camera.position.set(8, 6.5, 10)
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    el.appendChild(renderer.domElement)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.set(0, 1, 0)
    controls.enableDamping = true
    scene.add(new THREE.HemisphereLight(0xe8f2ff, 0x657080, 2))
    const key = new THREE.DirectionalLight(0xffe0bd, 3)
    key.position.set(-4, 8, 5); key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xb4d9ff, 1.2)
    fill.position.set(5, 4, -4); scene.add(fill)
    const grid = new THREE.GridHelper(16, 32, 0x718096, 0x3c4858)
    grid.position.y = -.015; scene.add(grid)
    const meshes = new Map<string, THREE.Object3D>()
    const resize = () => {
      const w = Math.max(1, el.clientWidth), h = Math.max(1, el.clientHeight)
      camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h)
    }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()
    const tick = () => { controls.update(); renderer.render(scene, camera); runtime.current!.raf = requestAnimationFrame(tick) }
    runtime.current = { renderer, scene, camera, controls, meshes, raf: 0 }
    tick()
    return () => {
      cancelAnimationFrame(runtime.current?.raf ?? 0)
      ro.disconnect(); controls.dispose()
      for (const object of meshes.values()) {
        object.traverse(node => {
          const mesh = node as THREE.Mesh
          if (mesh.geometry) mesh.geometry.dispose()
          const material = mesh.material
          if (Array.isArray(material)) material.forEach(m => m.dispose())
          else if (material) material.dispose()
        })
      }
      renderer.dispose(); renderer.domElement.remove(); runtime.current = null
    }
  }, [])

  useEffect(() => {
    const rt = runtime.current
    if (!rt) return
    const alive = new Set(draft.items.map(x => x.id))
    for (const [id, object] of rt.meshes) if (!alive.has(id)) {
      rt.scene.remove(object); object.traverse(node => {
        const mesh = node as THREE.Mesh
        mesh.geometry?.dispose()
        if (Array.isArray(mesh.material)) mesh.material.forEach(m => m.dispose())
        else if (mesh.material) mesh.material.dispose()
      })
      rt.meshes.delete(id)
    }
    for (const item of draft.items) {
      let object = rt.meshes.get(item.id)
      if (!object) {
        if (item.shape === 'model') continue
        let geometry: THREE.BufferGeometry
        if (item.shape === 'sphere') geometry = new THREE.SphereGeometry(.5, 24, 16)
        else if (item.shape === 'cylinder') geometry = new THREE.CylinderGeometry(.5, .5, 1, 24)
        else if (item.shape === 'plane') geometry = new THREE.PlaneGeometry(1, 1)
        else geometry = new THREE.BoxGeometry(1, 1, 1)
        let material: THREE.Material
        if (item.imageData) {
          const texture = new THREE.TextureLoader().load(item.imageData)
          texture.colorSpace = THREE.SRGBColorSpace
          material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide })
        } else material = new THREE.MeshStandardMaterial({ color: item.color, roughness: .78, metalness: .02 })
        const mesh = new THREE.Mesh(geometry, material)
        mesh.castShadow = item.kind !== 'place'; mesh.receiveShadow = true
        object = mesh
        rt.scene.add(object); rt.meshes.set(item.id, object)
      }
      object.position.set(item.x, item.y, item.z)
      object.scale.set(item.width, item.height, item.depth)
      object.rotation.set(0, 0, 0)
      object.traverse(node => {
        const mesh = node as THREE.Mesh
        if (item.shape !== 'model' && mesh.material && !Array.isArray(mesh.material) && 'color' in mesh.material && !item.imageData) {
          (mesh.material as THREE.MeshStandardMaterial).color.set(item.id === selectedId ? '#ffffff' : item.color)
          ;(mesh.material as THREE.MeshStandardMaterial).emissive?.set(item.id === selectedId ? '#26384d' : '#000000')
        }
      })
    }
  }, [draft, selectedId])

  useEffect(() => {
    const rt = runtime.current
    if (!rt) return
    let cancelled = false
    for (const item of draft.items.filter(x => x.shape === 'model' && x.modelUrl && !rt.meshes.has(x.id))) {
      new GLTFLoader().load(absUrl(item.modelUrl!), gltf => {
        if (cancelled) { gltf.scene.traverse(n => { const m = n as THREE.Mesh; m.geometry?.dispose(); if (Array.isArray(m.material)) m.material.forEach(x => x.dispose()); else m.material?.dispose() }); return }
        const model = gltf.scene
        const bounds = new THREE.Box3().setFromObject(model)
        const size = bounds.getSize(new THREE.Vector3())
        const center = bounds.getCenter(new THREE.Vector3())
        // Preserve the GLB's authored dimensions and unit scale; only center its origin.
        model.position.copy(center).multiplyScalar(-1)
        model.traverse(n => { const m = n as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true } })
        const wrapper = new THREE.Group(); wrapper.add(model)
        wrapper.userData.originalDimensions = { width: size.x, height: size.y, depth: size.z }
        wrapper.position.set(item.x, item.y, item.z); wrapper.scale.set(item.width, item.height, item.depth)
        rt.scene.add(wrapper); rt.meshes.set(item.id, wrapper)
        // Frame a newly imported standalone environment so its original dimensions remain usable.
        if (draft.items.length === 1) {
          const radius = Math.max(size.length(), 1)
          const distance = radius / (2 * Math.tan(THREE.MathUtils.degToRad(rt.camera.fov / 2))) * 1.35
          rt.controls.target.set(item.x, item.y, item.z)
          rt.camera.position.set(item.x + distance * .8, item.y + distance * .55, item.z + distance)
          rt.camera.near = Math.max(.01, radius / 10000)
          rt.camera.far = Math.max(100000, radius * 20)
          rt.camera.updateProjectionMatrix()
        }
        setMessage(`GLB "${item.name}" dimuat dengan dimensi asli.`)
      }, undefined, () => setMessage('Gagal memuat GLB dari Environment Library.'))
    }
    return () => { cancelled = true }
  }, [draft])

  const patchItem = (id: string, patch: Partial<SceneItem>) => setDraft(d => ({ ...d, items: d.items.map(x => x.id === id ? { ...x, ...patch } : x) }))
  const addItem = (kind: Kind, shape: Shape = 'box', name?: string, imageData?: string) => {
    const id = uid()
    const item: SceneItem = { id, name: name ?? (kind === 'character' ? 'Karakter baru' : kind === 'place' ? 'Objek tempat' : 'Properti baru'), kind, shape: kind === 'character' ? 'plane' : shape, x: kind === 'character' ? 0 : 0, y: kind === 'character' ? 1 : .5, z: kind === 'character' ? 1 : 0, width: kind === 'character' ? 1.2 : 1, height: kind === 'character' ? 2 : 1, depth: kind === 'character' ? .04 : 1, color: kind === 'character' ? '#ffffff' : '#a6b4c2', ...(imageData ? { imageData } : {}) }
    setDraft(d => ({ ...d, items: [...d.items, item] })); setSelectedId(id)
  }
  const applyPrompt = () => {
    const raw = prompt.trim()
    if (!raw) return
    const p = raw.toLocaleLowerCase('id')
    const next = structuredClone(draft)
    let changed = false
    const target = next.items.find(x => p.includes(x.name.toLocaleLowerCase('id')))
    const color = raw.match(/#(?:[0-9a-f]{3}){1,2}\b/i)?.[0]
    if (/^(ganti nama tempat|ubah nama tempat|nama tempat)/i.test(raw)) {
      next.placeName = raw.replace(/^(ganti nama tempat|ubah nama tempat|nama tempat)\s*(menjadi|:)?\s*/i, '').trim() || next.placeName; changed = true
    } else if (/\b(tambah|buat|letakkan)\b/i.test(p)) {
      const kind: Kind = /arum|seni|uki|riska|karakter/.test(p) ? 'character' : /ruangan|dinding|lantai|tempat/.test(p) ? 'place' : 'prop'
      const name = raw.replace(/^(tolong\s*)?(tambahkan|tambah|buat|letakkan)\s*/i, '').trim().replace(/\s+(di|ke)\s+.*$/i, '') || (kind === 'character' ? 'Karakter baru' : 'Properti baru')
      const id = uid()
      next.items.push({ id, name, kind, shape: kind === 'character' ? 'plane' : 'box', x: 0, y: kind === 'character' ? 1 : .5, z: 0, width: kind === 'character' ? 1.2 : 1, height: kind === 'character' ? 2 : 1, depth: .12, color: color ?? '#a6b4c2' })
      setSelectedId(id); changed = true
    } else if (target && /\b(hapus|hilangkan)\b/.test(p)) {
      next.items = next.items.filter(x => x.id !== target.id); setSelectedId(null); changed = true
    } else if (target && /\b(ubah warna|warnai|ganti warna)\b/.test(p) && color) {
      target.color = color; changed = true; setSelectedId(target.id)
    } else if (target && /\b(geser|pindah|letakkan)\b/.test(p)) {
      const step = /jauh|belakang/.test(p) ? 1.5 : .5
      if (/kiri/.test(p)) target.x -= step
      if (/kanan/.test(p)) target.x += step
      if (/depan/.test(p)) target.z += step
      if (/belakang/.test(p)) target.z -= step
      if (/atas/.test(p)) target.y += step
      if (/bawah/.test(p)) target.y = Math.max(.1, target.y - step)
      changed = true; setSelectedId(target.id)
    } else if (/\b(nama|ganti nama|ubah nama)\b/.test(p) && target) {
      const name = raw.split(/menjadi|jadi|:/i).pop()?.trim()
      if (name) { target.name = name; changed = true; setSelectedId(target.id) }
    }
    if (changed) {
      setDraft(next); setMessage('Instruksi diterapkan ke draft. Periksa hasilnya sebelum melanjutkan.')
    } else setMessage('Instruksi belum dikenali. Coba pola: tambah wastafel; geser wastafel ke kiri; ubah warna pintu #8b5a2b; hapus cermin.')
    setPrompt('')
  }
  const uploadCharacter = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('image/')) { setMessage('File karakter harus berupa gambar.'); return }
    const reader = new FileReader()
    reader.onload = () => addItem('character', 'plane', file.name.replace(/\.[^.]+$/, ''), String(reader.result))
    reader.readAsDataURL(file)
  }
  const loadPreset = (key: string) => {
    const builtIn = BUILT_IN_PRESETS.find(x => x.id === key)
    const saved = savedPresets.find(x => x.id === key)
    const next = builtIn ? builtIn.create() : saved ? structuredClone(saved.draft) : null
    if (!next) return
    setDraft(next); setSelectedId(next.items[0]?.id ?? null)
    setMessage(`Environment "${next.placeName}" dimuat. Kamu bisa mengubahnya tanpa mengubah preset asal.`)
  }
  const saveAsPreset = () => {
    const name = window.prompt('Nama environment baru:', draft.placeName)?.trim()
    if (!name) return
    const entry = { id: uid(), name, draft: { ...structuredClone(draft), placeName: name } }
    setSavedPresets(items => [...items, entry])
    setMessage(`Environment "${name}" disimpan ke preset milikmu.`)
  }
  const exportEnvironment = () => {
    const config = {
      placeName: draft.placeName,
      background: '#202a35',
      floor: false,
      walls: false,
      ambient: 1.4,
      directional: 2.2,
      camera: [8, 6.5, 10],
      objects: draft.items.filter(item => item.kind !== 'character').map(item => ({
        id: item.id, name: item.name,
        shape: item.shape === 'model' ? 'model' : item.shape === 'sphere' || item.shape === 'cylinder' ? item.shape : 'box',
        ...(item.shape === 'model' ? { modelUrl: item.modelUrl } : {}),
        position: [item.x, item.y, item.z],
        rotation: [0, 0, 0],
        scale: [item.width, item.height, item.depth],
        color: item.color,
      })),
    }
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href = url; a.download = `environment-${draft.placeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`; a.click(); URL.revokeObjectURL(url)
    setMessage('Environment diekspor. Impor JSON ini melalui 3D Scene Studio.')
  }
  const importEnvironmentModel = async (file?: File) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.glb')) { setMessage('Gunakan file .glb.'); return }
    setUploadingEnvironment(true)
    try {
      const name = file.name.replace(/\\.glb$/i, '')
      const asset = await api.uploadEnvironment(file, name)
      setEnvironmentAssets(items => [asset, ...items.filter(x => x.id !== asset.id)])
      const item: SceneItem = { id: uid(), name: asset.name, kind: 'place', shape: 'model', x: 0, y: 0, z: 0, width: 1, height: 1, depth: 1, color: '#ffffff', modelUrl: asset.url, libraryAssetId: asset.id }
      setDraft(d => ({ ...d, placeName: asset.name, items: [...d.items, item] }))
      setSelectedId(item.id)
      setMessage(`GLB "${asset.name}" disimpan di Environment Library dan dimuat ke scene.`)
    } catch (e) { setMessage((e as Error).message || 'Gagal mengimpor GLB.') }
    finally { setUploadingEnvironment(false); if (modelInput.current) modelInput.current.value = '' }
  }
  const addLibraryEnvironment = (asset: LibAsset) => {
    const item: SceneItem = { id: uid(), name: asset.name, kind: 'place', shape: 'model', x: 0, y: 0, z: 0, width: 1, height: 1, depth: 1, color: '#ffffff', modelUrl: asset.url, libraryAssetId: asset.id }
    setDraft(d => ({ ...d, placeName: asset.name, items: [...d.items, item] })); setSelectedId(item.id)
    setMessage(`Environment "${asset.name}" ditambahkan dari Library.`)
  }
  const exportDraft = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a')
    a.href = url; a.download = 'scene-3d.json'; a.click(); URL.revokeObjectURL(url)
  }
  const importDraft = async (file?: File) => {
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text()) as SceneDraft
      if (!parsed.placeName || !Array.isArray(parsed.items)) throw new Error('Format scene tidak valid')
      setDraft(parsed); setSelectedId(parsed.items[0]?.id ?? null); setMessage('Scene berhasil dimuat.')
    } catch (e) { setMessage((e as Error).message) }
  }
  const selectedLabel = useMemo(() => selected ? selected.name : 'Belum ada objek dipilih', [selected])

  return <div className="page" style={{ height: '100vh', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
    <header className="topbar" style={{ gap: 14, flexWrap: 'wrap' }}>
      <strong>Scene Lab 3D</strong><AppNav /><span className="spacer" />
      <span className="muted small">Prototype • PixiJS tetap menjadi editor karakter utama</span>
    </header>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 310px', flex: 1, minHeight: 0 }}>
      <main style={{ display: 'flex', flexDirection: 'column', minWidth: 0, background: '#171c24' }}>
        <div className="row" style={{ padding: 10, borderBottom: '1px solid var(--border)' }}>
          <strong>{draft.placeName}</strong><span className="muted small">{draft.items.length} objek</span>
          <label style={{ width: 'auto', minWidth: 160 }}><span className="muted small">Pilih environment</span><select defaultValue="" onChange={e => { if (e.target.value) loadPreset(e.target.value); e.target.value = '' }}><option value="">Muat preset…</option><optgroup label="Preset bawaan">{BUILT_IN_PRESETS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>{savedPresets.length > 0 && <optgroup label="Preset milik saya">{savedPresets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>}</select></label>
          <button onClick={saveAsPreset}>Simpan sebagai preset</button>
          <button className="danger" onClick={() => { if (!window.confirm('Kosongkan seluruh isi scene untuk membuat environment baru?')) return; setDraft({ placeName: 'Environment baru', items: [] }); setSelectedId(null); runtime.current?.camera.position.set(8, 6.5, 10); runtime.current?.controls.target.set(0, 0, 0); setMessage('Scene dikosongkan. Mulai bangun environment baru dari awal.') }}>Reset ruangan</button>
          <input ref={modelInput} type="file" accept=".glb,model/gltf-binary" hidden onChange={e => void importEnvironmentModel(e.target.files?.[0])} />
          <button onClick={() => modelInput.current?.click()} disabled={uploadingEnvironment}>{uploadingEnvironment ? 'Mengunggah GLB…' : 'Import GLB environment'}</button><span className="spacer" />
          <button onClick={() => { runtime.current?.camera.position.set(8, 6.5, 10); runtime.current?.controls.target.set(0, 1, 0) }}>Reset kamera</button>
          <button onClick={exportDraft}>Export JSON</button>
          <button className="primary" onClick={exportEnvironment}>Export untuk 3D Studio</button>
          <label style={{ width: 'auto' }}><span className="muted small">Import JSON</span><input type="file" accept="application/json" onChange={e => void importDraft(e.target.files?.[0])} /></label>
        </div>
        <div ref={host} style={{ flex: 1, minHeight: 260, position: 'relative' }} />
        <div style={{ padding: 12, borderTop: '1px solid var(--border)', display: 'grid', gap: 8 }}>
          <div className="row"><strong>Instruksi scene</strong><span className="muted small">Prompt cepat</span></div>
          <div className="row" style={{ alignItems: 'stretch' }}>
            <input value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') applyPrompt() }} placeholder="Contoh: geser wastafel ke kiri" />
            <button className="primary" onClick={applyPrompt}>Terapkan</button>
          </div>
          <div className="muted small">{message}</div>
        </div>
      </main>
      <aside style={{ background: 'var(--panel)', borderLeft: '1px solid var(--border)', padding: 12, overflow: 'auto', display: 'grid', alignContent: 'start', gap: 12 }}>
        <section style={{ display: 'grid', gap: 8 }}>
          <h3>Tempat & objek</h3>
          <label>Nama tempat<input value={draft.placeName} onChange={e => setDraft(d => ({ ...d, placeName: e.target.value }))} /></label>
          <div className="row">
            <button onClick={() => addItem('place')}>+ Area</button>
            <button onClick={() => addItem('prop')}>+ Properti</button>
            <label style={{ width: 'auto' }}><span className="muted small">+ Karakter 2D</span><input type="file" accept="image/*" onChange={e => uploadCharacter(e.target.files?.[0])} /></label>
          </div>
          <div style={{ display: 'grid', gap: 4 }}>
            {draft.items.map(item => <button key={item.id} onClick={() => setSelectedId(item.id)} style={{ textAlign: 'left', borderColor: item.id === selectedId ? 'var(--accent)' : 'var(--border)', background: item.id === selectedId ? '#263449' : 'var(--panel2)' }}>{item.kind === 'character' ? '◉ ' : item.kind === 'place' ? '▧ ' : '□ '}{item.name}</button>)}
          </div>
        </section>
        <section style={{ display: 'grid', gap: 8 }}>
          <h3>Environment Library</h3>
          <p className="muted small">Model GLB tersimpan di server dan dapat digunakan kembali.</p>
          {environmentAssets.length ? environmentAssets.map(asset => <div key={asset.id} className="row" style={{ gap: 6 }}><button onClick={() => addLibraryEnvironment(asset)} style={{ flex: 1, textAlign: 'left' }}>＋ {asset.name}</button><span className="muted small">GLB</span></div>) : <p className="muted small">Belum ada environment GLB. Import file untuk menambahkannya.</p>}
        </section>
        <section style={{ display: 'grid', gap: 8 }}>
          <h3>Properti objek</h3>
          <div className="muted small">{selectedLabel}</div>
          {selected ? <>
            <label>Nama<input value={selected.name} onChange={e => patchItem(selected.id, { name: e.target.value })} /></label>
            <label>Jenis<select value={selected.kind} onChange={e => patchItem(selected.id, { kind: e.target.value as Kind })}><option value="place">Bagian tempat</option><option value="prop">Properti</option><option value="character">Karakter</option></select></label>
            <label>Bentuk<select value={selected.shape} onChange={e => patchItem(selected.id, { shape: e.target.value as Shape })}><option value="box">Kotak</option><option value="sphere">Bola</option><option value="cylinder">Silinder</option><option value="plane">Bidang / karakter</option><option value="model">Model GLB</option></select></label>
            {selected.shape !== 'model' && <label>Warna<input type="color" value={selected.color} onChange={e => patchItem(selected.id, { color: e.target.value })} /></label>}
            {selected.shape === 'model' && (() => { const dimensions = runtime.current?.meshes.get(selected.id)?.userData.originalDimensions as { width: number; height: number; depth: number } | undefined; return <p className="muted small">Dimensi asli GLB: {dimensions ? `${dimensions.width.toFixed(2)} × ${dimensions.height.toFixed(2)} × ${dimensions.depth.toFixed(2)} unit` : 'sedang memuat model…'}. Skala awal 1× mempertahankan ukuran dari file.</p> })()}
            <div className="grid2">
              {(['x','y','z'] as const).map(axis => <label key={axis}>{axis.toUpperCase()}<input type="number" step=".1" value={selected[axis]} onChange={e => patchItem(selected.id, { [axis]: Number(e.target.value) })} /></label>)}
              {(['width','height','depth'] as const).map(axis => <label key={axis}>{selected.shape === 'model' ? `Skala ${axis === 'width' ? 'X' : axis === 'height' ? 'Y' : 'Z'}` : axis === 'width' ? 'Lebar' : axis === 'height' ? 'Tinggi' : 'Kedalaman'}<input type="number" min={selected.shape === 'model' ? '.0001' : '.02'} step={selected.shape === 'model' ? '.1' : '.1'} value={selected[axis]} onChange={e => patchItem(selected.id, { [axis]: clamp(Number(e.target.value), selected.shape === 'model' ? .0001 : .02, selected.shape === 'model' ? 10000 : 30) })} /></label>)}
            </div>
            <button className="danger" onClick={() => { setDraft(d => ({ ...d, items: d.items.filter(x => x.id !== selected.id) })); setSelectedId(null) }}>Hapus objek</button>
          </> : <p className="muted small">Pilih objek untuk mengubah properti.</p>}
        </section>
        <p className="muted small">Draft disimpan otomatis di browser. Export JSON dapat dipakai untuk memindahkan draft ke komputer lain.</p>
      </aside>
    </div>
  </div>
}
