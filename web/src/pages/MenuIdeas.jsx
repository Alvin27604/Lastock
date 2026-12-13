// Menu ideas: Japanese dishes a restaurant can cook from tomorrow's surplus at one store.
// Recipes are a hand-written demo list (src/demo/recipes.js); availability comes from live listings.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, Leaf } from 'lucide-react'
import { api, BUYERS } from '../api.js'
import MarketTabs from '../components/MarketTabs.jsx'
import DishCard from '../components/menu/DishCard.jsx'
import DishDialog from '../components/menu/DishDialog.jsx'
import MenuUpload from '../components/menu/MenuUpload.jsx'
import { Button, Empty, Photo, Select } from '../components/ui.jsx'
import { RECIPES } from '../demo/recipes.js'
import { kg } from '../lib/format.js'
import { usePrefs } from '../lib/prefs.jsx'
import { matchRecipe } from '../lib/recipes.js'

const RESTAURANTS = BUYERS.filter((b) => b.buyer_type === 'restaurant')
const SORTS = {
  fit: (a, b) => b.available - a.available || b.onMenu - a.onMenu || b.servingsGuaranteed - a.servingsGuaranteed,
  servings: (a, b) => b.available - a.available || b.servingsGuaranteed - a.servingsGuaranteed || b.servingsExpected - a.servingsExpected,
  quick: (a, b) => b.available - a.available || a.recipe.minutes - b.recipe.minutes,
  surplus: (a, b) => b.available - a.available || b.recipe.uses.length - a.recipe.uses.length,
}

function Chip({ on, onClick, children }) {
  return (
    <button onClick={onClick} aria-pressed={on}
      className={`inline-flex h-12 shrink-0 items-center gap-2.5 rounded-full border pl-1.5 pr-4 text-left transition-colors duration-150
        ${on ? 'border-primary bg-primary text-on-primary' : 'border-line bg-card text-ink hover:border-rule'}`}>
      {children}
    </button>
  )
}

