// Display formatting only. No business rules here.
export const kg = (x) => `${Number(x).toFixed(1)} kg`
export const yen = (x) => `${x < 0 ? '−' : ''}¥${Math.abs(Math.round(x)).toLocaleString('en-US')}`
export const pct = (x) => `${Math.round(x * 100)}%`
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

// "Yamabuki Umeda" -> ["Yamabuki", "Umeda"]
export function chainBranch(storeName) {
  const [chain, ...rest] = storeName.split(' ')
  return [chain, rest.join(' ')]
}

export function demoDay(iso) {
  const d = new Date(`${iso}T12:00:00`)
  return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
}
