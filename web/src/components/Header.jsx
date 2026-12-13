import { RotateCcw } from 'lucide-react'

export const STEPS = [
  { id: 'board', time: '14:00', label: 'Surplus board', role: 'Store' },
  { id: 'marketplace', time: 'From 14:00', label: 'Marketplace', role: 'Buyer' },
  { id: 'evening', time: 'Closing', label: 'Evening count', role: 'Store' },
  { id: 'results', time: 'Pickup 08:00', label: 'Net value', role: 'Results' },
]

// The demo day as a timeline. Done steps fill in; the current one is marked.
export default function Header({ page, onNavigate, done, onReset }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3 sm:px-6">
        <button onClick={() => onNavigate('marketplace')} className="shrink-0" aria-label="ラストック home">
          <img src="/logo.png" alt="ラストック rasutokku" className="h-9 w-auto sm:h-10" />
        </button>

        <nav className="order-3 grid w-full grid-cols-4 items-start lg:order-none lg:flex lg:w-auto lg:flex-1" aria-label="Demo day">
          {STEPS.map((s, i) => {
            const here = s.id === page
            const isDone = done[s.id]
            return (
              <button key={s.id} onClick={() => onNavigate(s.id)} aria-current={here ? 'page' : undefined}
                className="group flex min-w-0 flex-col self-start pr-2 text-left lg:w-40 lg:flex-none">
                <span className="num block truncate text-[11px] text-muted sm:text-xs">{s.time}</span>
                <span className="relative my-1.5 block h-2.5">
                  {i < STEPS.length - 1 && (
                    <span className={`absolute left-2 right-0 top-1/2 h-px -translate-y-1/2 ${isDone ? 'bg-forest' : 'bg-line'}`} />
                  )}
                  <span className={`absolute left-0 top-0 h-2.5 w-2.5 rounded-full border transition-colors ${here
                    ? 'border-vermilion bg-vermilion ring-4 ring-vermilion/15'
                    : isDone ? 'border-forest bg-forest' : 'border-[#C9C6B8] bg-cream'}`} />
                </span>
                <span className={`block text-[12px] leading-tight sm:text-[15px] ${here ? 'font-semibold' : 'text-forest/80 group-hover:text-forest'}`}>
                  {s.label}
                </span>
                <span className="hidden text-xs text-muted sm:block">{s.role}</span>
              </button>
            )
          })}
        </nav>

        <button onClick={onReset}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-muted transition-colors hover:bg-forest/5 hover:text-forest lg:ml-0">
          <RotateCcw size={15} /> Reset demo
        </button>
      </div>
    </header>
  )
}
