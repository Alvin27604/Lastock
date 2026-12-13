import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, CircleAlert } from 'lucide-react'
import { api } from './api.js'
import Header from './components/Header.jsx'
import NextStep from './components/NextStep.jsx'
import Board from './pages/Board.jsx'
import Marketplace from './pages/Marketplace.jsx'
import Evening from './pages/Evening.jsx'
import NetValue from './pages/NetValue.jsx'
import MenuIdeas from './pages/MenuIdeas.jsx'
import { usePrefs } from './lib/prefs.jsx'

const PAGES = { board: Board, marketplace: Marketplace, menu: MenuIdeas, evening: Evening, results: NetValue }
const fromHash = () => {
  const h = window.location.hash.slice(1)
  return h in PAGES ? h : 'board'
}

export default function App() {
  const { t } = usePrefs()
  const [page, setPage] = useState(fromHash)
  const [status, setStatus] = useState(null)
  const [storeId, setStoreId] = useState('S1')
  const [message, setMessage] = useState(null) // {text, error}
  const toast = useCallback((text, error = false) => setMessage({ text, error }), [])
  const [version, setVersion] = useState(0) // bump to remount the page after Reset demo

  const refresh = useCallback(() => api.state().then(setStatus), [])
  useEffect(() => { refresh() }, [refresh])
  useEffect(() => {
    const onHash = () => setPage(fromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => setMessage(null), 3200)
    return () => clearTimeout(t)
  }, [message])

  const navigate = (id) => { window.location.hash = id; window.scrollTo({ top: 0 }) }
  const reset = async () => {
    await api.reset(); await refresh(); setVersion((v) => v + 1)
    toast(t('resetDone')); navigate('board')
  }
  const done = {
    board: !!status?.published_store_ids.length,
    marketplace: !!status?.reservation_count,
    evening: !!status?.counted,
    results: false,
  }
  const Page = PAGES[page]

  return (
    <div className="min-h-screen">
      <Header page={page === 'menu' ? 'marketplace' : page} onNavigate={navigate} done={done} onReset={reset} />
      <main className="mx-auto max-w-[1240px] px-4 pb-24 pt-8 sm:px-6">
        <NextStep page={page === 'menu' ? 'marketplace' : page} done={done} onNavigate={navigate} />
        <Page key={`${page}-${version}`} onNavigate={navigate} onChanged={refresh} toast={toast}
          storeId={storeId} setStoreId={setStoreId} />
      </main>
      {message && (
        <div role="status" className="fade-in fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2
          rounded-full bg-forest px-5 py-3 text-[15px] text-white shadow-lg ring-1 ring-white/10">
          {message.error ? <CircleAlert size={17} className="text-salmon" /> : <CheckCircle2 size={17} className="text-[#BCD8B6]" />} {message.text}
        </div>
      )}
    </div>
  )
}