export default function MenuIdeas({ onNavigate, onChanged, toast, storeId, setStoreId }) {
  const { t, lang, itemName, storeName } = usePrefs()
  const [buyer, setBuyer] = useState('Kitchen Hoshi')
  const [stores, setStores] = useState([])
  const [data, setData] = useState(null)
  const [profiles, setProfiles] = useState([])
  const [item, setItem] = useState('all')
  const [sort, setSort] = useState('fit')
  const [open, setOpen] = useState(null) // recipe id

  // With the buyer, each listing carries that buyer's precomputed menu fit (spec 6.7).
  const load = useCallback(() => { api.listings('restaurant', false, buyer).then(setData) }, [buyer])
  useEffect(load, [load])
  useEffect(() => { api.stores().then(setStores); api.buyers().then(setProfiles) }, [])

  const published = useMemo(() => [...new Set((data?.listings ?? []).map((l) => l.store_id))], [data])
  const store = published.includes(storeId) ? storeId : published[0]
  const byItem = useMemo(
    () => Object.fromEntries((data?.listings ?? []).filter((l) => l.store_id === store).map((l) => [l.item_id, l])),
    [data, store])
  const profile = profiles.find((p) => p.buyer === buyer)
  const menu = (profile?.menu ?? []).join(' | ').toLowerCase()
  const savedFits = useMemo(() => {
    const seen = new Map()
    for (const l of data?.listings ?? []) if (l.menu_fit && !seen.has(l.item_id)) seen.set(l.item_id, l.menu_fit)
    return [...seen.values()]
  }, [data])

  const matches = useMemo(
    () => RECIPES.map((r) => ({ ...matchRecipe(r, byItem), onMenu: r.menuMatch.some((w) => menu.includes(w)) }))
      .filter((m) => item === 'all' || m.recipe.uses.some((u) => u.item_id === item))
      .sort(SORTS[sort]),
    [byItem, item, sort, menu])
  const usedItems = [...new Set(RECIPES.flatMap((r) => r.uses.map((u) => u.item_id)))].filter((id) => byItem[id])
  const ready = matches.filter((m) => m.available && m.servingsExpected > 0).length

  async function reserve(match, lines, n) {
    const name = match.recipe.name[lang]
    let done = 0
    for (const l of lines) {
      try {
        await api.reserve({ buyer, buyer_type: 'restaurant', store_id: store, item_id: l.item_id,
          guaranteed_kg: l.guaranteed_kg, extra_kg: l.extra_kg })
        done += 1
      } catch (err) {
        toast(t('dish.partial', { done, total: lines.length, msg: err.message }), true)
        load(); onChanged(); return
      }
    }
    setOpen(null)
    toast(t('dish.reserved', { n, dish: name }))
    load(); onChanged()
  }

  if (data && data.listings.length === 0) {
    return (
      <>
        <MarketTabs current="menu" onNavigate={onNavigate} />
        <Empty title={t('empty.title')}
          action={<Button onClick={() => onNavigate('board')}>{t('empty.go')} <ArrowRight size={16} /></Button>}>
          {t('empty.body')}
        </Empty>
      </>
    )
  }

  const storeLabel = store ? storeName(store, stores.find((s) => s.store_id === store)?.name ?? store) : ''
  const openMatch = matches.find((m) => m.recipe.id === open) ?? (open && matchRecipe(RECIPES.find((r) => r.id === open), byItem))

  return (
    <>
      <MarketTabs current="menu" onNavigate={onNavigate} />

      <header className="mb-6 max-w-3xl">
        <h1 className="flex items-center gap-3 font-display text-3xl font-bold sm:text-[2.2rem]">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#DDEFD9] text-[#1E5A3D]"><Leaf size={20} /></span>
          {t('menu.title')}
        </h1>
        <p className="mt-2 text-[16px] leading-relaxed text-muted">{t('menu.lead')}</p>
      </header>

      <div className="mb-5 flex flex-wrap items-end gap-x-5 gap-y-4">
        <Select label={t('buyingAs')} value={buyer} onChange={setBuyer} className="w-full sm:w-60"
          options={RESTAURANTS.map((b) => ({ value: b.buyer, label: b.buyer }))} />
        <Select label={t('menu.store')} value={store ?? ''} onChange={setStoreId} className="w-[calc(50%-10px)] sm:w-56"
          options={published.map((id) => ({ value: id, label: storeName(id, stores.find((s) => s.store_id === id)?.name ?? id) }))} />
        <Select label={t('sortBy')} value={sort} onChange={setSort} className="w-[calc(50%-10px)] sm:w-52"
          options={Object.keys(SORTS).map((v) => ({ value: v, label: t(`menu.sort.${v}`) }))} />
      </div>

      <MenuUpload key={buyer} buyer={buyer} profile={profile} savedFits={savedFits} byItem={byItem}
        storeLabel={storeLabel} onOpenDish={setOpen} />

      {/* Ingredient chips: what this store has free, as in a pantry */}
      <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Chip on={item === 'all'} onClick={() => setItem('all')}>
          <span className="pl-2.5 text-[14px] font-semibold">{t('all')}</span>
        </Chip>
        {usedItems.map((id) => {
          const l = byItem[id]
          return (
            <Chip key={id} on={item === id} onClick={() => setItem(item === id ? 'all' : id)}>
              <Photo itemId={id} name={itemName(id, l.name)} iconSize={14} className="h-9 w-9 shrink-0 rounded-full" />
              <span className="leading-tight">
                <span className="block text-[14px] font-semibold">{itemName(id, l.name)}</span>
                <span className="num block text-[12px] opacity-75">{t('menu.free', { kg: kg(l.guaranteed_left_kg) })}</span>
              </span>
            </Chip>
          )
        })}
      </div>

      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-2xl font-bold">{t('menu.heading', { store: storeLabel })}</h2>
        <span className="text-[15px] text-muted">{t('menu.count', { n: ready, total: matches.length })}</span>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {!data
          ? Array.from({ length: 8 }, (_, i) => <div key={i} className="shimmer h-[460px] rounded-2xl" />)
          : matches.map((m) => (
            <DishCard key={m.recipe.id} match={m}
              onMenu={m.onMenu}
              onView={() => setOpen(m.recipe.id)} onReserve={() => setOpen(m.recipe.id)} />
          ))}
      </div>

      <p className="mt-8 max-w-3xl text-[13px] text-muted">{t('menu.demoNote')}</p>

      {openMatch && (
        <DishDialog key={`${open}-${store}`} match={openMatch} storeLabel={storeLabel}
          onClose={() => setOpen(null)} onConfirm={reserve} />
      )}
    </>
  )
}
