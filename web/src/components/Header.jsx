import { BarChart3, Check, ClipboardList, Package, RotateCcw, ShoppingBag } from 'lucide-react'

export const STEPS = [
  { id: 'board', time: '14:00', label: 'Surplus board', role: 'Store', icon: Package },
  { id: 'marketplace', time: 'From 14:00', label: 'Marketplace', role: 'Buyer', icon: ShoppingBag },
  { id: 'evening', time: 'Closing', label: 'Evening count', role: 'Store', icon: ClipboardList },
  { id: 'results', time: 'Pickup 08:00', label: 'Net value', role: 'Results', icon: BarChart3 },
]

// Dark green top bar. The four steps of the demo day are pills; done steps get a check.
export default function Header({ page, onNavigate, done, onReset }) {
  return (
    <header className="sticky top-0 z-40 bg-forest text-cream shadow-[0_1px_0_rgba(0,0,0,.2)]">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <button onClick={() => onNavigate('marketplace')} className="flex shrink-0 items-center gap-5" aria-label="ラストック home">
          <img src="/logo-light.png" alt="ラストック rasutokku" className="h-9 w-auto sm:h-10" />
          <span className="hidden border-l border-cream/25 pl-5 text-left text-[14px] leading-snug text-cream/85 xl:block">
            Tomorrow’s surplus,<br />sold today.
          </span>
        </button>

        <nav className="order-3 grid w-full grid-cols-4 gap-1 lg:order-none lg:flex lg:w-auto lg:flex-1 lg:justify-center lg:gap-1 xl:gap-2"
          aria-label="Demo day">
          {STEPS.map((s) => {
            const here = s.id === page
            const Icon = s.icon
            return (
              <button key={s.id} onClick={() => onNavigate(s.id)} aria-current={here ? 'page' : undefined}
                title={`${s.time}, ${s.role}`}
                className={`relative flex min-w-0 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[12px] transition-colors
                  sm:flex-row sm:justify-center sm:gap-2 sm:rounded-full sm:px-4 sm:text-[15px]
                  ${here ? 'bg-forest-2 font-semibold text-white ring-1 ring-cream/10' : 'text-cream/80 hover:bg-white/5 hover:text-white'}`}>
                <Icon size={18} strokeWidth={1.75} className="shrink-0" />
                <span className="truncate lg:overflow-visible lg:whitespace-nowrap">{s.label}</span>
                {done[s.id] && (
                  <span className="absolute right-1.5 top-1.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-guaranteed sm:static sm:h-4 sm:w-4">
                    <Check size={10} strokeWidth={3} className="text-white" />
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <button onClick={onReset}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-cream/75 transition-colors hover:bg-white/5 hover:text-white lg:ml-0">
          <RotateCcw size={15} /> Reset demo
        </button>
      </div>
    </header>
  )
}
