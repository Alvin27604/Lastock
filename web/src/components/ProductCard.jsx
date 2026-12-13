import { AvailabilityBar, Button, Insight, Photo } from './ui.jsx'
import { yen } from '../lib/format.js'
import { formatKm } from '../lib/geo.js'
import { usePrefs } from '../lib/prefs.jsx'

// Supermarket markdown sticker, read from the price the API returned.
function Sticker({ listing, buyerType }) {
  const { t } = usePrefs()
  let big, small
  if (buyerType === 'processor') {
    big = '加工用'; small = t('sticker.processing')
  } else {
    const off = 1 - listing.price_per_kg / listing.list_price_per_kg
    if (Math.abs(off - 0.5) < 0.01) { big = '半額'; small = t('sticker.half') }
    else { big = `${Math.round(off * 10)}割引`; small = t('sticker.off', { p: Math.round(off * 100) }) }
  }
  return (
    <div className={`absolute left-3 top-3 flex h-[54px] w-[54px] -rotate-6 flex-col items-center justify-center
      rounded-full border-2 border-white/90 leading-none shadow-sm
      ${buyerType === 'restaurant' && listing.price_per_kg < listing.list_price_per_kg / 2 ? 'bg-vermilion text-white' : 'bg-card/95 text-vermilion'}`}
      title={small}>
      <span className="font-display text-[15px] font-black tracking-wide">{big}</span>
      <span className="mt-0.5 text-[8.5px] font-semibold">{small}</span>
    </div>
  )
}

export default function ProductCard({ listing, buyerType, onReserve, onHover, highlight = false, distance = null }) {
  const { t, itemName, chainBranch, reason } = usePrefs()
  const [chain, branch] = chainBranch(listing.store_id, listing.store_name)
  const name = itemName(listing.item_id, listing.name)
  const left = listing.guaranteed_left_kg
  return (
    <article onMouseEnter={() => onHover?.(listing.store_id)} onMouseLeave={() => onHover?.(null)}
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border bg-card
      transition-[border-color,box-shadow] duration-200 hover:border-rule hover:shadow-[0_8px_24px_-14px_rgba(19,48,42,.35)]
      ${highlight ? 'border-guaranteed shadow-[0_0_0_3px_rgba(46,158,107,.22)]' : 'border-line'}`}>
      <div className="relative">
        <Photo itemId={listing.item_id} name={name} category={listing.category} className="aspect-video w-full" />
        <Sticker listing={listing} buyerType={buyerType} />
      </div>

      <div className="flex flex-1 flex-col p-[18px]">
        <h3 className="truncate text-[19px] font-medium tracking-[-.005em]">{name}</h3>
        <p className="mt-1 text-[15px] text-muted">{chain} · {branch}{distance != null && <span className="num"> · {formatKm(distance)}</span>}</p>
        <p className="mt-2.5 flex items-baseline gap-1.5">
          <span className="num text-[26px] font-semibold tracking-[-.01em]">{yen(listing.price_per_kg)}</span>
          <span className="text-[15px] text-muted">{t('perKg')}</span>
          <s className="num ml-0.5 text-sm text-muted/80 decoration-1">{yen(listing.list_price_per_kg)}</s>
        </p>

        <hr className="my-4 border-line" />

        <p className="mb-2 text-[15px] text-muted">{t('card.availability')}</p>
        <AvailabilityBar guaranteed={left} expected={listing.expected_surplus_kg} />
        {left === 0 && <p className="mt-1.5 text-[13px] text-muted">{t('card.full')}</p>}

        <Insight text={reason(listing.reason)} className="mt-3.5 mb-4" />

        <Button className="mt-auto h-12 w-full" onClick={() => onReserve(listing)}>
          {left > 0 ? t('card.reserve') : t('card.reserveExtra')}
        </Button>
      </div>
    </article>
  )
}

export function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card">
      <div className="shimmer aspect-video" />
      <div className="space-y-3 p-[18px]">
        <div className="shimmer h-5 w-2/3 rounded" /><div className="shimmer h-4 w-1/2 rounded" />
        <div className="shimmer h-7 w-1/3 rounded" /><div className="shimmer mt-6 h-2 rounded-full" />
        <div className="shimmer h-16 rounded-xl" /><div className="shimmer h-12 rounded-full" />
      </div>
    </div>
  )
}
