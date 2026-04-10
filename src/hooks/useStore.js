import { useState, useCallback } from 'react'

export function useStore(store) {
  const [items, setItems] = useState(() => store.getAll())

  const refresh = useCallback(() => setItems(store.getAll()), [store])

  const create = useCallback((item) => {
    const created = store.create(item)
    refresh()
    return created
  }, [store, refresh])

  const update = useCallback((id, updates) => {
    const updated = store.update(id, updates)
    refresh()
    return updated
  }, [store, refresh])

  const remove = useCallback((id) => {
    store.delete(id)
    refresh()
  }, [store, refresh])

  const bulkCreate = useCallback((newItems) => {
    const created = store.bulkCreate(newItems)
    refresh()
    return created
  }, [store, refresh])

  const clear = useCallback(() => {
    store.clear()
    refresh()
  }, [store, refresh])

  return { items, create, update, remove, bulkCreate, clear, refresh }
}
