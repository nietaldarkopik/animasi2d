import { api, type CharacterSpritePackInfo } from '../api'
import type { SpriteClip } from '../types'
import { findPack } from './spritePackRuntime'

/**
 * In-memory registry of the sprite packs the open project uses. A project stores only references (pack id, character, outfit, facing);
 * the signed file URLs expire, so every session asks the API for fresh ones, once per character.
 */
const packs = new Map<number, CharacterSpritePackInfo>()
const loading = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()
const key = (resource: string, characterId: number) => `${resource}:${characterId}`

export const subscribeSpritePacks = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
const notify = () => listeners.forEach((fn) => fn())

export function putSpritePacks(list: CharacterSpritePackInfo[]) {
  for (const p of list) packs.set(p.id, p)
  notify()
}

export const spritePacksOf = (characterId: number) => [...packs.values()].filter((p) => p.character_id === characterId)
export const packForClip = (clip: SpriteClip) => findPack(packs.values(), clip)

/** Fetches (once) the packs of one character. `force` refreshes expired signed URLs. */
export function ensureSpritePacks(characterId: number, resource: 'builder' | 'card', force = false): Promise<void> {
  const k = key(resource, characterId)
  if (force) loading.delete(k)
  let p = loading.get(k)
  if (!p) {
    p = api.builderSpritePacks(characterId, resource).then(putSpritePacks).catch((e) => { loading.delete(k); throw e })
    loading.set(k, p)
  }
  return p
}

/** Loads the packs of every sprite layer (project open, export); failures are swallowed so a missing character never blocks opening. */
export async function ensureSpritePacksFor(layers: { sprite?: SpriteClip }[]) {
  const seen = new Map<string, [number, 'builder' | 'card']>()
  for (const l of layers) if (l.sprite) seen.set(key(l.sprite.resource, l.sprite.characterId), [l.sprite.characterId, l.sprite.resource])
  await Promise.all([...seen.values()].map(([id, r]) => ensureSpritePacks(id, r).catch(() => {})))
}
