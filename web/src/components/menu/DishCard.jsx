// One recommended dish: photo, the surplus it uses, servings the store can cover, and actions.
import { Clock, Recycle, UtensilsCrossed } from 'lucide-react'
import { usePrefs } from '../../lib/prefs.jsx'
import { yen } from '../../lib/format.js'
import { AvailabilityBar, Button, Photo } from '../ui.jsx'
import DishPhoto from './DishPhoto.jsx'

function Dot({ ing }) {
  const tone = !ing.listing ? 'bg-rule' : ing.servingsGuaranteed > 0 ? 'bg-guaranteed' : ing.servingsExpected > 0 ? 'bg-expected' : 'bg-rule'
  return <i className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card ${tone}`} />
}

export default function DishCard({ match, onMenu, onView, onReserve }) {
  const { t, lang, itemName } = usePrefs()
  const { recipe, ingredients, servingsGuaranteed: g, servingsExpected: e, available } = match
  const prices = ingredients.filter((i) => i.listing).map((i) => i.listing.price_per_kg)
  const cheapest = prices.length ? Math.min(...prices) : null
  const canReserve = available && e > 0

  return (
    <article className={`group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card transition-[border-color,box-shadow,transform]
      duration-200 hover:-translate-y-0.5 hover:border-rule hover:shadow-[0_14px_30px_-18px_rgba(18,47,41,.45)] ${available ? '' : 'opacity-75'}`}>
      <div className="relative">
        <DishPhoto recipe={recipe} className="aspect-[4/3] w-full" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#DDEFD9] px-2.5 py-1 text-[12px] font-semibold text-[#1E5A3D] shadow-sm">
          <Recycle size={13} /> {t('dish.uses', { n: recipe.uses.length })}
        </span>
        {onMenu && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[12px] font-semibold text-[#122F29] shadow-sm">
            <UtensilsCrossed size={12} /> {t('dish.onMenu')}
          </span>
        )}
        <span className="num absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-medium text-white backdrop-blur-sm">
          <Clock size={12} /> {t('dish.minutes', { n: recipe.minutes })}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-[18px]">
        <p className="text-[12px] font-medium text-insight-ink">{recipe.style[lang]}</p>
        <h3 className="mt-1 font-display text-[19px] font-bold leading-snug">{recipe.name[lang]}</h3>
        {lang === 'en' && <p lang="ja" className="text-[13px] text-muted">{recipe.name.ja}</p>}

        {/* Surplus ingredients */}
        <div className="mt-3.5 flex items-center gap-2.5">
          <div className="flex -space-x-2">
            {ingredients.map((i) => (
              <span key={i.item_id} className="relative">
                <Photo itemId={i.item_id} name={itemName(i.item_id, i.item_id)} iconSize={14}
                  className="h-8 w-8 rounded-full ring-2 ring-card" />
                <Dot ing={i} />
              </span>
            ))}
          </div>
          <p className="min-w-0 text-[13px] leading-snug">
            {ingredients.map((i) => itemName(i.item_id, i.listing?.name ?? i.item_id)).join(lang === 'ja' ? '、' : ', ')}
          </p>
        </div>
        <p className="mt-2 line-clamp-1 text-[13px] text-muted">
          <span className="font-medium text-ink">{t('dish.alsoShort')}</span> {recipe.extras[lang].join(lang === 'ja' ? '、' : ', ')}
        </p>

        <hr className="my-4 border-line" />

        {available ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="num text-[22px] font-semibold leading-none">{t('dish.servings', { n: g })}</span>
              <span className="num text-[13px] text-muted">{t('dish.upTo', { n: e })}</span>
            </div>
            <div className="mt-2"><AvailabilityBar guaranteed={g} expected={e} compact /></div>
            <div className="mt-1.5 flex justify-between text-[12px] text-muted">
              <span>{t('dish.guaranteedServings')}</span>
              {cheapest != null && <span className="num">{t('dish.from', { price: yen(cheapest) })}</span>}
            </div>
          </>
        ) : (
          <p className="rounded-xl bg-page px-3 py-2.5 text-[13px] text-muted">
            {t('dish.missing', { items: match.missing.map((m) => itemName(m.item_id, m.item_id)).join(lang === 'ja' ? '、' : ', ') })}
          </p>
        )}

        <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
          <Button variant="secondary" className="h-11 px-3" onClick={onView}>{t('dish.view')}</Button>
          <Button className="h-11 px-3" disabled={!canReserve} onClick={onReserve}>{t('dish.reserve')}</Button>
        </div>
      </div>
    </article>
  )
}
