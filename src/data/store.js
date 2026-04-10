const PREFIX = 'p120_erp_'

const storage = {
  get(key) {
    try {
      const raw = localStorage.getItem(PREFIX + key)
      return raw ? JSON.parse(raw) : null
    } catch { return null }
  },
  set(key, value) {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  },
  remove(key) {
    localStorage.removeItem(PREFIX + key)
  },
  keys(pattern) {
    const results = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k.startsWith(PREFIX + pattern)) results.push(k.replace(PREFIX, ''))
    }
    return results
  }
}

// CRUD factory — each module creates its own store
export function createStore(entity) {
  const key = `${entity}_items`

  return {
    getAll() {
      return storage.get(key) || []
    },
    getById(id) {
      const items = this.getAll()
      return items.find(i => i.id === id) || null
    },
    create(item) {
      const items = this.getAll()
      const newItem = { ...item, id: item.id || crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      items.push(newItem)
      storage.set(key, items)
      return newItem
    },
    update(id, updates) {
      const items = this.getAll()
      const idx = items.findIndex(i => i.id === id)
      if (idx === -1) return null
      items[idx] = { ...items[idx], ...updates, updatedAt: new Date().toISOString() }
      storage.set(key, items)
      return items[idx]
    },
    delete(id) {
      const items = this.getAll().filter(i => i.id !== id)
      storage.set(key, items)
      return true
    },
    bulkCreate(newItems) {
      const items = this.getAll()
      const created = newItems.map(item => ({ ...item, id: item.id || crypto.randomUUID(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }))
      storage.set(key, [...items, ...created])
      return created
    },
    clear() {
      storage.set(key, [])
    },
    count() {
      return this.getAll().length
    }
  }
}

// Settings store (for config like KPI thresholds, etc.)
export function createSettingsStore(entity) {
  const key = `${entity}_settings`
  return {
    get() { return storage.get(key) || {} },
    set(value) { storage.set(key, value) },
    merge(partial) {
      const current = this.get()
      storage.set(key, { ...current, ...partial })
    }
  }
}

export default storage
