export const prompts = {
  headline: ['One-line headline', 'If today had a title…'],
  trigger: ['Emotional trigger', 'What shaped the way you felt?'],
  win: ['Today’s win', 'What useful thing did you get done?'],
  friction: ['Biggest friction', 'What slowed you down or distracted you?'],
  learned: ['Learned / discovered', 'A new skill, insight, or idea…'],
  sleep: ['Sleep quality', 'e.g. 7 hours, well rested'],
  movementNote: ['Movement note', 'A walk, a workout, or a rest day…'],
  goal: ['Goal progress', 'One small step toward a bigger goal…'],
  priority: ['Current priority', 'What matters most right now?'],
  future: ['Note to future me', 'What would you ask yourself a year from now?'],
} as const

export type Prompt = keyof typeof prompts
export const promptKeys = Object.keys(prompts) as Prompt[]
export const habits = ['Hydration', 'Food', 'Sweating Out', 'Learning'] as const
export type Habit = (typeof habits)[number]

export type Entry = Partial<Record<Prompt, string>> & {
  date: string
  _baseUpdatedAt?: unknown
  timezone?: string
  timezoneOffsetMinutes?: number
  localDate?: string
  mood?: number | null
  energy?: number | null
  movement?: 'yes' | 'no' | null
  habits?: Habit[] | null
}

export type StoredEntry = Entry & {
  monthDay: string
  year: number
}

export function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) {
    return false
  }
  const date = new Date(`${value}T12:00:00Z`)
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

export function hasReflection(entry: Entry): boolean {
  return Boolean(
    entry.mood ||
      entry.energy ||
      entry.movement ||
      entry.habits?.length ||
      promptKeys.some((key) => entry[key]?.trim()),
  )
}

export function sanitizeEntry(input: Entry): { entry?: Entry; error?: string } {
  if (!validDate(input.date)) return { error: 'Choose a valid date.' }

  const data: Entry = {
    date: input.date,
    _baseUpdatedAt: input._baseUpdatedAt,
    timezone: input.timezone,
    timezoneOffsetMinutes: input.timezoneOffsetMinutes,
    localDate: input.localDate,
  }

  for (const key of promptKeys) {
    const raw = input[key] ?? ''
    if (typeof raw !== 'string') return { error: 'One of your reflections is invalid.' }
    const maxLen = key === 'headline' ? 140 : 2000
    if (raw.length > maxLen) return { error: 'One of your reflections is too long.' }
    data[key] = raw.trim()
  }

  for (const key of ['mood', 'energy'] as const) {
    const rating = input[key] ?? null
    if (
      rating !== null &&
      (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5)
    ) {
      return { error: 'Choose a rating from 1 to 5.' }
    }
    data[key] = rating
  }

  const movement = input.movement ?? null
  if (movement !== null && movement !== 'yes' && movement !== 'no') {
    return { error: 'Choose yes or no for movement.' }
  }
  data.movement = movement

  const checked = input.habits ?? []
  if (
    !Array.isArray(checked) ||
    checked.length > habits.length ||
    checked.some((h) => !habits.includes(h))
  ) {
    return { error: 'Invalid habit selection.' }
  }
  data.habits = [...new Set(checked)]

  if (!hasReflection(data)) {
    return { error: 'Add a reflection or check-in before saving.' }
  }

  return { entry: data }
}
