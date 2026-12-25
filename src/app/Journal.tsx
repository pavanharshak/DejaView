'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import {
  createGoogleProvider,
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
  TEST_USER_UID,
  enableTestPreview,
} from '@/lib/firebase'
import {
  fetchAllEntries,
  fetchEntriesByMonthDay,
  fetchEntriesInRange,
  fetchEntry,
  saveEntryToFirestore,
} from '@/lib/journal-store'
import {
  habits,
  hasReflection,
  promptKeys,
  prompts,
  validDate,
  type Entry,
  type Prompt,
} from '@/lib/journal'

const paths = {
  mark: 'M5 5h14a1 1 0 0 1 1 1v13H4V6a1 1 0 0 1 1-1Zm2-2v4m10-4v4M4 9h16M8 13h2m4 0h2m-8 4h2m4 0h2',
  book: 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-1v5l4 2',
  chart: 'M4 20h16M7 16v-4m5 4V5m5 11V9',
  calendar: 'M5 5h14a1 1 0 0 1 1 1v13H4V6a1 1 0 0 1 1-1Zm2-2v4m10-4v4M4 9h16',
  left: 'm15 18-6-6 6-6',
  right: 'm9 18 6-6-6-6',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  heart:
    'M20.8 8.5c0 4-8.8 9.5-8.8 9.5S3.2 12.5 3.2 8.5a4.5 4.5 0 0 1 8.8-1 4.5 4.5 0 0 1 8.8 1Z',
  growth: 'm3 17 6-6 4 4 7-8m-6 0h6v6',
  sun: 'M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-6-3-2 4-4 2 2-4 4-2Z',
  lock: 'M6 10h12v10H6Zm2 0V7a4 4 0 0 1 8 0v3m-4 4v2',
  save: 'M4 4h13l3 3v13H4Zm4 0v6h8V4M8 20v-6h8v6',
  close: 'm6 6 12 12M18 6 6 18',
  check: 'm5 12 4 4L19 6',
  spark: 'M12 2c0 6 4 10 10 10-6 0-10 4-10 10 0-6-4-10-10-10 6 0 10-4 10-10Z',
  download: 'M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2',
}
type IconName = keyof typeof paths

function Icon({ name, size = 19 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={paths[name]} />
    </svg>
  )
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09A6.97 6.97 0 0 1 5.49 12c0-.73.13-1.43.35-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  )
}

function Botanical() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 490 265"
      fill="none"
      className="pointer-events-none absolute right-0 bottom-0 h-full w-[55%] min-w-57 object-contain max-sm:opacity-35"
      preserveAspectRatio="xMaxYMax meet"
    >
      <g stroke="#afc49b" opacity=".39" strokeWidth="1">
        <circle cx="355" cy="130" r="102" />
        <circle cx="355" cy="130" r="119" strokeDasharray="2 6" />
        <circle cx="355" cy="130" r="82" />
      </g>
      <g stroke="#9eb88a" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M271 264c30-44 70-101 111-187m-81 142c-28-9-58-34-66-65 38 8 53 30 66 65Zm19-28c-20-15-36-42-37-75 28 14 40 44 37 75Zm21-36c-21-18-26-46-22-77 24 20 27 49 22 77Zm19-34c-11-21-12-44 1-72 13 18 11 47-1 72Zm10-20c4-32 18-54 49-65-7 30-28 52-49 65Zm-23 47c17-29 50-42 80-39-17 25-48 43-80 39Zm-21 34c22-24 57-31 86-22-22 20-58 29-86 22Zm-26 40c22-22 55-25 85-16-24 19-55 27-85 16Z"
          fill="#355342"
        />
        <path
          d="m241 163 55 50m-8-86 28 57m6-95 18 59m22-89-2 57m46-71-32 52m41 17-62 31m48 16-69 20m43 28-67 12"
          opacity=".7"
        />
      </g>
      <g stroke="#d5d7a6" strokeWidth="1.2" opacity=".85">
        <path d="M259 79v19m-9-9h18m-16-7 13 14m-13 0 13-14m178-18v14m-7-7h14m-5 124v12m-6-6h12M225 122v10m-5-5h10" />
        <circle cx="280" cy="115" r="2" />
        <circle cx="446" cy="138" r="2" />
        <circle cx="405" cy="231" r="2" />
      </g>
    </svg>
  )
}

const navigation = [
  { label: 'Daily Journal', icon: 'book' },
  { label: 'On This Day', icon: 'history' },
  { label: 'Insights', icon: 'chart' },
] as const

const control =
  'rounded-lg border border-line bg-[#fafaf6] px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/90 min-h-11 w-full'
const primary =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-pine px-4 py-2 text-sm font-semibold text-white hover:bg-[#395b48] disabled:opacity-65'
const quiet =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-semibold hover:bg-moss disabled:opacity-60'
const card = 'min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-6'
const monthDayFmt = { month: 'long', day: 'numeric' } as const
const moodWords = ['Rough', 'Low', 'Okay', 'Good', 'Great'] as const

function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function localTimezone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

function draftStorageKey(uid: string) {
  return `daymark-drafts:${uid}`
}

function readDrafts(uid: string): Record<string, Entry> {
  if (typeof window === 'undefined') return {}
  try {
    const parsed = JSON.parse(window.localStorage.getItem(draftStorageKey(uid)) ?? '{}')
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeDrafts(uid: string, drafts: Record<string, Entry>) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(draftStorageKey(uid), JSON.stringify(drafts))
  } catch {
    // Keep the in-memory draft usable if browser storage is unavailable.
  }
}

function formatDate(date: string, options: Intl.DateTimeFormatOptions) {
  return date
    ? new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(
        new Date(`${date}T12:00:00Z`),
      )
    : ''
}

function shiftDay(date: string, delta: number) {
  const next = new Date(`${date}T12:00:00Z`)
  next.setUTCDate(next.getUTCDate() + delta)
  return next.toISOString().slice(0, 10)
}

function friendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err && 'code' in err ? String((err as { code: unknown }).code) : ''
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Sign-in was cancelled before finishing.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.'
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Auth. Add your github.io domain under Firebase Console → Security → Authentication → Settings → Authorized domains.'
    case 'auth/network-request-failed':
      return 'Network error during sign-in. Check your connection and try again.'
    default:
      return 'Could not sign in with Google. Please try again.'
  }
}

