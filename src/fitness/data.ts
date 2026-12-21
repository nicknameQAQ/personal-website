export { isConfigured, ownerId, supabase } from '../lib/supabase'

export type Exercise = { id: string; name: string; sets: number }
export type FitnessPlan = { id: string; name: string; exercises: Exercise[]; created_at: string }
export type TrainingRecord = {
  id: string
  plan_id: string | null
  plan_name: string
  exercises: Exercise[]
  trained_on: string
  created_at: string
}

export function beijingDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date)
  const part = (type: string) => parts.find(item => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}
