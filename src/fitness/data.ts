export { isConfigured, ownerId, supabase } from '../lib/supabase'

export type Exercise = {
  id: string
  name: string
  sets: number
  presetId?: string
  reps?: string
  weight?: string
  targetMuscle?: string
  tips?: string
  mediaUrl?: string
}
export type FitnessPlan = { id: string; name: string; exercises: Exercise[]; created_at: string }
export type TrainingRecord = {
  id: string
  plan_id: string | null
  plan_name: string
  exercises: Exercise[]
  trained_on: string
  created_at: string
}

export function getExerciseMediaUrl(value?: string): string | undefined {
  const url = value?.trim()
  if (!url) return undefined

  try {
    if (url.startsWith('/fitness/')) {
      const path = new URL(url, 'https://fitness.invalid').pathname
      return !url.includes('\\') && path.startsWith('/fitness/') ? url : undefined
    }

    const remoteUrl = new URL(url)
    return remoteUrl.protocol === 'https:' && !remoteUrl.username && !remoteUrl.password ? remoteUrl.href : undefined
  } catch {
    return undefined
  }
}

export function formatExerciseLoad(exercise: Pick<Exercise, 'sets' | 'reps' | 'weight'>): string {
  const base = exercise.reps?.trim() ? `${exercise.sets} 组 × ${exercise.reps.trim()}` : `${exercise.sets} 组`
  return exercise.weight?.trim() ? `${base} · ${exercise.weight.trim()}` : base
}

export function beijingDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}
