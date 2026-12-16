/** Gizli sekme gibi depolamanın kapalı olduğu yerlerde oyun yine çalışsın diye hatalar yutulur. */
export function readSession<T>(key: string): T | null {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as T | null
  } catch {
    return null
  }
}

export function writeSession(key: string, value: unknown) {
  try {
    if (value === null) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Yenilemede kaldığı yerden devam edilemez, oyun etkilenmez.
  }
}
