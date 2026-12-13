// "Your menu": shows a restaurant's menu being read and each dish tagged with surplus that fits it.
// Matches come from the backend's menu fit (spec 6.7): precomputed by ai& per buyer and sent as
// listings[].menu_fit, or a live POST /api/menu-fit/analyse for an uploaded file. The browser only
// lines up dish names with those results; it decides nothing about fit itself.
import { useEffect, useRef, useState } from 'react'
import { Check, FileText, RotateCcw, Upload } from 'lucide-react'
import { api } from '../../api.js'
import { RECIPES } from '../../demo/recipes.js'
import { kg } from '../../lib/format.js'
import { usePrefs } from '../../lib/prefs.jsx'
import { Button, Photo } from '../ui.jsx'
import DishPhoto from './DishPhoto.jsx'

const PHASES = ['upload', 'read', 'match', 'done']
const FIT_ORDER = { high: 0, medium: 1, low: 2 }
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
const head = (line) => norm(line.split('(')[0])
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Fits whose dish list names this menu line.
function fitsFor(line, fits) {
  const l = norm(line), h = head(line)
  return fits
    .filter((f) => f.dishes.some((d) => { const n = norm(d); return l.includes(n) || n.includes(h) }))
    .sort((a, b) => FIT_ORDER[a.fit] - FIT_ORDER[b.fit])
}
const recipeFor = (line) => { const l = norm(line); return RECIPES.find((r) => r.menuMatch.some((w) => l.includes(w))) }

function Step({ n, label, state }) {
  return (
    <li className="flex items-center gap-3">
      <span className={`num grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold transition-colors
        ${state === 'done' ? 'bg-[#3A9A6A] text-white' : state === 'now' ? 'bg-vermilion text-white' : 'border border-rule text-muted'}`}>
        {state === 'done' ? <Check size={14} strokeWidth={3} /> : n}
      </span>
      <span className={`text-[15px] ${state === 'todo' ? 'text-muted' : 'font-semibold'}`}>{label}</span>
    </li>
  )
}

