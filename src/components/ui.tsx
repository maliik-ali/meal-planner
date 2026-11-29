import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cx } from '../lib/format'
import { useStore } from '../lib/store'
import { DISCLAIMER, type Badge as BadgeName } from '../lib/types'

const BADGE_STYLE: Record<BadgeName, string> = {
  healthy: 'bg-leaf-soft text-leaf',
  ok: 'bg-ok-soft text-ok',
  limit: 'bg-limit-soft text-limit',
}

const BADGE_LABEL: Record<BadgeName, string> = {
  healthy: 'Healthy',
  ok: 'OK',
  limit: 'Limit',
}

export function Badge({ badge, large = false }: { badge: BadgeName; large?: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full font-extrabold uppercase tracking-wide',
        large ? 'px-3 py-1 text-sm' : 'px-2.5 py-1 text-[11px]',
        BADGE_STYLE[badge],
      )}
    >
      {BADGE_LABEL[badge]}
    </span>
  )
}

export function Disclaimer() {
  return <p className="text-xs leading-relaxed text-muted">{DISCLAIMER}</p>
}

export function ScreenHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string
  title: string
  children?: ReactNode
}) {
  return (
    <header className="rounded-b-[2rem] bg-leaf px-5 pb-6 text-white pt-[calc(env(safe-area-inset-top)+0.85rem)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          {eyebrow ? <p className="text-sm font-bold text-white/75">{eyebrow}</p> : null}
          <h1 className="mt-1 font-serif text-[2rem] leading-none">{title}</h1>
        </div>
        <Link
          to="/settings"
          aria-label="Settings"
          className="grid h-11 w-11 place-items-center rounded-full bg-white/15"
        >
          <Gear />
        </Link>
      </div>
      {children}
      <OfflineNote />
    </header>
  )
}

function OfflineNote() {
  const { online } = useStore()
  if (online) return null
  return <p className="mt-3 text-sm font-bold text-white/85">Offline — everything here is saved on this phone.</p>
}

function Gear() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.4 13.5a7.7 7.7 0 0 0 .1-1.5 7.7 7.7 0 0 0-.1-1.5l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2.6-1.5l-.4-2.5h-4l-.4 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.4-1-2 3.4 2 1.6a7.7 7.7 0 0 0-.1 1.5 7.7 7.7 0 0 0 .1 1.5l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.6ZM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5Z"
      />
    </svg>
  )
}

export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40">
      <button type="button" className="absolute inset-0 bg-ink/45" aria-label="Close" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        className="absolute inset-x-0 bottom-0 mx-auto max-h-[86dvh] w-full max-w-md overflow-y-auto rounded-t-[1.75rem] bg-card px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="sheet-title" className="font-serif text-2xl">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="min-h-11 rounded-full px-3 font-bold text-leaf">
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Bars({
  points,
  max,
  label,
}: {
  points: Array<{ key: string; label: string; value: number; tone?: 'leaf' | 'saffron' }>
  max: number
  label: string
}) {
  const ceiling = Math.max(max, ...points.map((point) => point.value), 1)
  return (
    <div className="flex h-36 items-end gap-2" role="img" aria-label={label}>
      {points.map((point) => (
        <div key={point.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
          <span className="text-[10px] font-bold tabular-nums text-muted">{Math.round(point.value)}</span>
          <div
            className={cx('w-full rounded-t-lg', point.tone === 'saffron' ? 'bg-saffron' : 'bg-leaf')}
            style={{ height: `${Math.max(6, (point.value / ceiling) * 100)}%` }}
          />
          <span className="text-[10px] font-bold text-muted">{point.label}</span>
        </div>
      ))}
    </div>
  )
}
