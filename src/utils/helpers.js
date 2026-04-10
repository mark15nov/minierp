export const fmt = {
  currency(n) {
    if (n == null || isNaN(n)) return '$0'
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n)
  },
  currencyFull(n) {
    if (n == null || isNaN(n)) return '$0.00'
    return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n)
  },
  percent(n) {
    if (n == null || isNaN(n)) return '0%'
    return `${(n * 100).toFixed(1)}%`
  },
  number(n) {
    if (n == null || isNaN(n)) return '0'
    return new Intl.NumberFormat('es-MX').format(n)
  },
  date(d) {
    if (!d) return '—'
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
  },
  dateShort(d) {
    if (!d) return '—'
    return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
  },
  timeAgo(d) {
    if (!d) return '—'
    const diff = Date.now() - new Date(d).getTime()
    const days = Math.floor(diff / 86400000)
    if (days === 0) return 'Hoy'
    if (days === 1) return 'Ayer'
    if (days < 7) return `Hace ${days} días`
    if (days < 30) return `Hace ${Math.floor(days / 7)} sem`
    return `Hace ${Math.floor(days / 30)} mes${Math.floor(days / 30) > 1 ? 'es' : ''}`
  }
}

export function calcSemaforo(value, meta, invertido = false) {
  if (meta === 0) return 'gray'
  const ratio = invertido ? meta / (value || 1) : value / meta
  if (ratio >= 0.9) return 'verde'
  if (ratio >= 0.7) return 'amarillo'
  return 'rojo'
}

export function getWeekRange(date = new Date()) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(d.setDate(diff))
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  return { start: monday.toISOString().split('T')[0], end: sunday.toISOString().split('T')[0] }
}

export function daysBetween(d1, d2) {
  return Math.floor((new Date(d2) - new Date(d1)) / 86400000)
}

export function groupBy(arr, key) {
  return arr.reduce((acc, item) => {
    const k = typeof key === 'function' ? key(item) : item[key]
    ;(acc[k] = acc[k] || []).push(item)
    return acc
  }, {})
}

export function sumBy(arr, key) {
  return arr.reduce((sum, item) => sum + (Number(item[key]) || 0), 0)
}

export function avgBy(arr, key) {
  if (!arr.length) return 0
  return sumBy(arr, key) / arr.length
}

export function sortByDate(arr, key, desc = true) {
  return [...arr].sort((a, b) => desc ? new Date(b[key]) - new Date(a[key]) : new Date(a[key]) - new Date(b[key]))
}

export function generateId() {
  return crypto.randomUUID()
}
