// Language and theme, remembered in localStorage. Display translation only: no business rules here.
import { createContext, Fragment, useContext, useEffect, useMemo, useState } from 'react'
import { DATA_JA, STRINGS } from './strings.js'

const Ctx = createContext(null)
const stored = (key, fallback) => {
  try { return localStorage.getItem(key) || fallback } catch { return fallback }
}
const initialTheme = () => stored('lastock.theme',
  window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

// Fill {placeholders}. Returns a string, or an array of nodes when a value is a React element.
function fill(text, vars = {}) {
  const parts = text.split(/\{(\w+)\}/)
  if (parts.length === 1) return text
  const out = parts.map((p, i) => (i % 2 ? vars[p] ?? `{${p}}` : p))
  return out.some((x) => typeof x === 'object')
    ? out.map((x, i) => <Fragment key={i}>{x}</Fragment>)
    : out.join('')
}

// English item names as the API writes them inside reasons, mapped to item ids.
const EN_ITEMS = { lettuce: 'I01', tomatoes: 'I02', spinach: 'I03', bananas: 'I04', 'bread loaf': 'I05',
  croissants: 'I06', 'chicken thigh': 'I07', 'pork mince': 'I08', 'salmon fillet': 'I09', mackerel: 'I10' }

export function PrefsProvider({ children }) {
  const [lang, setLang] = useState(() => stored('lastock.lang', 'en'))
  const [theme, setTheme] = useState(initialTheme)

  useEffect(() => {
    document.documentElement.lang = lang
    try { localStorage.setItem('lastock.lang', lang) } catch { /* private mode */ }
  }, [lang])
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try { localStorage.setItem('lastock.theme', theme) } catch { /* private mode */ }
  }, [theme])

  const value = useMemo(() => {
    const ja = lang === 'ja'
    const dict = STRINGS[lang]
    const t = (key, vars) => fill(dict[key] ?? STRINGS.en[key] ?? key, vars)
    const itemName = (id, fallback) => (ja && DATA_JA.items[id]) || fallback
    const category = (c) => (ja ? DATA_JA.categories[c] : c && c[0].toUpperCase() + c.slice(1)) || c
    const chainBranch = (storeId, storeName) => {
      if (ja && DATA_JA.branches[storeId]) return [DATA_JA.chain, DATA_JA.branches[storeId]]
      const [chain, ...rest] = storeName.split(' ')
      return [chain, rest.join(' ')]
    }
    const storeName = (storeId, name) => (ja && DATA_JA.branches[storeId] ? `${DATA_JA.chain} ${DATA_JA.branches[storeId]}` : name)
    const buyerType = (bt) => (ja ? DATA_JA.buyerTypes[bt] : bt) || bt
    const pickup = (p) => (ja ? p.replace(' to ', '〜') : p)
    const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString(ja ? 'ja-JP' : 'en-GB',
      ja ? { month: 'long', day: 'numeric', weekday: 'short' } : { weekday: 'long', day: 'numeric', month: 'long' })
    // The two reason templates the forecast writes. Anything else stays as sent.
    const reason = (text) => {
      if (!ja || !text) return text
      const name = (en) => DATA_JA.items[EN_ITEMS[en.toLowerCase()]] || en
      let m = text.match(/^Rain forecast: fewer shoppers this afternoon, (.+) surplus likely\.$/)
      if (m) return `雨予報：午後は来店客が減る見込みのため、${name(m[1])}の余剰が出やすい状況です。`
      m = text.match(/^Usual (\w+) pattern: about ([\d.]+) kg of (.+) left at closing\.$/)
      if (m) return `いつもの${DATA_JA.weekdays[m[1]] || m[1]}の傾向：閉店時に${name(m[3])}が約${m[2]} kg残る見込みです。`
      return text
    }
    return { lang, setLang, theme, setTheme, t, itemName, category, chainBranch, storeName, buyerType, pickup, day, reason }
  }, [lang, theme])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const usePrefs = () => useContext(Ctx)
