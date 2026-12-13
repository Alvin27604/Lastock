import { ChefHat, ShoppingBasket } from 'lucide-react'
import { usePrefs } from '../lib/prefs.jsx'

// Buyer side of the marketplace: browse ingredients, or plan dishes from them.
export default function MarketTabs({ current, onNavigate }) {
  const { t } = usePrefs()
  const tabs = [['marketplace', ShoppingBasket, t('tabs.ingredients')], ['menu', ChefHat, t('tabs.menu')]]
  return (
    <nav aria-label={t('tabs.label')} className="mb-6 inline-flex rounded-full border border-line bg-card p-1">
      {tabs.map(([id, Icon, label]) => (
        <button key={id} onClick={() => onNavigate(id)} aria-current={current === id ? 'page' : undefined}
          className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-[15px] transition-colors duration-150
            ${current === id ? 'bg-primary font-semibold text-on-primary' : 'text-ink hover:bg-ink/5'}`}>
          <Icon size={17} /> {label}
        </button>
      ))}
    </nav>
  )
}
