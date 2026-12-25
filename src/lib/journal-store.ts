'use client'

import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  runTransaction,
  where,
  type DocumentData,
} from 'firebase/firestore'
import { getFirebaseDb, TEST_USER_UID } from './firebase'

const TEST_STORAGE_KEY = 'daymark-test-entries-v4'

const recentHeadlines = [
  'A calm and focused day',
  'Small progress felt meaningful',
  'A busy day with good moments',
  'Made room for what mattered',
  'Steady, thoughtful, and productive',
  'A gentle reset at the end of the day',
  'Came back to myself and found momentum',
]

const wins = [
  'Finished an important task before lunch.',
  'Made time for a workout and felt better afterward.',
  'Had a useful conversation with a friend or colleague.',
  'Prepared meals and kept the day organized.',
  'Completed a project milestone.',
]

const friction = [
  'A few too many distractions.',
  'An unexpected schedule change.',
  'Low energy during the afternoon.',
  'Too much screen time.',
  'One task took longer than planned.',
]

const learned = [
  'A slower start can still lead to a meaningful day.',
  'Writing down the next step makes work easier.',
  'Rest is part of making progress.',
  'Protecting one focus block changes the whole day.',
  'Small routines are more reliable than perfect plans.',
]

function pad(value: number) {
  return String(value).padStart(2, '0')
}

