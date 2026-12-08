import { del, get, set } from 'idb-keyval'

/** Recordings stay on this device, in IndexedDB. Nothing is uploaded anywhere. */
const key = (id: string) => `nawawi-rec:${id}`
export const saveBlob = (id: string, blob: Blob) => set(key(id), blob)
export const loadBlob = (id: string) => get<Blob>(key(id))
export const deleteBlob = (id: string) => del(key(id)).catch(() => undefined)