function Tag({ fit, listing, name, note }) {
  const { t } = usePrefs()
  const here = !!listing
  return (
    <span title={note} className={`lt-line inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border pl-1 pr-3 text-[13px]
      ${here ? 'border-line bg-card' : 'border-dashed border-rule text-muted'}`}>
      <Photo itemId={fit.item_id} name={name} iconSize={12} className={`h-6 w-6 shrink-0 rounded-full ${here ? '' : 'opacity-50 grayscale'}`} />
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${fit.fit === 'high' ? 'bg-[#3A9A6A]' : fit.fit === 'medium' ? 'bg-[#BCD8B6]' : 'bg-rule'}`}
        aria-label={t(`up.fit.${fit.fit}`)} />
      <span className="font-semibold">{name}</span>
      <span className="num text-muted">{here ? kg(listing.guaranteed_left_kg) : t('up.notHere')}</span>
    </span>
  )
}

export default function MenuUpload({ buyer, profile, savedFits, byItem, storeLabel, onOpenDish }) {
  const { t, lang, itemName } = usePrefs()
  const fileRef = useRef(null)
  const [run, setRun] = useState(null) // {file, lines, fits|null, live, notice}
  const [phase, setPhase] = useState('idle')
  const [shown, setShown] = useState(0)
  const [tagged, setTagged] = useState(0)
  const [notice, setNotice] = useState(null)

  // The sequence: upload bar, lines one by one, tags one by one.
  useEffect(() => {
    if (!run) return
    let id
    if (phase === 'upload') id = setTimeout(() => setPhase('read'), 1000)
    else if (phase === 'read') id = shown < run.lines.length ? setTimeout(() => setShown((s) => s + 1), 170) : setTimeout(() => setPhase('match'), 350)
    else if (phase === 'match' && run.fits) id = tagged < run.lines.length ? setTimeout(() => setTagged((s) => s + 1), 240) : setTimeout(() => setPhase('done'), 200)
    return () => clearTimeout(id)
  }, [run, phase, shown, tagged])

  function start(next) {
    setNotice(next.notice ?? null)
    setRun(next)
    if (reduced()) { setShown(next.lines.length); setTagged(next.lines.length); setPhase(next.fits ? 'done' : 'match') }
    else { setShown(0); setTagged(0); setPhase('upload') }
  }

  const useSaved = () => profile && start({ file: t('up.savedFile', { buyer }), lines: profile.menu, fits: savedFits, live: false })

  async function onFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('text/') && !/\.(txt|csv|md)$/i.test(file.name)) {
      setRun(null); setPhase('idle'); setNotice(t('up.noImage')); return
    }
    const lines = (await file.text()).split(/\r?\n/).map((l) => l.replace(/^[\s\-*•・\d.]+/, '').trim()).filter(Boolean).slice(0, 20)
    if (!lines.length) { setRun(null); setPhase('idle'); setNotice(t('up.empty')); return }
    const base = { file: file.name, lines, fits: null, live: false }
    start(base)
    // Live analysis runs while the menu animates; the matching step waits for it.
    api.analyseMenu({ buyer, buyer_type: profile?.buyer_type ?? 'restaurant', cuisine: profile?.cuisine ?? '', menu: lines })
      .then((res) => setRun((r) => r && r.lines === lines ? { ...r, fits: res.fits ?? [], live: true } : r))
      .catch(() => {
        setNotice(t('up.liveFailed'))
        setRun((r) => r && r.lines === lines ? { ...r, fits: savedFits } : r)
      })
  }

  const at = PHASES.indexOf(phase)
  const stepState = (i) => (at > i || phase === 'done' ? 'done' : at === i || (i === 2 && phase === 'match') ? 'now' : 'todo')
  const rows = run ? run.lines.map((line) => ({ line, fits: run.fits ? fitsFor(line, run.fits) : [], recipe: recipeFor(line) })) : []
  const matched = rows.filter((r) => r.fits.some((f) => byItem[f.item_id])).length

  let status = t('up.idle')
  if (phase === 'upload') status = t('up.uploading')
  else if (phase === 'read') status = t('up.reading', { n: Math.max(shown, 1), total: rows.length })
  else if (phase === 'match') status = t('up.matching')
  else if (phase === 'done') status = t('up.done', { n: matched, total: rows.length, store: storeLabel })

  return (
    <section className="mb-8 grid gap-6 rounded-2xl border border-line bg-card p-5 sm:p-6 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
      <div className="flex flex-col lg:sticky lg:top-20 lg:self-start">
        <h2 className="font-display text-2xl font-bold">{t('up.title')}</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{t('up.lead')}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={useSaved} disabled={!profile?.menu?.length} className="h-10 px-4 text-[14px]">
            <FileText size={16} /> {t('up.saved')}
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()} className="h-10 px-4 text-[14px]">
            <Upload size={16} /> {t('up.file')}
          </Button>
          <input ref={fileRef} type="file" accept=".txt,.csv,.md,text/plain,image/*,application/pdf" onChange={onFile} className="hidden" />
        </div>

        {run && (
          <div className="mt-5 rounded-xl border border-line bg-page p-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#DDEFD9] text-[#1E5A3D]"><FileText size={18} /></span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[14px] font-semibold">{run.file}</span>
                <span className="num block text-[12px] text-muted">{t('up.lines', { n: run.lines.length })}</span>
              </span>
              {phase === 'done' && (
                <button onClick={() => start({ ...run })} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[13px] font-semibold text-muted hover:text-ink">
                  <RotateCcw size={14} /> {t('up.replay')}
                </button>
              )}
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-track">
              <div key={`${run.file}-${phase === 'upload'}`} className={`h-full rounded-full bg-[#3A9A6A] ${phase === 'upload' ? 'lt-fill' : 'w-full'}`} />
            </div>
          </div>
        )}

        <ol className="mt-5 space-y-3" aria-label={t('up.title')}>
          {['upload', 'read', 'match'].map((k, i) => <Step key={k} n={i + 1} label={t(`up.step.${k}`)} state={run ? stepState(i) : 'todo'} />)}
        </ol>

        <p role="status" aria-live="polite" className={`mt-5 text-[15px] leading-snug ${phase === 'done' ? 'font-semibold' : 'text-muted'}`}>{status}</p>
        {notice && <p className="mt-2 rounded-lg bg-insight px-3 py-2 text-[13px] leading-snug">{notice}</p>}
        {run?.fits && phase === 'done' && <p className="pt-4 text-[12px] text-muted">{t(run.live ? 'up.sourceLive' : 'up.source')}</p>}
      </div>

      {/* The menu card itself, with a vertical お品書き title as on a restaurant's paper menu */}
      <div className="relative min-h-[260px] overflow-hidden rounded-xl border border-rule bg-page py-4 pl-4 pr-14 sm:pl-6 sm:pr-16">
        <span aria-hidden="true" className="absolute right-4 top-5 font-display text-[22px] font-bold tracking-[0.35em] text-ink/80 [writing-mode:vertical-rl] sm:right-5">
          {t('up.title.v')}
        </span>
        <span aria-hidden="true" className="absolute bottom-4 right-[22px] top-[150px] w-px bg-rule sm:right-[27px]" />

        {!run && (
          <ul aria-hidden="true" className="space-y-6 pt-3">
            {[72, 58, 80, 46, 64].map((w, i) => <li key={i} className="h-3 rounded-full bg-track" style={{ width: `${w}%` }} />)}
          </ul>
        )}

        {run && phase === 'upload' && (
          <ul aria-hidden="true" className="space-y-6 pt-3">
            {run.lines.slice(0, 6).map((_, i) => <li key={i} className="shimmer h-3 rounded-full" style={{ width: `${50 + ((i * 17) % 35)}%` }} />)}
          </ul>
        )}

        {run && phase !== 'upload' && (
          <ul>
            {rows.slice(0, shown).map((r, i) => {
              const [main, ...rest] = r.line.split('(')
              const sub = rest.length ? `(${rest.join('(')}` : ''
              return (
                <li key={`${i}-${r.line}`} className="lt-line flex items-start gap-3 border-b border-dashed border-rule py-3 last:border-0">
                  {r.recipe ? (
                    <button onClick={() => onOpenDish(r.recipe.id)} aria-label={t('up.openDish', { dish: r.recipe.name[lang] })}
                      className="group shrink-0 overflow-hidden rounded-lg ring-1 ring-line focus-visible:ring-2 focus-visible:ring-primary">
                      <DishPhoto recipe={r.recipe} className="h-12 w-12 sm:h-14 sm:w-14" />
                    </button>
                  ) : (
                    <span className="grid h-12 w-12 shrink-0 place-items-center sm:h-14 sm:w-14">
                      <span className="h-1.5 w-1.5 rounded-full bg-rule" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] leading-snug">
                      <span className="font-semibold">{main.trim()}</span>
                      {sub && <span className="text-muted"> {sub}</span>}
                    </p>
                    {r.recipe && (
                      <button onClick={() => onOpenDish(r.recipe.id)} className="text-left text-[12px] text-muted underline decoration-rule underline-offset-2 hover:text-ink">
                        {t('up.idea', { dish: r.recipe.name[lang] })}
                      </button>
                    )}
                    <div className="mt-2 flex min-h-8 flex-wrap gap-1.5">
                      {i < tagged
                        ? (r.fits.length
                          ? r.fits.map((f) => (
                            <Tag key={f.item_id} fit={f} listing={byItem[f.item_id]}
                              name={itemName(f.item_id, byItem[f.item_id]?.name ?? f.item_id)}
                              note={lang === 'ja' ? f.note_ja ?? f.note : f.note} />
                          ))
                          : <span className="lt-line self-center text-[13px] text-muted">{t('up.noMatch')}</span>)
                        : phase === 'match' && i === tagged && <span className="shimmer h-8 w-40 rounded-full" />}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