function Section({
  title,
  subtitle,
  icon,
  tone,
  children,
}: {
  title: string
  subtitle: string
  icon: IconName
  tone: string
  children: ReactNode
}) {
  return (
    <section className={card}>
      <div className="mb-5 flex items-center gap-3">
        <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}>
          <Icon name={icon} size={21} />
        </span>
        <div>
          <h3 className="font-editorial text-xl font-medium leading-tight">{title}</h3>
          <p className="mt-0.5 text-sm text-muted">{subtitle}</p>
        </div>
      </div>
      <div className="grid gap-4">{children}</div>
    </section>
  )
}

function Rating({
  label,
  value,
  change,
  mood,
}: {
  label: string
  value?: number | null
  change: (value: number | null) => void
  mood?: boolean
}) {
  const words = mood ? moodWords : ['Drained', 'Low', 'Steady', 'Energized', 'Buzzing']
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="grid grid-cols-5 gap-1.5">
        {words.map((word, i) => (
          <button
            key={word}
            type="button"
            title={word}
            aria-label={`${label}: ${i + 1} of 5, ${word}`}
            aria-pressed={value === i + 1}
            onClick={() => change(value === i + 1 ? null : i + 1)}
            className={`grid min-h-11 min-w-0 place-items-center rounded-md border text-sm font-semibold ${
              value === i + 1
                ? 'border-pine bg-pine text-white'
                : 'border-line bg-[#f8f9f5] text-pine hover:bg-moss'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between gap-1 text-sm text-muted">
        <span>{value ? words[value - 1] : 'Low'}</span>
        {!value && <span>High</span>}
      </div>
    </fieldset>
  )
}

function EntrySummary({
  entry,
  open,
  onToggle,
  gridLayout = false,
}: {
  entry: Entry
  open: boolean
  onToggle: (isOpen: boolean) => void
  gridLayout?: boolean
}) {
  return (
    <details
      open={open}
      onToggle={(e) => onToggle((e.currentTarget as HTMLDetailsElement).open)}
      className="group rounded-xl border border-line bg-white"
    >
      <summary className="flex min-h-13 list-none items-center justify-between gap-3 rounded-xl px-4 py-3 hover:bg-moss [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 wrap-break-word">
          <span className="flex items-center gap-2">
            <span className="text-sm font-bold text-pine">{entry.date.slice(0, 4)}</span>
            {entry.mood != null && (
              <span className="rounded-full bg-moss px-2 py-0.5 text-xs font-medium text-pine">
                {moodWords[entry.mood - 1]} ({entry.mood}/5)
              </span>
            )}
          </span>
          <span className="block text-sm">{entry.headline || 'Daily reflection'}</span>
        </span>
        <span className="transition-transform group-open:rotate-90">
          <Icon name="right" size={16} />
        </span>
      </summary>
      <dl className={`${gridLayout ? 'grid gap-3 border-t border-line px-4 py-4 text-sm wrap-break-word sm:grid-cols-2' : 'grid gap-3 border-t border-line px-4 py-4 text-sm wrap-break-word'}`}>
        {entry.mood != null && (
          <div>
            <dt className="font-semibold">Mood</dt>
            <dd>{entry.mood} / 5</dd>
          </div>
        )}
        {entry.energy != null && (
          <div>
            <dt className="font-semibold">Energy</dt>
            <dd>{entry.energy} / 5</dd>
          </div>
        )}
        {promptKeys
          .filter((key) => key !== 'headline' && entry[key])
          .map((key) => (
            <div key={key}>
              <dt className="font-semibold">{prompts[key][0]}</dt>
              <dd className="whitespace-pre-wrap text-muted">{entry[key]}</dd>
            </div>
          ))}
        {entry.movement && (
          <div>
            <dt className="font-semibold">Movement</dt>
            <dd>{entry.movement === 'yes' ? 'Yes' : 'No'}</dd>
          </div>
        )}
        {Boolean(entry.habits?.length) && (
          <div>
            <dt className="font-semibold">Core habits</dt>
            <dd>{entry.habits?.join(', ')}</dd>
          </div>
        )}
      </dl>
    </details>
  )
}

function Timeline({
  date,
  matches,
  loading,
  defaultExpandFirst = false,
  gridLayout = false,
}: {
  date: string
  matches: Entry[]
  loading?: boolean
  defaultExpandFirst?: boolean
  gridLayout?: boolean
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (defaultExpandFirst && matches[0]) {
      setExpanded({ [matches[0].date]: true })
    } else {
      setExpanded({})
    }
  }, [date, defaultExpandFirst, matches.length])

  if (loading) {
    return (
      <div className="rounded-xl border border-line bg-[#f9faf6] px-4 py-6 text-center text-sm text-muted">
        Loading recorded years…
      </div>
    )
  }

  if (!matches.length) {
    return (
      <div className="rounded-xl border border-dashed border-[#c9cebf] bg-[#f9faf6] px-4 py-6 text-center">
        <span className="mx-auto grid size-10 place-items-center rounded-full bg-moss text-pine">
          <Icon name="book" size={17} />
        </span>
        <p className="mt-2.5 text-sm font-semibold">No recorded entries yet</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Reflections from {formatDate(date, monthDayFmt) || 'this day'} will appear here in future
          years.
        </p>
      </div>
    )
  }

  const allExpanded = matches.every((e) => expanded[e.date])

  return (
    <div className="grid gap-2.5">
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <span>
          {matches.length} recorded {matches.length === 1 ? 'year' : 'years'}
        </span>
        {matches.length > 1 && (
          <button
            type="button"
            className="font-semibold text-pine hover:underline"
            onClick={() => {
              if (allExpanded) {
                setExpanded({})
              } else {
                const next: Record<string, boolean> = {}
                for (const m of matches) next[m.date] = true
                setExpanded(next)
              }
            }}
          >
            {allExpanded ? 'Collapse all' : 'Expand all'}
          </button>
        )}
      </div>
      {matches.map((entry) => (
        <EntrySummary
          key={entry.date}
          entry={entry}
          open={Boolean(expanded[entry.date])}
          gridLayout={gridLayout}
          onToggle={(isOpen) => setExpanded((prev) => ({ ...prev, [entry.date]: isOpen }))}
        />
      ))}
    </div>
  )
}

function MoodCalendar({
  date,
  today,
  entries,
  onSelect,
  onClose,
  month,
  setMonth,
}: {
  date: string
  today: string
  entries: Entry[]
  onSelect: (date: string) => void
  onClose: () => void
  month: string
  setMonth: (month: string) => void
}) {
  const calendarRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        onClose()
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  const [year, monthNumber] = month.split('-').map(Number)
  const first = new Date(Date.UTC(year, monthNumber - 1, 1))
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const startOffset = first.getUTCDay()
  const wellbeingByDate = new Map<string, number>()
  for (const entry of entries) {
    if (!entry.date.startsWith(`${month}-`)) continue
    const values = [entry.mood, entry.energy].filter((value): value is number => value != null)
    if (!values.length) continue
    wellbeingByDate.set(
      entry.date,
      Math.round(values.reduce((sum, value) => sum + value, 0) / values.length),
    )
  }

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(year, monthNumber - 1 + delta, 1))
    setMonth(`${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, '0')}`)
  }

  const cells = Array.from({ length: 42 }, (_, index) => {
    const day = index - startOffset + 1
    if (day < 1 || day > daysInMonth) return null
    return `${month}-${String(day).padStart(2, '0')}`
  })

  return (
    <div ref={calendarRef} className="fixed inset-x-3 top-1/2 z-50 max-h-[calc(100vh-1.5rem)] -translate-y-1/2 overflow-y-auto rounded-xl border border-line bg-white p-3 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-[310px] sm:max-h-none sm:-translate-y-0" role="dialog" aria-label="Choose journal date">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className="grid size-9 place-items-center rounded-lg hover:bg-moss" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
          <Icon name="left" size={16} />
        </button>
        <div className="flex items-center gap-1">
          <select
            aria-label="Calendar month"
            value={String(monthNumber)}
            onChange={(event) => setMonth(`${year}-${String(Number(event.target.value)).padStart(2, '0')}`)}
            className="min-h-9 appearance-none rounded-lg border-0 bg-transparent px-1.5 pr-1 text-sm font-semibold text-ink outline-none hover:bg-moss cursor-pointer"
          >
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index + 1} value={index + 1}>{formatDate(`${year}-${String(index + 1).padStart(2, '0')}-01`, { month: 'long' })}</option>
            ))}
          </select>
          <select
            aria-label="Calendar year"
            value={String(year)}
            onChange={(event) => setMonth(`${event.target.value}-${String(monthNumber).padStart(2, '0')}`)}
            className="min-h-9 appearance-none rounded-lg border-0 bg-transparent px-1.5 pr-1 text-sm font-semibold text-ink outline-none hover:bg-moss cursor-pointer"
          >
            {Array.from({ length: 101 }, (_, index) => 2000 + index)
              .reverse()
              .map((optionYear) => (
                <option key={optionYear} value={optionYear}>{optionYear}</option>
              ))}
          </select>
        </div>
        <button
          type="button"
          className="grid size-9 place-items-center rounded-lg hover:bg-moss disabled:opacity-40"
          aria-label="Next month"
          disabled={false}
          onClick={() => shiftMonth(1)}
        >
          <Icon name="right" size={16} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => <span key={label} className="py-1">{label}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, index) => {
          if (!cell) return <span key={`blank-${index}`} />
          const wellbeing = wellbeingByDate.get(cell)
          const disabled = false
          const wellbeingClass = wellbeing === 1
            ? 'bg-[#f4b6b1] text-[#70332e]'
            : wellbeing != null && wellbeing <= 3
              ? 'bg-[#f7dfa1] text-[#6f5618]'
              : wellbeing != null
                ? 'bg-[#bad8b2] text-[#31543a]'
                : 'bg-[#f8f9f5] text-ink hover:bg-moss'
          return (
            <button
              key={cell}
              type="button"
              disabled={disabled}
              aria-label={formatDate(cell, { month: 'long', day: 'numeric', year: 'numeric' })}
              aria-pressed={date === cell}
              onClick={() => { onSelect(cell); onClose() }}
              className={`grid aspect-square min-w-0 place-items-center rounded-md text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-35 ${wellbeingClass} ${date === cell ? 'ring-2 ring-pine ring-offset-1' : ''}`}
            >
              {Number(cell.slice(-2))}
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2 text-[11px] text-muted">
        <span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-[#f4b6b1]" /> Avg. 1</span>
        <span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-[#f7dfa1]" /> Avg. 2–3</span>
        <span className="flex items-center gap-1"><span className="size-2 rounded-sm bg-[#bad8b2]" /> Avg. 4–5</span>
      </div>
    </div>
  )
}

function Insights({
  uid,
  date,
  chooseDate,
  refreshKey,
}: {
  uid: string | null
  date: string
  chooseDate: (date: string) => void
  refreshKey: number
}) {
  const [windowLength, setWindowLength] = useState(30)
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!uid || !date) {
      setEntries([])
      return
    }
    let active = true
    setLoading(true)
    setError('')
    const start = shiftDay(date, 1 - windowLength)
    void fetchEntriesInRange(uid, start, date)
      .then((rows) => {
        if (active) setEntries(rows)
      })
      .catch(() => {
        if (active) setError('Could not load insights right now. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [uid, date, windowLength, refreshKey])

  const scored = entries.filter((e) => e.mood || e.energy)
  const chartEntries = [...scored].sort((a, b) => b.date.localeCompare(a.date))
  const habitCounts = habits.map((habit) => ({
    habit,
    count: entries.filter((entry) => entry.habits?.includes(habit)).length,
  }))
  const chartPoint = (index: number, value: number) => {
    const left = 42
    const right = 12
    const top = 16
    const bottom = 28
    const height = 220
    const width = 720
    const x = chartEntries.length === 1
      ? left + (width - left - right) / 2
      : left + (index * (width - left - right)) / (chartEntries.length - 1)
    const y = bottom === 28
      ? top + ((5 - value) / 4) * (height - top - bottom)
      : top
    return `${x},${y}`
  }
  const moodPoints = chartEntries
    .flatMap((entry, index) => entry.mood == null ? [] : [chartPoint(index, entry.mood)])
    .join(' ')
  const energyPoints = chartEntries
    .flatMap((entry, index) => entry.energy == null ? [] : [chartPoint(index, entry.energy)])
    .join(' ')
  const avg = (key: 'mood' | 'energy') => {
    const values = entries.flatMap((e) => (e[key] == null ? [] : [e[key]]))
    return values.length
      ? `${(values.reduce((a, b) => a + b, 0) / values.length).toFixed(1)} / 5`
      : '—'
  }

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-editorial text-3xl">Your patterns</h2>
          <p className="mt-1 text-sm text-muted">
            Mood and energy leading up to {formatDate(date, monthDayFmt)}.
          </p>
        </div>
        <div className="flex gap-2" aria-label="Time range">
          {[7, 30, 365].map((days) => (
            <button
              type="button"
              key={days}
              className={`${quiet} ${windowLength === days ? 'bg-moss text-pine' : ''}`}
              aria-pressed={windowLength === days}
              onClick={() => setWindowLength(days)}
            >
              {days} days
            </button>
          ))}
        </div>
      </div>
      <div className="my-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          ['Entries', loading ? '…' : entries.length],
          ['Average mood', loading ? '…' : avg('mood')],
          ['Average energy', loading ? '…' : avg('energy')],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl bg-moss p-4">
            <div className="text-sm text-muted">{label}</div>
            <div className="mt-1 font-editorial text-2xl">{value}</div>
          </div>
        ))}
      </div>
      {error && <p className="mb-3 text-sm text-[#8a362d]">{error}</p>}
      {uid && !loading && scored.length > 0 && (
        <div className="mb-5 grid w-full max-w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-4 overflow-hidden lg:grid-cols-2">
          <section className="w-full min-w-0 max-w-full overflow-hidden border-t border-line pt-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-editorial text-xl">Mood & energy trend</h3>
                <p className="text-xs text-muted">Daily ratings across this period</p>
              </div>
              <div className="flex gap-3 text-xs text-muted">
                <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-[#b06a55]" />Mood</span>
                <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-pine" />Energy</span>
              </div>
            </div>
            <div className="max-w-full overflow-x-auto pb-2 overscroll-x-contain">
              <svg viewBox="0 0 720 220" role="img" aria-label="Mood and energy trend chart" className="h-auto w-[560px] max-w-none sm:w-full">
                {[1, 2, 3, 4, 5].map((rating) => {
                  const y = 16 + ((5 - rating) / 4) * 176
                  return (
                    <g key={rating}>
                      <line x1="42" x2="708" y1={y} y2={y} stroke="#dedfd4" strokeWidth="1" />
                      <text x="30" y={y + 4} textAnchor="end" fill="#575e51" fontSize="11">{rating}</text>
                    </g>
                  )
                })}
                {moodPoints && <polyline points={moodPoints} fill="none" stroke="#b06a55" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
                {energyPoints && <polyline points={energyPoints} fill="none" stroke="#2b4637" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
                {chartEntries.map((entry, index) => {
                  const x = chartEntries.length === 1
                    ? 375
                    : 42 + (index * 666) / (chartEntries.length - 1)
                  return (
                    <g key={entry.date}>
                      {entry.mood != null && <circle cx={chartPoint(index, entry.mood).split(',')[0]} cy={chartPoint(index, entry.mood).split(',')[1]} r="4" fill="#b06a55" />}
                      {entry.energy != null && <circle cx={chartPoint(index, entry.energy).split(',')[0]} cy={chartPoint(index, entry.energy).split(',')[1]} r="4" fill="#2b4637" />}
                      {(chartEntries.length <= 8 || index === 0 || index === chartEntries.length - 1) && (
                        <text x={x} y="210" textAnchor="middle" fill="#575e51" fontSize="10">{entry.date.slice(5)}</text>
                      )}
                    </g>
                  )
                })}
              </svg>
            </div>
          </section>

          <section className="w-full min-w-0 max-w-full overflow-hidden border-t border-line pt-4">
            <h3 className="font-editorial text-xl">Mood & habit patterns</h3>
            <p className="text-xs text-muted">How often each rating and habit appears</p>
            <div className="mt-5 grid w-full max-w-full min-w-0 grid-cols-1 gap-5">
              <div className="min-w-0 max-w-full">
                <p className="mb-3 text-sm font-semibold">Habit consistency</p>
                <div className="mb-4 flex flex-wrap gap-3">
                  {habitCounts.map(({ habit, count }) => {
                    const percent = entries.length ? Math.round((count / entries.length) * 100) : 0
                    return (
                      <div key={habit} className="flex min-w-24 items-center gap-2">
                        <div
                          className="grid size-12 shrink-0 place-items-center rounded-full"
                          style={{ background: `conic-gradient(#2b4637 ${percent}%, #e9eee2 ${percent}% 100%)` }}
                          title={`${habit}: ${percent}%`}
                        >
                          <span className="grid size-9 place-items-center rounded-full bg-white text-xs font-bold text-pine">{percent}%</span>
                        </div>
                        <span className="max-w-16 text-xs font-semibold leading-tight">{habit}</span>
                      </div>
                    )
                  })}
                </div>
                <p className="mb-2 text-xs font-semibold text-muted">Daily habit map</p>
                <div className="max-w-full overflow-x-auto overscroll-x-contain pb-2">
                  <div className="grid min-w-max gap-y-2">
                    {habitCounts.map(({ habit }) => (
                      <div key={habit} className="grid grid-cols-[92px_auto] items-center gap-2">
                        <span className="sticky left-0 z-10 w-[92px] bg-white pr-2 text-xs font-semibold" title={habit}>{habit}</span>
                        <div className="flex gap-1 pr-2">
                          {[...chartEntries].map((entry) => {
                            const checked = entry.habits?.includes(habit) ?? false
                            return (
                              <span
                                key={`${habit}-${entry.date}`}
                                title={`${entry.date}: ${habit} ${checked ? 'completed' : 'not completed'}`}
                                className={`size-3.5 shrink-0 rounded-[3px] ${checked ? 'bg-pine' : 'bg-[#edf0e8]'}`}
                              />
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {chartEntries.length > 0 && (
                  <div className="mt-2 grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2 text-[11px] text-muted">
                    <span className="pr-1">Date range</span>
                    <div className="flex justify-between gap-2 border-t border-line pt-1.5">
                      <span>{formatDate(chartEntries[0].date, { month: 'short', day: 'numeric' })}</span>
                      {chartEntries.length > 2 && (
                        <span>{formatDate(chartEntries[Math.floor(chartEntries.length / 2)].date, { month: 'short', day: 'numeric' })}</span>
                      )}
                      <span>{formatDate(chartEntries[chartEntries.length - 1].date, { month: 'short', day: 'numeric' })}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
      <div className="grid gap-2">
        {!uid ? (
          <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
            Sign in with Google to view mood and energy patterns from your saved entries.
          </p>
        ) : loading ? (
          <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
            Loading your recent entries…
          </p>
        ) : scored.length ? (
          scored.map((e) => (
            <button
              key={e.date}
              className={`${quiet} flex-wrap justify-between gap-x-4 text-left`}
              type="button"
              onClick={() => chooseDate(e.date)}
            >
              <span>{formatDate(e.date, { ...monthDayFmt, year: 'numeric' })}</span>
              <span className="text-muted">
                Mood {e.mood ?? '—'} · Energy {e.energy ?? '—'}
              </span>
            </button>
          ))
        ) : (
          <p className="rounded-xl border border-dashed border-line p-5 text-sm text-muted">
            Save mood or energy ratings to start seeing patterns here.
          </p>
        )}
      </div>
    </section>
  )
}

export default function Journal() {
  const [today, setToday] = useState('')
  const [date, setDate] = useState('')
  const [view, setView] = useState<(typeof navigation)[number]['label']>('Daily Journal')
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)

  // Local caches keep Firestore reads tiny even across decades of journaling
  const [savedByDate, setSavedByDate] = useState<Record<string, Entry | null>>({})
  const [monthDayCache, setMonthDayCache] = useState<Record<string, Entry[]>>({})
  const [drafts, setDrafts] = useState<Record<string, Entry>>({})

  const [loadingDay, setLoadingDay] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [status, setStatus] = useState('')
  const [working, setWorking] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [authError, setAuthError] = useState('')
  const [insightsRefresh, setInsightsRefresh] = useState(0)
  const [previewMode, setPreviewMode] = useState(false)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState('')
  const [allEntries, setAllEntries] = useState<Entry[]>([])

  const dialog = useRef<HTMLDialogElement>(null)
  const accountUid = useRef<string | null>(null)
  const localSessionId = useRef<string | null>(null)
  const sessionUnsubscribe = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (!Object.keys(drafts).length) return
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [drafts])

  useEffect(() => {
    const current = localDay()
    setToday(current)
    setDate(current)
    const refreshDay = () => setToday(localDay())
    const timer = window.setInterval(refreshDay, 1_000)
    document.addEventListener('visibilitychange', refreshDay)

    if (!isFirebaseConfigured) {
      setAuthReady(true)
      return () => {
        window.clearInterval(timer)
        document.removeEventListener('visibilitychange', refreshDay)
      }
    }

    const auth = getFirebaseAuth()
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      const changedAccount = accountUid.current !== (nextUser?.uid ?? null)
      accountUid.current = nextUser?.uid ?? null
      setUser(nextUser)
      setAuthReady(true)
      if (changedAccount) {
        setSavedByDate({})
        setMonthDayCache({})
        setDrafts(nextUser ? readDrafts(nextUser.uid) : {})
      }

      if (nextUser) {
        if (changedAccount || !localSessionId.current) {
          sessionUnsubscribe.current?.()
          localSessionId.current = crypto.randomUUID()
          const uid = nextUser.uid
          const sessionId = localSessionId.current
          const sessionRef = doc(getFirebaseDb(), 'users', uid, 'activeSession', 'main')
          void setDoc(sessionRef, {
            sessionId,
            updatedAt: serverTimestamp(),
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          }).catch(() => {
            setStatus('Could not establish a single active session. Please try again.')
          })
          sessionUnsubscribe.current = onSnapshot(sessionRef, (snapshot) => {
            const activeSessionId = snapshot.data()?.sessionId
            if (!snapshot.exists() || !activeSessionId || activeSessionId === sessionId) return
            void (async () => {
              const today = localDay()
              const storedDraft = readDrafts(uid)[today]
              const activeDraft = drafts[today]
              const draft = activeDraft ?? storedDraft
              let saved = true
              if (draft && hasReflection(draft)) {
                const result = await saveEntryToFirestore(uid, draft)
                saved = Boolean(result.entry)
              }
              if (saved) {
                writeDrafts(uid, {})
                setDrafts({})
                setStatus('A newer sign-in started. Your draft was saved and this session was signed out.')
              } else {
                setStatus('A newer sign-in started. Your draft could not be saved; it was kept on this page before sign-out.')
              }
              await signOut(auth).catch(() => undefined)
            })()
          })
        }
      } else {
        sessionUnsubscribe.current?.()
        sessionUnsubscribe.current = null
        localSessionId.current = null
      }
    })

    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshDay)
      sessionUnsubscribe.current?.()
      sessionUnsubscribe.current = null
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (date) setCalendarMonth(date.slice(0, 7))
  }, [date])

  useEffect(() => {
    if (!user) {
      setAllEntries([])
      return
    }
    let active = true
    void fetchAllEntries(user.uid)
      .then((entries) => {
        if (active) setAllEntries(entries)
      })
      .catch(() => {
        if (active) setAllEntries([])
      })
    return () => {
      active = false
    }
  }, [user, insightsRefresh])

  const monthDayKey = date ? date.slice(5) : ''

  // Fetch selected day entry whenever the signed-in user or selected date changes.
  useEffect(() => {
    if (!user || !date) return
    let active = true
    setLoadingDay(true)
    setStatus('')
    void fetchEntry(user.uid, date)
      .then((entry) => {
        if (active) setSavedByDate((prev) => ({ ...prev, [date]: entry }))
      })
      .catch(() => {
        if (active) setStatus('Could not load this day’s entry. Please try again.')
      })
      .finally(() => {
        if (active) setLoadingDay(false)
      })
    return () => {
      active = false
    }
  }, [user, date])

  // Refresh history for every exact date selection, even when the MM-DD is already cached.
  useEffect(() => {
    if (!user || !monthDayKey || !date) return
    let active = true
    setLoadingHistory(true)
    void fetchEntriesByMonthDay(user.uid, monthDayKey)
      .then((rows) => {
        if (active) {
          setMonthDayCache((prev) => ({ ...prev, [monthDayKey]: rows }))
          // Also warm savedByDate for exact date matches we just got
          setSavedByDate((prev) => {
            const next = { ...prev }
            for (const row of rows) next[row.date] = row
            return next
          })
        }
      })
      .catch(() => {
        if (active) setStatus('Could not load past entries for this date.')
      })
      .finally(() => {
        if (active) setLoadingHistory(false)
      })
    return () => {
      active = false
    }
  }, [user, date, monthDayKey])

  const saved = date ? savedByDate[date] ?? null : null
  const draft: Entry = date ? (drafts[date] ?? saved ?? { date }) : { date: '' }
  const isEditableDay = Boolean(date && date === today)
  const isSavedDay = Boolean(date && saved)

  const matches = useMemo(() => {
    if (!date || !monthDayKey) return []
    const rows = monthDayCache[monthDayKey] ?? []
    return rows.filter((e) => e.date.slice(5) === monthDayKey).sort((a, b) => b.date.localeCompare(a.date))
  }, [monthDayCache, monthDayKey, date])

  const select = (next: string) => {
    if (validDate(next)) {
      setDate(next)
      setStatus('')
    }
  }

  const patch = (values: Partial<Entry>) => {
    if (!date || date !== today || !user) return
    setDrafts((prev) => {
      const next = { ...prev, [date]: { ...(prev[date] ?? draft), ...values } }
      writeDrafts(user.uid, next)
      return next
    })
    setStatus('')
  }

  const openAuth = () => {
    setAuthError('')
    if (!dialog.current?.open) dialog.current?.showModal()
  }

  const handleGoogleSignIn = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setAuthError('Add your Firebase config to .env.local (or GitHub Actions variables) first.')
      return
    }
    setWorking(true)
    setAuthError('')
    try {
      await signInWithPopup(getFirebaseAuth(), createGoogleProvider())
      dialog.current?.close()
      setStatus('Signed in with Google.')
    } catch (err) {
      setAuthError(friendlyAuthError(err))
    } finally {
      setWorking(false)
    }
  }, [])

  async function activateTestPreview() {
    setWorking(true)
    setPreviewMode(true)
    try {
      if (isFirebaseConfigured) {
        await signOut(getFirebaseAuth())
      }
    } catch {
      // Preview still opens even if Firebase sign-out is unavailable.
    }
    accountUid.current = TEST_USER_UID
    setUser({
      uid: TEST_USER_UID,
      email: 'preview@daymark.local',
      displayName: 'Test Preview',
    } as User)
    setSavedByDate({})
    setMonthDayCache({})
    setDrafts(readDrafts(TEST_USER_UID))
    setStatus('Test preview loaded.')
    setWorking(false)
  }

  async function handleSignOut() {
    setWorking(true)
    try {
      let retainedDraft = false
      if (!previewMode && user) {
        const today = localDay()
        const draft = drafts[today] ?? saved ?? null
        if (draft && hasReflection(draft)) {
          const result = await saveEntryToFirestore(user.uid, draft)
          if (!result.entry) {
            retainedDraft = true
            setStatus(result.error || 'Your draft could not be saved. It was kept locally before sign-out.')
          } else {
            writeDrafts(user.uid, {})
            setDrafts({})
          }
        }
      }
      if (accountUid.current && !previewMode) {
        await deleteDoc(doc(getFirebaseDb(), 'users', accountUid.current, 'activeSession', 'main')).catch(() => undefined)
      }
      if (previewMode) {
        setPreviewMode(false)
        setUser(null)
        accountUid.current = null
      } else {
        await signOut(getFirebaseAuth())
      }
      setSavedByDate({})
      setMonthDayCache({})
      if (!retainedDraft) setDrafts({})
      if (!retainedDraft) setStatus('Signed out.')
    } catch {
      setStatus('Could not sign out. Please try again.')
    } finally {
      setWorking(false)
    }
  }

  async function save() {
    if (date !== today) {
      setStatus('Past and future entries are view-only. You can edit today’s entry.')
      return
    }
    if (!hasReflection(draft)) {
      setStatus('Add a reflection or check-in before saving.')
      return
    }
    if (!user) {
      openAuth()
      return
    }
    setWorking(true)
    setStatus('')
    try {
      const result = await saveEntryToFirestore(user.uid, draft)
      if (result.entry) {
        const entry = result.entry
        const md = entry.date.slice(5)
        setSavedByDate((prev) => ({ ...prev, [entry.date]: entry }))
        setMonthDayCache((prev) => {
          const existing = prev[md] ?? []
          return {
            ...prev,
            [md]: [entry, ...existing.filter((e) => e.date !== entry.date)].sort((a, b) =>
              b.date.localeCompare(a.date),
            ),
          }
        })
        setDrafts((prev) => {
          const next = { ...prev }
          delete next[entry.date]
          writeDrafts(user.uid, next)
          return next
        })
        setInsightsRefresh((n) => n + 1)
        setStatus('Entry saved.')
      } else {
        setStatus(result.error || 'Could not save this entry.')
      }
    } catch {
      setStatus('Your entry couldn’t be saved. Your edits are still here; please try again.')
    } finally {
      setWorking(false)
    }
  }

  async function handleExport() {
    if (!user) return
    setExporting(true)
    setStatus('')
    try {
      const all = await fetchAllEntries(user.uid)
      const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), entries: all }, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `daymark-backup-${localDay()}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setStatus(`Exported ${all.length} ${all.length === 1 ? 'entry' : 'entries'} to JSON.`)
    } catch {
      setStatus('Could not export your backup right now. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const field = (key: Prompt, multiline = false) => {
    const [label, placeholder] = prompts[key]
    const attributes = {
      className: control,
      placeholder,
      value: draft[key] ?? '',
      maxLength: key === 'headline' ? 140 : 2000,
    }
    return (
      <label className="grid gap-2 text-sm font-semibold" key={key}>
        {label}
        {multiline ? (
          <textarea
            {...attributes}
            className={`${control} min-h-20 resize-y font-normal`}
            rows={2}
            onChange={(e) => patch({ [key]: e.target.value })}
          />
        ) : (
          <input
            {...attributes}
            className={`${control} font-normal`}
            onChange={(e) => patch({ [key]: e.target.value })}
          />
        )}
      </label>
    )
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-[#fdfdf9]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-3 sm:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-10">
          <div className="flex items-center">
          <button
            type="button"
            onClick={() => {
              select(today)
              setView('Daily Journal')
            }}
            className="flex min-h-11 items-center gap-2.5 text-left"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-pine text-[#e5edcf]">
              <Icon name="mark" size={22} />
            </span>
            <span className="font-editorial text-[25px] font-medium tracking-tight">
              DejaView<span className="text-[#667d52]">.</span>
            </span>
          </button>
          {enableTestPreview && <button
            type="button"
            aria-label="Load test preview"
            title=""
            onClick={() => void activateTestPreview()}
            className="size-11 shrink-0 cursor-pointer border-0 bg-transparent p-0 opacity-0"
          />}
          </div>
          <nav
            aria-label="Journal views"
            className="order-last flex w-full flex-wrap justify-center gap-1 rounded-xl border border-line bg-paper p-1 sm:w-auto lg:order-0"
          >
            {navigation.map((item) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={view === item.label}
                onClick={() => setView(item.label)}
                className={`flex min-h-11 items-center gap-2 rounded-lg px-2.5 text-sm font-semibold sm:px-3.5 ${
                  view === item.label ? 'bg-moss text-pine' : 'text-muted hover:bg-white'
                }`}
              >
                <Icon name={item.icon} size={17} />
                {item.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2 justify-self-end">
            {!authReady ? (
              <span className="text-sm text-muted">Loading…</span>
            ) : user ? (
              <>
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    title={user.email ?? user.displayName ?? 'Google account'}
                    referrerPolicy="no-referrer"
                    className="size-10 shrink-0 rounded-full border border-line object-cover"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                ) : (
                  <span
                    title={user.email ?? user.displayName ?? 'Google account'}
                    className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-moss text-sm font-bold text-pine"
                  >
                    {(user.displayName || user.email || 'U')
                      .split(/\s+/)
                      .map((part) => part[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                )}
                <button className={quiet} disabled={working} onClick={() => void handleSignOut()}>
                  Sign out
                </button>
              </>
            ) : (
              <button className={quiet} onClick={openAuth}>
                <Icon name="lock" size={15} /> Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 pt-7 pb-12 sm:px-8 lg:px-10">
        {!isFirebaseConfigured && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-[#d6c29b] bg-[#fbf5e6] px-4 py-3 text-sm text-[#5c461d]"
          >
            <strong>Setup required:</strong> Firebase environment variables are missing. Add your{' '}
            <code className="rounded bg-white/70 px-1">NEXT_PUBLIC_FIREBASE_*</code> keys in{' '}
            <code className="rounded bg-white/70 px-1">.env.local</code> (or GitHub Actions
            variables) and rebuild to enable Google sign-in and cloud storage.
          </div>
        )}

        <section className="relative isolate flex min-h-[254px] items-center overflow-hidden rounded-[22px] bg-pine px-6 py-8 text-[#fbfbef] sm:px-10 lg:px-11">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_86%_60%,#415e48,transparent_68%)]"
          />
          <Botanical />
          <div className="relative z-10 max-w-xl">
            <p className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-[.18em] text-[#dce7cc]">
              <Icon name="spark" size={15} /> A JOURNAL FOR THE LONG VIEW
            </p>
            <h1 className="font-editorial text-[clamp(2.45rem,5vw,4.15rem)] leading-[.99] tracking-[-.045em]">
              A little more <em className="font-normal text-[#dce9bc]">you,</em>
              <br />
              every day.
            </h1>
            <p className="mt-4 max-w-[32rem] text-sm leading-relaxed text-[#e4eddf] sm:text-base">
              Capture how you feel, what you did, and who you’re becoming. Come back to this day,
              year after year.
            </p>
          </div>
        </section>

        <section
          aria-label="Selected date"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl border border-line bg-white text-pine">
              <Icon name="calendar" size={23} />
            </span>
            <div>
              <p className="text-sm font-semibold text-muted">
                {date && date === today ? 'Today' : 'Selected day'}
              </p>
              <p className="font-editorial text-xl sm:text-2xl">
                {formatDate(date, { weekday: 'long', ...monthDayFmt, year: 'numeric' }) ||
                  'Daily reflection'}
              </p>
            </div>
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-2">
            <button
              type="button"
              className={quiet}
              aria-label="Previous day"
              disabled={!date || working}
              onClick={() => select(shiftDay(date, -1))}
            >
              <Icon name="left" size={16} />
            </button>
            <div className="relative">
              <button
                type="button"
                aria-label="Choose date"
                aria-expanded={calendarOpen}
                disabled={working}
                onClick={() => setCalendarOpen((open) => !open)}
                className={`${quiet} max-w-[10.5rem] min-w-0`}
              >
                {date ? formatDate(date, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Choose date'}
              </button>
              {calendarOpen && calendarMonth && (
                <MoodCalendar
                  date={date}
                  today={today}
                  entries={allEntries}
                  onSelect={(next) => select(next)}
                  onClose={() => setCalendarOpen(false)}
                  month={calendarMonth}
                  setMonth={setCalendarMonth}
                />
              )}
            </div>
            <button
              type="button"
              className={quiet}
              aria-label="Next day"
              disabled={!date || working}
              onClick={() => select(shiftDay(date, 1))}
            >
              <Icon name="right" size={16} />
            </button>
            {date !== today && (
              <button
                type="button"
                className={quiet}
                disabled={working}
                onClick={() => select(today)}
              >
                Today
              </button>
            )}
          </div>
        </section>

        <p
          role="status"
          className={status ? 'mt-3 rounded-lg bg-moss px-4 py-2 text-sm text-pine' : 'sr-only'}
        >
          {status}
        </p>

        {view === 'Daily Journal' ? (
          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(330px,.8fr)] lg:items-stretch">
            <div className="min-w-0">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-editorial text-[29px] leading-tight">Daily reflection</h2>
                  <p className="mt-1 text-sm text-muted">
                    {loadingDay
                      ? 'Loading entry…'
                      : isEditableDay
                        ? 'A few honest lines are enough.'
                        : 'View-only entry.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={working || loadingDay || !date || !isEditableDay}
                  onClick={() => void save()}
                  className={primary}
                >
                  <Icon name={!isEditableDay ? 'lock' : saved && !drafts[date] ? 'check' : 'save'} size={16} />
                  {working
                    ? 'Please wait…'
                    : !isEditableDay
                      ? isSavedDay
                        ? 'Saved · view only'
                        : 'View only'
                      : saved && !drafts[date]
                        ? 'Saved entry'
                        : 'Save entry'}
                </button>
              </div>
              {!isEditableDay && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-line bg-moss px-4 py-3 text-sm text-pine">
                  <Icon name="lock" size={16} />
                  <span>
                    {isSavedDay
                      ? 'This saved entry is read-only. Edit controls are available only for today.'
                      : 'There is no saved entry for this day.'}
                  </span>
                </div>
              )}
              <fieldset
                disabled={working || loadingDay || !isEditableDay}
                className="grid min-w-0 gap-4 md:grid-cols-2"
              >
                <Section
                  title="Mind & Emotions"
                  subtitle="Check in with how you feel."
                  icon="heart"
                  tone="bg-[#f5e8e5] text-[#804b45]"
                >
                  <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
                    <Rating
                      label="Mood"
                      value={draft.mood}
                      change={(mood) => patch({ mood })}
                      mood
                    />
                    <Rating
                      label="Energy"
                      value={draft.energy}
                      change={(energy) => patch({ energy })}
                    />
                  </div>
                  {field('trigger')}
                  {field('headline')}
                </Section>
                <Section
                  title="Growth & Productivity"
                  subtitle="Notice what moved you forward."
                  icon="growth"
                  tone="bg-moss text-pine"
                >
                  {field('win')}
                  {field('friction')}
                  {field('learned')}
                </Section>
                <Section
                  title="Health & Habits"
                  subtitle="Make a note of how you cared for yourself."
                  icon="sun"
                  tone="bg-[#f7efd8] text-[#745820]"
                >
                  {field('sleep')}
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold">Did you move today?</legend>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draft.movement === 'yes'}
                      aria-label="Did you move today"
                      disabled={working || loadingDay || !isEditableDay}
                      onClick={() => {
                        if (!date || date !== today || !user) return
                        setDrafts((prev) => {
                          const current = prev[date] ?? draft
                          const nextMovement: 'yes' | 'no' = current.movement === 'yes' ? 'no' : 'yes'
                          const next = { ...prev, [date]: { ...current, movement: nextMovement } }
                          writeDrafts(user.uid, next)
                          return next
                        })
                        setStatus('')
                      }}
                      className="flex min-h-11 w-fit items-center gap-3 rounded-lg border border-line bg-[#f8f9f5] px-3 py-1.5 hover:bg-moss disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span
                        aria-hidden="true"
                        className={`relative grid h-7 w-12 shrink-0 place-items-center rounded-full transition-colors ${draft.movement === 'yes' ? 'bg-pine' : 'bg-[#dfe3d8]'}`}
                      >
                        <span
                          className={`absolute grid size-5 place-items-center rounded-full text-[11px] font-bold shadow-sm transition-transform ${draft.movement === 'yes' ? 'translate-x-2.5 bg-white text-pine' : '-translate-x-2.5 bg-white text-muted'}`}
                        >
                          {draft.movement === 'yes' ? 'Y' : 'N'}
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-pine">
                        {draft.movement === 'yes' ? 'Moved' : draft.movement === 'no' ? 'Rest / no movement' : 'Not selected'}
                      </span>
                    </button>
                  </fieldset>
                  <fieldset>
                    <legend className="mb-1 text-sm font-semibold">Core habits</legend>
                    <div className="flex flex-wrap gap-x-3">
                      {habits.map((habit) => (
                        <label key={habit} className="flex min-h-11 items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="size-4 accent-pine"
                            checked={draft.habits?.includes(habit) ?? false}
                            onChange={(e) =>
                              patch({
                                habits: e.target.checked
                                  ? [...(draft.habits ?? []), habit]
                                  : (draft.habits ?? []).filter((h) => h !== habit),
                              })
                            }
                          />
                          {habit}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </Section>
                <Section
                  title="Life Direction & Future You"
                  subtitle="Leave something for your future self."
                  icon="compass"
                  tone="bg-[#eae8f3] text-[#5e537a]"
                >
                  {field('goal')}
                  {field('priority')}
                  {field('future', true)}
                </Section>
              </fieldset>
            </div>
            <aside className="min-w-0 space-y-4 lg:flex lg:flex-col">
              <section className={`${card} lg:flex-1`}>
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-moss text-pine">
                    <Icon name="history" size={20} />
                  </span>
                  <div>
                    <h2 className="font-editorial text-xl">On this day</h2>
                    <p className="text-sm text-muted">
                      {formatDate(date, monthDayFmt) || 'Same date, earlier years'}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <Timeline date={date} matches={matches} loading={loadingHistory} />
                </div>
                <button
                  type="button"
                  className="mt-3 flex min-h-11 w-full items-center justify-between gap-2 text-left text-sm font-semibold text-pine hover:underline"
                  onClick={() => setView('On This Day')}
                >
                  Explore timeline <Icon name="arrow" size={17} />
                </button>
              </section>
              <p className="flex items-start gap-2 px-1 text-sm leading-relaxed text-muted">
                <Icon name="lock" size={15} />
                {user
                  ? 'Your saved entries are synced privately to your Google account in Firestore.'
                  : 'Sign in with Google to save privately. Until then, drafts stay on this page.'}
              </p>
            </aside>
          </div>
        ) : view === 'On This Day' ? (
          <section className={`${card} mt-6`}>
            <h2 className="font-editorial text-3xl">On this day</h2>
            <p className="mt-2 mb-5 text-sm text-muted">
              Every reflection from {formatDate(date, monthDayFmt)}, newest first across all
              recorded years. Pick a different date to look back.
            </p>
            <Timeline
              date={date}
              matches={matches}
              loading={loadingHistory}
              defaultExpandFirst
              gridLayout
            />
          </section>
        ) : (
          <div className="mt-6">
            <Insights
              uid={user?.uid ?? null}
              date={date}
              refreshKey={insightsRefresh}
              chooseDate={(next) => {
                select(next)
                setView('Daily Journal')
              }}
            />
          </div>
        )}

        <footer className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm text-muted">
          <span>DejaView · A journal for the long view</span>
          <div className="flex items-center gap-4">
            {user && (
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleExport()}
                className="inline-flex items-center gap-1.5 font-semibold text-pine hover:underline disabled:opacity-60"
              >
                <Icon name="download" size={15} />
                {exporting ? 'Exporting…' : 'Export JSON backup'}
              </button>
            )}
            <span>One day at a time.</span>
          </div>
        </footer>
      </main>

      <dialog
        ref={dialog}
        aria-labelledby="account-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-paper p-6 text-ink shadow-2xl backdrop:bg-ink/55"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="account-title" className="font-editorial text-2xl">
              Make it your journal
            </h2>
            <p className="mt-1 text-sm text-muted">
              Sign in with Google to save and revisit your reflections across every year.
            </p>
          </div>
          <button
            type="button"
            className={quiet}
            aria-label="Close account dialog"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="mt-5 grid gap-4">
          <button
            type="button"
            disabled={working}
            onClick={() => void handleGoogleSignIn()}
            className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink shadow-xs hover:bg-moss disabled:opacity-65"
          >
            <GoogleMark />
            {working ? 'Connecting to Google…' : 'Continue with Google'}
          </button>
          {authError && (
            <p role="alert" className="text-sm text-[#8a362d]">
              {authError}
            </p>
          )}
          <p className="text-xs leading-relaxed text-muted">
            Entries are stored privately under your Google account ID in Cloud Firestore. Unsaved
            edits stay on this page until you sign in.
          </p>
        </div>
      </dialog>
    </div>
  )
}