function dateFor(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`
}

function seedEntry(date: string, index: number): Entry {
  const seed = [...date].reduce((total, char) => total + char.charCodeAt(0), index)
  const mood = (seed % 5) + 1
  const energy = ((seed * 3) % 5) + 1
  const movement = seed % 3 === 0 ? 'no' : 'yes'
  const selectedHabits: Habit[] = []
  if (seed % 2 === 0) selectedHabits.push('Hydration')
  if (seed % 3 !== 1) selectedHabits.push('Food')
  if (seed % 4 !== 2) selectedHabits.push('Sweating Out')
  if (seed % 5 !== 3) selectedHabits.push('Learning')

  return {
    date,
    mood,
    energy,
    movement,
    habits: selectedHabits,
    headline: recentHeadlines[index % recentHeadlines.length],
    trigger: index % 4 === 0
      ? 'A planned morning and fewer interruptions.'
      : 'Ordinary routines and small conversations shaped the day.',
    win: wins[seed % wins.length],
    friction: friction[(seed + 2) % friction.length],
    learned: learned[(seed + 3) % learned.length],
    sleep: `${6 + (seed % 3)} hours, ${seed % 2 ? 'restless at times' : 'well rested'}`,
    movementNote: movement === 'yes'
      ? ['A 30-minute walk.', 'A short gym session.', 'Stretching and a long walk.'][seed % 3]
      : 'A rest day with light stretching.',
    goal: index % 5 === 0
      ? 'Make steady progress on one meaningful goal.'
      : 'Keep the day balanced and intentional.',
    priority: ['Family and close relationships', 'Deep work', 'Health and recovery', 'Learning', 'Personal creativity'][seed % 5],
    future: 'Remember that consistency matters more than a perfect day.',
  }
}

function generateTestEntries(): Entry[] {
  const entries: Entry[] = []
  let index = 0

  // Seven recent consecutive days across 2022-2026.
  for (let year = 2022; year <= 2026; year += 1) {
    for (let day = 19; day <= 25; day += 1) {
      entries.push(seedEntry(dateFor(year, 12, day), index++))
    }
  }

  // Last three days of November for 2024-2026.
  for (let year = 2024; year <= 2026; year += 1) {
    for (let day = 28; day <= 30; day += 1) {
      entries.push(seedEntry(dateFor(year, 11, day), index++))
    }
  }

  // Ten random November dates for 2024-2026.
  const novemberDates = [
    [2024, 3, 7, 9, 12, 15, 18, 21, 24, 26, 29],
    [2025, 2, 5, 8, 11, 14, 19, 22, 25, 27, 30],
    [2026, 4, 6, 10, 13, 17, 20, 23, 26, 27, 1],
  ]
  for (const yearEntry of novemberDates) {
    const year = yearEntry[0]
    for (let position = 1; position < yearEntry.length; position += 1) {
      entries.push(seedEntry(dateFor(year, 11, yearEntry[position]), index++))
    }
  }

  // Exactly 100 unique, well-distributed dates during 2026.
  const existing2026 = new Set(entries.filter((entry) => entry.date.startsWith('2026-')).map((entry) => entry.date))
  const monthLengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  let randomCount = 0
  for (let step = 0; randomCount < 100 && step < 365; step += 1) {
    const serial = (step * 37) % 365
    let remaining = serial
    let month = 0
    for (; month < monthLengths.length; month += 1) {
      if (remaining < monthLengths[month]) break
      remaining -= monthLengths[month]
    }
    const date = dateFor(2026, month + 1, remaining + 1)
    if (!existing2026.has(date)) {
      existing2026.add(date)
      entries.push(seedEntry(date, index++))
      randomCount += 1
    }
  }

  return entries.sort((a, b) => b.date.localeCompare(a.date))
}

const testEntries: Entry[] = generateTestEntries()

/*
  {
    date: '2026-12-25', mood: 4, energy: 4, movement: 'yes', habits: ['Reading', 'Hydration'],
    headline: 'A calm and productive Christmas morning', trigger: 'Slow breakfast and a clear start.',
    win: 'Finished the journal layout and verified the local setup.', friction: 'Port conflicts from stale servers.',
    learned: 'Keeping one server process active makes local testing much easier.', sleep: '7.5 hours, rested',
    movementNote: 'A relaxed 30-minute walk after lunch.', goal: 'Ship the app confidently.',
    priority: 'Test the diary, data rules, and view-only behavior.', future: 'Remember how much small consistency compounds.',
  },
  {
    date: '2026-12-24', mood: 3, energy: 3, movement: 'no', habits: ['Coding'],
    headline: 'A quieter day before Christmas', trigger: 'A busy afternoon and lower energy.',
    win: 'Resolved the Firebase environment setup.', friction: 'Too many browser tabs and notifications.',
    learned: 'Small focused sessions are more effective than long ones.', sleep: '6.5 hours',
    movementNote: 'Light stretching.', goal: 'Finish remaining app checks.', priority: 'Stay focused.', future: 'Keep tomorrow deliberately simple.',
  },
  {
    date: '2026-12-20', mood: 5, energy: 4, movement: 'yes', habits: ['Reading', 'Coding', 'Hydration'],
    headline: 'Good ideas arrived in the morning', win: 'Built a feature end to end.',
    friction: 'Some setup time was spent on tooling.', learned: 'Documenting decisions saves time later.', sleep: '8 hours',
    movementNote: 'Strength training for 40 minutes.', goal: 'Maintain momentum.', priority: 'Build useful things.',
    future: 'Keep protecting the morning focus block.',
  },
  {
    date: '2026-12-12', mood: 2, energy: 2, movement: 'no', habits: ['Reading'],
    headline: 'A low-energy Saturday', trigger: 'A full week caught up with me.', win: 'Kept the day gentle.',
    friction: 'Difficulty concentrating.', learned: 'Recovery days are productive in their own way.', sleep: '8 hours, deep',
    movementNote: 'Slow stretching.', goal: 'Reset before the next week.', priority: 'Rest.', future: 'Honor low-energy days sooner.',
  },
  {
    date: '2026-12-10', mood: 3, energy: 3, movement: 'yes', habits: ['Hydration'],
    headline: 'Steady progress', trigger: 'A focused morning.', win: 'Cleared two important tasks.',
    friction: 'An afternoon meeting ran late.', learned: 'Batching work protects focus.', sleep: '7 hours',
    movementNote: '20-minute walk.', goal: 'Finish one meaningful task daily.', priority: 'Deep work.', future: 'Keep meetings away from mornings.',
  },
  {
    date: '2026-11-28', mood: 4, energy: 4, movement: 'yes', habits: ['Reading', 'Coding'],
    headline: 'A satisfying late-November day', trigger: 'Good weather and a clear plan.', win: 'Completed a personal project milestone.',
    friction: 'Lost track of time.', learned: 'A visible plan reduces mental load.', sleep: '7.5 hours',
    movementNote: 'Long walk in the park.', goal: 'Keep a consistent finishing routine.', priority: 'Momentum.', future: 'Protect weekends for long-form work.',
  },
  {
    date: '2026-10-18', mood: 3, energy: 4, movement: 'yes', habits: ['Coding', 'Hydration'],
    headline: 'Focused despite the pace', trigger: 'A useful conversation.', win: 'Solved a stubborn bug.',
    friction: 'Context switching.', learned: 'Writing down uncertainty makes it manageable.', sleep: '6.5 hours',
    movementNote: 'Evening cycling.', goal: 'Improve technical confidence.', priority: 'Learning.', future: 'Revisit this problem-solving approach.',
  },
  {
    date: '2026-06-14', mood: 5, energy: 4, movement: 'yes', habits: ['Reading', 'Coding', 'Hydration'],
    headline: 'A bright midsummer weekend', trigger: 'Warm weather and free time.', win: 'Finished a major reading goal.',
    friction: 'A little heat fatigue.', learned: 'Preparation makes spontaneous plans easier.', sleep: '8 hours',
    movementNote: 'Hike and swimming.', goal: 'Keep balance between work and leisure.', priority: 'Enjoying the season.', future: 'Plan another outdoors-focused weekend.',
  },
*/

function migratePreviewHabits(entries: Entry[]): Entry[] {
  return entries.map((entry) => {
    if (!Array.isArray(entry.habits)) return entry
    const migrated = entry.habits.flatMap((habit) => {
      if (habit === ('Reading' as Habit)) return ['Learning'] as Habit[]
      if (habit === ('Coding' as Habit)) return ['Learning'] as Habit[]
      if (habit === ('Hydration' as Habit)) return ['Hydration'] as Habit[]
      return habits.includes(habit) ? [habit] : []
    })
    return { ...entry, habits: [...new Set(migrated)] }
  })
}

function readTestEntries(): Entry[] {
  if (typeof window === 'undefined') return testEntries
  const raw = window.localStorage.getItem(TEST_STORAGE_KEY)
  if (!raw) {
    window.localStorage.setItem(TEST_STORAGE_KEY, JSON.stringify(testEntries))
    return testEntries
  }
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? migratePreviewHabits(parsed) : testEntries
  } catch {
    return testEntries
  }
}

function writeTestEntry(entry: Entry) {
  const entries = readTestEntries()
  const next = [entry, ...entries.filter((item) => item.date !== entry.date)]
  window.localStorage.setItem(TEST_STORAGE_KEY, JSON.stringify(next))
}
import { habits, promptKeys, sanitizeEntry, validDate, type Entry, type Habit } from './journal'

function entriesCollection(uid: string) {
  return collection(getFirebaseDb(), 'users', uid, 'entries')
}

function entryDocRef(uid: string, date: string) {
  return doc(getFirebaseDb(), 'users', uid, 'entries', date)
}

function toEntry(id: string, data: DocumentData): Entry | null {
  const date = typeof data.date === 'string' && validDate(data.date) ? data.date : id
  if (!validDate(date)) return null

  const entry: Entry = {
    date,
    _baseUpdatedAt: data.updatedAt,
    timezone: typeof data.timezone === 'string' ? data.timezone : undefined,
    timezoneOffsetMinutes: typeof data.timezoneOffsetMinutes === 'number' ? data.timezoneOffsetMinutes : undefined,
    localDate: typeof data.localDate === 'string' ? data.localDate : undefined,
    mood: typeof data.mood === 'number' ? data.mood : null,
    energy: typeof data.energy === 'number' ? data.energy : null,
    movement: data.movement === 'yes' || data.movement === 'no' ? data.movement : null,
    habits: Array.isArray(data.habits)
      ? data.habits.filter((h): h is Habit => habits.includes(h as Habit))
      : [],
  }

  for (const key of promptKeys) {
    entry[key] = typeof data[key] === 'string' ? data[key] : ''
  }

  return entry
}

/**
 * Fetches a single day's entry (1 Firestore read).
 */
export async function fetchEntry(uid: string, date: string): Promise<Entry | null> {
  if (uid === TEST_USER_UID) {
    return readTestEntries().find((entry) => entry.date === date) ?? null
  }
  if (!validDate(date)) return null
  const snap = await getDoc(entryDocRef(uid, date))
  if (!snap.exists()) return null
  return toEntry(snap.id, snap.data())
}

/**
 * Fetches ALL entries across ALL years matching a given MM-DD (no year cap, no composite index needed).
 * Reads only 1 document per recorded year for that calendar day.
 */
export async function fetchEntriesByMonthDay(uid: string, monthDay: string): Promise<Entry[]> {
  if (uid === TEST_USER_UID) {
    return readTestEntries().filter((entry) => entry.date.slice(5) === monthDay).sort((a, b) => b.date.localeCompare(a.date))
  }
  if (!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(monthDay)) return []
  const q = query(entriesCollection(uid), where('monthDay', '==', monthDay))
  const snap = await getDocs(q)
  const items: Entry[] = []
  snap.forEach((docSnap) => {
    const parsed = toEntry(docSnap.id, docSnap.data())
    if (parsed) items.push(parsed)
  })
  return items.sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * Fetches entries within an inclusive YYYY-MM-DD range (uses single-field index on `date`).
 */
export async function fetchEntriesInRange(
  uid: string,
  startDate: string,
  endDate: string,
): Promise<Entry[]> {
  if (uid === TEST_USER_UID) {
    return readTestEntries().filter((entry) => entry.date >= startDate && entry.date <= endDate).sort((a, b) => b.date.localeCompare(a.date))
  }
  if (!validDate(startDate) || !validDate(endDate)) return []
  const q = query(
    entriesCollection(uid),
    where('date', '>=', startDate),
    where('date', '<=', endDate),
  )
  const snap = await getDocs(q)
  const items: Entry[] = []
  snap.forEach((docSnap) => {
    const parsed = toEntry(docSnap.id, docSnap.data())
    if (parsed) items.push(parsed)
  })
  return items.sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * Fetches every entry belonging to the user (used for one-click JSON backup export).
 */
export async function fetchAllEntries(uid: string): Promise<Entry[]> {
  if (uid === TEST_USER_UID) {
    return readTestEntries().sort((a, b) => b.date.localeCompare(a.date))
  }
  const snap = await getDocs(entriesCollection(uid))
  const items: Entry[] = []
  snap.forEach((docSnap) => {
    const parsed = toEntry(docSnap.id, docSnap.data())
    if (parsed) items.push(parsed)
  })
  return items.sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * Validates and writes/overwrites users/{uid}/entries/{YYYY-MM-DD}.
 */
export async function saveEntryToFirestore(
  uid: string,
  input: Entry,
): Promise<{ entry?: Entry; error?: string }> {
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  if (input.date !== today) {
    return { error: 'Past and future entries are view-only. You can edit today’s entry.' }
  }

  const validated = sanitizeEntry(input)
  if (!validated.entry) return { error: validated.error }

  const entry = validated.entry
  const payload: Record<string, unknown> = {
    date: entry.date,
    monthDay: entry.date.slice(5),
    year: Number(entry.date.slice(0, 4)),
    mood: entry.mood ?? null,
    energy: entry.energy ?? null,
    movement: entry.movement ?? null,
    habits: entry.habits ?? [],
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    timezoneOffsetMinutes: now.getTimezoneOffset() * -1,
    localDate: today,
    updatedAt: serverTimestamp(),
  }

  for (const key of promptKeys) {
    payload[key] = entry[key] ?? ''
  }

  if (uid === TEST_USER_UID) {
    writeTestEntry(entry)
    return { entry }
  }

  const ref = entryDocRef(uid, entry.date)
  try {
    await runTransaction(getFirebaseDb(), async (transaction) => {
      const existing = await transaction.get(ref)
      if (existing.exists()) {
        const currentUpdatedAt = existing.data().updatedAt
        if (!currentUpdatedAt) {
          throw new Error('ENTRY_REVISION_MISSING')
        }
        if (entry._baseUpdatedAt !== undefined) {
          const base = entry._baseUpdatedAt as { isEqual?: (other: unknown) => boolean }
          const matches = typeof base.isEqual === 'function'
            ? base.isEqual(currentUpdatedAt)
            : String(base) === String(currentUpdatedAt)
          if (!matches) {
            throw new Error('ENTRY_REVISION_CONFLICT')
          }
        }
        payload.baseUpdatedAt = currentUpdatedAt
        transaction.set(ref, payload)
      } else {
        transaction.set(ref, payload)
      }
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'ENTRY_REVISION_CONFLICT') {
      return { error: 'This entry changed in another tab or device. Reload it before saving again.' }
    }
    const code = typeof error === 'object' && error && 'code' in error
      ? String((error as { code: unknown }).code)
      : ''
    if (code === 'aborted' || code === 'failed-precondition' || code === 'permission-denied') {
      return { error: 'This entry changed in another tab or device. Reload it before saving again.' }
    }
    throw error
  }
  const saved = await getDoc(ref)
  if (saved.exists()) entry._baseUpdatedAt = saved.data().updatedAt
  return { entry }
}
