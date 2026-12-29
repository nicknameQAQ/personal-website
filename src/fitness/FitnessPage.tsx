import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../lib/AuthContext'
import type { Exercise, FitnessPlan, TrainingRecord } from './data'
import { beijingDate, formatExerciseLoad, getExerciseMediaUrl, isConfigured, supabase } from './data'
import { ExerciseDetails, ExerciseDetailsButton } from './ExerciseDetails'
import { ExerciseEditor } from './ExerciseEditor'
import './fitness.css'

type Draft = { id?: string; name: string; exercises: Exercise[] }
type Section = 'plans' | 'train' | 'records'
type RestPreset = 60 | 90 | 120

type SavedProgress = {
  date: string
  planId: string
  checked: string[]
}

const PROGRESS_STORAGE_KEY = 'nq_fitness_progress_v1'
const REST_STORAGE_KEY = 'nq_fitness_rest_sec_v1'
const FOCUS_REFRESH_COOLDOWN_MS = 30_000
const REST_PRESETS: readonly RestPreset[] = [60, 90, 120]

function createExercise(): Exercise {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const id = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return { id, name: '', sets: 3 }
}

const emptyDraft = (): Draft => ({ name: '', exercises: [createExercise()] })
const monthKey = (date: string) => date.slice(0, 7)
const formatDate = (date: string) => `${Number(date.slice(5, 7))} 月 ${Number(date.slice(8, 10))} 日`
const formatClock = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

function readSavedProgress(): { planId: string; checked: Set<string> } {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY)
    if (!raw) return { planId: '', checked: new Set() }
    const parsed = JSON.parse(raw) as Partial<SavedProgress>
    if (parsed.date !== beijingDate() || typeof parsed.planId !== 'string' || !Array.isArray(parsed.checked)) {
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY)
      return { planId: '', checked: new Set() }
    }
    return {
      planId: parsed.planId,
      checked: new Set(parsed.checked.filter((item): item is string => typeof item === 'string')),
    }
  } catch {
    return { planId: '', checked: new Set() }
  }
}

function readRestPreset(): RestPreset {
  try {
    const raw = Number(window.localStorage.getItem(REST_STORAGE_KEY))
    return REST_PRESETS.includes(raw as RestPreset) ? (raw as RestPreset) : 90
  } catch {
    return 90
  }
}

function monthDays(month: string) {
  const [year, number] = month.split('-').map(Number)
  const first = new Date(Date.UTC(year, number - 1, 1))
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate()
  const offset = (first.getUTCDay() + 6) % 7
  return { count, offset }
}

function changeMonth(month: string, amount: number) {
  const [year, number] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number - 1 + amount, 1)).toISOString().slice(0, 7)
}

function Calendar({
  records,
  selectedDate,
  onSelectDate,
}: {
  records: TrainingRecord[]
  selectedDate: string | null
  onSelectDate: (date: string | null) => void
}) {
  const today = beijingDate()
  const currentMonth = monthKey(today)
  const [month, setMonth] = useState(currentMonth)
  const { count, offset } = monthDays(month)
  const trainedCounts = useMemo(() => {
    const map = new Map<string, number>()
    for (const record of records) {
      map.set(record.trained_on, (map.get(record.trained_on) ?? 0) + 1)
    }
    return map
  }, [records])

  return (
    <div className="fitness-calendar">
      <div className="fitness-calendar-top">
        <div><span className="fitness-eyebrow">TRAINING CALENDAR</span><h3>训练日历<span>.</span></h3></div>
        <div className="fitness-month-controls">
          {month !== currentMonth && (
            <button type="button" className="fitness-month-today" onClick={() => setMonth(currentMonth)}>本月</button>
          )}
          <button type="button" onClick={() => setMonth(value => changeMonth(value, -1))} aria-label="上个月">←</button>
          <strong>{month.replace('-', ' / ')}</strong>
          <button type="button" onClick={() => setMonth(value => changeMonth(value, 1))} aria-label="下个月">→</button>
        </div>
      </div>
      <div className="fitness-calendar-grid" aria-label={`${month} 训练日历`}>
        {['一', '二', '三', '四', '五', '六', '日'].map(day => <div className="fitness-weekday" key={day}>{day}</div>)}
        {Array.from({ length: offset }, (_, index) => <div aria-hidden="true" key={`blank-${index}`} />)}
        {Array.from({ length: count }, (_, index) => {
          const date = `${month}-${String(index + 1).padStart(2, '0')}`
          const hits = trainedCounts.get(date) ?? 0
          const state = date > today ? 'future' : hits > 0 ? 'done' : 'missed'
          const isSelected = selectedDate === date
          if (state === 'done') {
            return (
              <button
                type="button"
                key={date}
                className={`fitness-day fitness-day-done${date === today ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                aria-pressed={isSelected}
                aria-label={`${date}，已训练 ${hits} 次，点击${isSelected ? '取消' : ''}筛选当日记录`}
                onClick={() => onSelectDate(isSelected ? null : date)}
              >
                {index + 1}
              </button>
            )
          }
          return (
            <div
              key={date}
              className={`fitness-day fitness-day-${state}${date === today ? ' is-today' : ''}`}
              aria-label={`${date}，${state === 'future' ? '未来日期' : '未训练'}`}
            >
              {index + 1}
            </div>
          )
        })}
      </div>
      <div className="fitness-legend">
        <span><i className="done" />已训练（可点击筛选）</span>
        <span><i className="missed" />截至今日未训练</span>
        <span><i className="future" />未来日期</span>
      </div>
    </div>
  )
}

function FitnessPage() {
  const { isOwner } = useAuth()
  const initialProgress = useMemo(readSavedProgress, [])
  const [section, setSection] = useState<Section>('plans')
  const [plans, setPlans] = useState<FitnessPlan[]>([])
  const [records, setRecords] = useState<TrainingRecord[]>([])
  const [loading, setLoading] = useState(isConfigured)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [selectedPlanId, setSelectedPlanId] = useState(initialProgress.planId)
  const [checked, setChecked] = useState<Set<string>>(initialProgress.checked)
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const [restPreset, setRestPreset] = useState<RestPreset>(readRestPreset)
  const [restRemaining, setRestRemaining] = useState<number | null>(null)
  const [restRunning, setRestRunning] = useState(false)
  const restEndAtRef = useRef<number | null>(null)
  const lastRefreshRef = useRef(0)
  const editorRef = useRef<HTMLFormElement>(null)

  const canEdit = isOwner
  const selectedPlan = plans.find(plan => plan.id === selectedPlanId)
  const totalSets = selectedPlan?.exercises.reduce((sum, exercise) => sum + exercise.sets, 0) ?? 0
  const allDone = totalSets > 0 && selectedPlan!.exercises.every(exercise =>
    Array.from({ length: exercise.sets }, (_, index) => checked.has(`${exercise.id}:${index}`)).every(Boolean))

  const refresh = useCallback(async () => {
    if (!supabase) return
    lastRefreshRef.current = Date.now()
    const [planResult, recordResult] = await Promise.all([
      supabase.from('fitness_plans').select('*').order('created_at', { ascending: true }),
      supabase.from('fitness_records').select('*').order('created_at', { ascending: false }),
    ])
    if (planResult.error || recordResult.error) {
      setNotice(`读取数据失败：${planResult.error?.message ?? recordResult.error?.message}`)
    } else {
      setPlans(planResult.data as FitnessPlan[])
      setRecords(recordResult.data as TrainingRecord[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!supabase) return
    void refresh()
    const onFocus = () => {
      if (Date.now() - lastRefreshRef.current >= FOCUS_REFRESH_COOLDOWN_MS) {
        void refresh()
      }
    }
    window.addEventListener('focus', onFocus)
    return () => { window.removeEventListener('focus', onFocus) }
  }, [refresh])

  useEffect(() => {
    if (!isOwner) setDraft(null)
  }, [isOwner])

  useEffect(() => {
    if (!loading && selectedPlanId && !plans.some(plan => plan.id === selectedPlanId)) {
      setSelectedPlanId('')
      setChecked(new Set())
    }
  }, [loading, plans, selectedPlanId])

  useEffect(() => {
    try {
      if (!selectedPlanId && checked.size === 0) {
        window.localStorage.removeItem(PROGRESS_STORAGE_KEY)
        return
      }
      const payload: SavedProgress = {
        date: beijingDate(),
        planId: selectedPlanId,
        checked: Array.from(checked),
      }
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // ignore storage quota errors
    }
  }, [selectedPlanId, checked])

  useEffect(() => {
    try {
      window.localStorage.setItem(REST_STORAGE_KEY, String(restPreset))
    } catch {
      // ignore storage quota errors
    }
  }, [restPreset])

  useEffect(() => {
    if (!restRunning || restEndAtRef.current === null) return
    const tick = () => {
      const endAt = restEndAtRef.current
      if (endAt === null) return
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
      setRestRemaining(left)
      if (left === 0) {
        setRestRunning(false)
        restEndAtRef.current = null
        try { navigator.vibrate?.(200) } catch { /* ignore */ }
      }
    }
    tick()
    const timer = window.setInterval(tick, 250)
    return () => window.clearInterval(timer)
  }, [restRunning])

  useEffect(() => {
    if (!notice || /失败|请/.test(notice)) return
    const timer = window.setTimeout(() => setNotice(''), 4000)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    if (selectedDate && !records.some(record => record.trained_on === selectedDate)) {
      setSelectedDate(null)
    }
  }, [records, selectedDate])

  function startRestTimer(seconds = restPreset) {
    restEndAtRef.current = Date.now() + seconds * 1000
    setRestRemaining(seconds)
    setRestRunning(true)
  }

  function toggleRestPause() {
    if (restRemaining === null || restRemaining === 0) return
    if (restRunning) {
      restEndAtRef.current = null
      setRestRunning(false)
    } else {
      restEndAtRef.current = Date.now() + restRemaining * 1000
      setRestRunning(true)
    }
  }

  function extendRest(delta: number) {
    const next = Math.max(5, (restRemaining ?? 0) + delta)
    restEndAtRef.current = Date.now() + next * 1000
    setRestRemaining(next)
    setRestRunning(true)
  }

  function closeRestTimer() {
    restEndAtRef.current = null
    setRestRunning(false)
    setRestRemaining(null)
  }

  function openEditor(plan?: FitnessPlan) {
    setDraft(plan ? { id: plan.id, name: plan.name, exercises: plan.exercises.map(exercise => ({ ...exercise })) } : emptyDraft())
    setNotice('')
    setSection('plans')
    requestAnimationFrame(() => {
      editorRef.current?.focus({ preventScroll: true })
      editorRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    })
  }

  function addExercise() {
    const exercise = createExercise()
    setDraft(current => current && ({ ...current, exercises: [...current.exercises, exercise] }))
  }

  function updateExercise(index: number, patch: Partial<Exercise>) {
    setDraft(current => current && ({ ...current, exercises: current.exercises.map((exercise, item) => item === index ? { ...exercise, ...patch } : exercise) }))
  }

  function removeExercise(index: number) {
    setDraft(current => current && ({ ...current, exercises: current.exercises.filter((_, item) => item !== index) }))
  }

  function moveExercise(index: number, offset: number) {
    setDraft(current => {
      if (!current) return null
      const next = [...current.exercises]
      const target = index + offset
      if (target < 0 || target >= next.length) return current
      ;[next[index], next[target]] = [next[target], next[index]]
      return { ...current, exercises: next }
    })
  }

  async function savePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !draft || !canEdit) return
    const name = draft.name.trim()
    const exercises = draft.exercises.map(exercise => ({
      ...exercise,
      name: exercise.name.trim(),
      reps: exercise.reps?.trim() || undefined,
      weight: exercise.weight?.trim() || undefined,
      targetMuscle: exercise.targetMuscle?.trim() || undefined,
      tips: exercise.tips?.trim() || undefined,
      mediaUrl: exercise.mediaUrl?.trim() || undefined,
    }))
    if (!name || !exercises.length || exercises.some(exercise => !exercise.name || !Number.isInteger(exercise.sets) || exercise.sets < 1 || exercise.sets > 30)) {
      setNotice('请填写计划名和动作名，每个动作设置 1–30 组。')
      return
    }
    const invalidMedia = exercises.find(exercise => exercise.mediaUrl && !getExerciseMediaUrl(exercise.mediaUrl))
    if (invalidMedia) {
      setNotice(`“${invalidMedia.name}”的演示素材地址请使用 HTTPS 链接或以 /fitness/ 开头的站内路径。`)
      return
    }
    setBusy(true)
    const result = draft.id
      ? await supabase.from('fitness_plans').update({ name, exercises }).eq('id', draft.id)
      : await supabase.from('fitness_plans').insert({ name, exercises })
    if (result.error) setNotice(`保存失败：${result.error.message}`)
    else { setNotice('计划已保存。'); setDraft(null); await refresh() }
    setBusy(false)
  }

  async function deletePlan(plan: FitnessPlan) {
    if (!supabase || !canEdit || !window.confirm(`删除“${plan.name}”？已保存的历史打卡仍会保留。`)) return
    setBusy(true)
    const { error } = await supabase.from('fitness_plans').delete().eq('id', plan.id)
    if (error) setNotice(`删除失败：${error.message}`)
    else { setNotice('计划已删除。'); if (draft?.id === plan.id) setDraft(null); await refresh() }
    setBusy(false)
  }

  function selectPlan(id: string): boolean {
    if (id === selectedPlanId) return true
    if (checked.size && !window.confirm('切换计划会清空当前未提交的勾选，确定切换吗？')) return false
    setSelectedPlanId(id)
    setChecked(new Set())
    closeRestTimer()
    return true
  }

  function startPlanTraining(planId: string) {
    if (selectPlan(planId)) {
      setSection('train')
    }
  }

  function toggleSet(key: string) {
    const wasChecked = checked.has(key)
    const nextCount = wasChecked ? Math.max(0, checked.size - 1) : checked.size + 1
    setChecked(current => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
    if (!wasChecked && nextCount < totalSets) {
      startRestTimer(restPreset)
    } else if (nextCount >= totalSets) {
      closeRestTimer()
    }
  }

  function clearChecked() {
    if (!checked.size || !window.confirm('清空当前已勾选的训练进度吗？')) return
    setChecked(new Set())
    closeRestTimer()
  }

  async function finishTraining() {
    if (!supabase || !canEdit || !selectedPlan || !allDone) return
    setBusy(true)
    const { error } = await supabase.from('fitness_records').insert({
      plan_id: selectedPlan.id,
      plan_name: selectedPlan.name,
      exercises: selectedPlan.exercises.map(exercise => ({ ...exercise })),
      trained_on: beijingDate(),
    })
    if (error) setNotice(`提交失败：${error.message}`)
    else {
      setChecked(new Set())
      closeRestTimer()
      setSelectedDate(null)
      setNotice('训练已完成，打卡记录已保存。')
      await refresh()
      setSection('records')
    }
    setBusy(false)
  }

  async function deleteRecord(record: TrainingRecord) {
    if (!supabase || !canEdit || !window.confirm(`删除 ${formatDate(record.trained_on)} 的“${record.plan_name}”打卡？`)) return
    setBusy(true)
    const { error } = await supabase.from('fitness_records').delete().eq('id', record.id)
    if (error) setNotice(`删除失败：${error.message}`)
    else { setNotice('打卡记录已删除。'); await refresh() }
    setBusy(false)
  }

  const recordCount = records.length
  const trainedDays = useMemo(() => new Set(records.map(record => record.trained_on)).size, [records])
  const thisMonthDays = useMemo(() => {
    const currentMonth = monthKey(beijingDate())
    return new Set(records.filter(record => record.trained_on.startsWith(currentMonth)).map(record => record.trained_on)).size
  }, [records])

  const displayedRecords = useMemo(
    () => (selectedDate ? records.filter(record => record.trained_on === selectedDate) : records),
    [records, selectedDate],
  )

  return (
    <section className="fitness-page" aria-labelledby="fitness-title">
      <div className="shell fitness-shell">
        <div className="fitness-meta"><span>PERSONAL JOURNAL / DAILY MOVE</span><span>VOL. 001 / 2026</span></div>
        <header className="fitness-hero">
          <div><span className="section-label"><span className="label-square" /> DAILY MOVE / 001</span><h1 id="fitness-title">健身计划<br /><em>与打卡。</em></h1></div>
          <div className="fitness-hero-aside"><strong>MOVE<br />TODAY<span>.</span></strong><span>SHOW UP. DO THE WORK.</span></div>
        </header>

        {!isConfigured && <div className="fitness-alert" role="status">健身数据服务尚未配置。请按 README 配置 Supabase 后查看和编辑计划。</div>}
        {notice && <div className="fitness-alert" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="关闭提示">×</button></div>}

        <nav className="fitness-section-nav" aria-label="健身板块">
          {([['plans', '01', '训练计划'], ['train', '02', '开始训练'], ['records', '03', '打卡记录']] as const).map(([key, number, label]) => <button type="button" key={key} className={section === key ? 'active' : ''} onClick={() => setSection(key)}><span>{number}</span>{label}</button>)}
        </nav>

        {section === 'plans' && <div className="fitness-panel">
          <div className="fitness-panel-heading"><div><span className="fitness-eyebrow">01 / YOUR ROUTINE</span><h2>训练计划<span>.</span></h2></div>{canEdit && <button className="fitness-primary" type="button" onClick={() => openEditor()}>＋ 新建计划</button>}</div>
          {draft && canEdit && <form ref={editorRef} className="fitness-editor" onSubmit={savePlan} tabIndex={-1} aria-labelledby="fitness-editor-title">
            <div className="fitness-editor-header"><div><span className="fitness-eyebrow">PLAN EDITOR</span><h3 id="fitness-editor-title">{draft.id ? '编辑计划' : '新建计划'}</h3></div><button type="button" onClick={() => setDraft(null)} aria-label="关闭编辑器">×</button></div>
            <label className="fitness-field">计划名称<input value={draft.name} maxLength={80} onChange={event => setDraft(current => current && ({ ...current, name: event.target.value }))} placeholder="例如：上肢训练" required /></label>
            <div className="fitness-editor-list">
              <span className="fitness-eyebrow">EXERCISES / 动作列表</span>
              {draft.exercises.map((exercise, index) => (
                <ExerciseEditor key={exercise.id} exercise={exercise} index={index} count={draft.exercises.length}
                  onChange={patch => updateExercise(index, patch)} onMove={offset => moveExercise(index, offset)}
                  onRemove={() => removeExercise(index)} onPreview={setActiveExercise} />
              ))}
            </div>
            <div className="fitness-editor-footer"><button type="button" className="fitness-outline" onClick={addExercise}>＋ 添加动作</button><button type="submit" className="fitness-primary" disabled={busy}>保存计划 →</button></div>
          </form>}
          {loading ? <p className="fitness-empty">正在加载计划…</p> : plans.length === 0 ? <p className="fitness-empty">还没有训练计划。{canEdit ? '点击“新建计划”开始。' : '站长添加后会显示在这里。'}</p> : <div className="fitness-plan-grid">{plans.map((plan, index) => <article className="fitness-plan-card" key={plan.id}>
            <div className="fitness-plan-top"><span>ROUTINE / {String(index + 1).padStart(2, '0')}</span><strong>{String(plan.exercises.reduce((sum, item) => sum + item.sets, 0)).padStart(2, '0')} SETS</strong></div>
            <h3>{plan.name}</h3>
            <div className="fitness-plan-exercises">{plan.exercises.map((exercise, item) => (
              <div key={exercise.id}>
                <span>{String(item + 1).padStart(2, '0')}</span>
                <strong>{exercise.name}</strong>
                <small>{formatExerciseLoad(exercise)}</small>
                <ExerciseDetailsButton exercise={exercise} onOpen={setActiveExercise} />
              </div>
            ))}</div>
            {canEdit && <div className="fitness-card-actions">
              <button type="button" className="fitness-start-action" onClick={() => startPlanTraining(plan.id)}>开始训练 →</button>
              <button type="button" onClick={() => openEditor(plan)}>编辑计划 ↗</button>
              <button type="button" onClick={() => void deletePlan(plan)} disabled={busy}>删除</button>
            </div>}
          </article>)}</div>}
        </div>}

        {section === 'train' && <div className="fitness-panel">
          <div className="fitness-panel-heading"><div><span className="fitness-eyebrow">02 / CHECK IN</span><h2>开始训练<span>.</span></h2></div></div>
          {!canEdit ? <p className="fitness-empty">请先在页面右上角登录站长账号后开始打卡。</p> : plans.length === 0 ? <p className="fitness-empty">先创建一份训练计划，再开始打卡。</p> : <div className="fitness-training">
            <div className="fitness-training-top">
              <label className="fitness-field">选择训练计划<select value={selectedPlanId} onChange={event => selectPlan(event.target.value)}><option value="">请选择计划</option>{plans.map(plan => <option key={plan.id} value={plan.id}>{plan.name}</option>)}</select></label>
              <div className="fitness-rest-presets" role="group" aria-label="默认组间休息时长">
                <span className="fitness-eyebrow">REST / 组间休息</span>
                <div>
                  {REST_PRESETS.map(sec => (
                    <button key={sec} type="button" className={restPreset === sec ? 'is-active' : ''}
                      onClick={() => { setRestPreset(sec); if (restRemaining !== null) startRestTimer(sec) }}>
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {selectedPlan && <>
              {restRemaining !== null && (
                <div className={`fitness-rest-bar${restRemaining === 0 ? ' is-done' : ''}`} role="status" aria-live="polite">
                  <div className="fitness-rest-clock">
                    <span>{restRemaining === 0 ? 'REST COMPLETE' : 'REST TIMER'}</span>
                    <strong>{restRemaining === 0 ? '休息结束 · 下一组！' : formatClock(restRemaining)}</strong>
                  </div>
                  <div className="fitness-rest-actions">
                    {restRemaining > 0 && (
                      <button type="button" onClick={toggleRestPause}>{restRunning ? '暂停' : '继续'}</button>
                    )}
                    <button type="button" onClick={() => extendRest(15)}>+15s</button>
                    <button type="button" onClick={() => startRestTimer(restPreset)}>重置</button>
                    <button type="button" onClick={closeRestTimer} aria-label="关闭休息倒计时">×</button>
                  </div>
                </div>
              )}

              <div className="fitness-training-head"><div><span>TRAINING IN PROGRESS</span><h3>{selectedPlan.name}</h3></div><strong>{checked.size}<small> / {totalSets} 组</small></strong></div>
              <div className="fitness-check-list">{selectedPlan.exercises.map((exercise, index) => (
                <div className="fitness-check-exercise" key={exercise.id}>
                  <div className="fitness-check-exercise-head">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    <h4>{exercise.name}</h4>
                    <small>{formatExerciseLoad(exercise)}</small>
                    <ExerciseDetailsButton exercise={exercise} onOpen={setActiveExercise} />
                  </div>
                  <div className="fitness-set-list">{Array.from({ length: exercise.sets }, (_, setIndex) => {
                    const key = `${exercise.id}:${setIndex}`
                    return <label className={`fitness-set${checked.has(key) ? ' checked' : ''}`} key={key}>
                      <span>第 {setIndex + 1} 组</span>
                      <input type="checkbox" checked={checked.has(key)} onChange={() => toggleSet(key)} />
                      <span className="fitness-checkmark" aria-hidden="true">✓</span>
                    </label>
                  })}</div>
                </div>
              ))}</div>
              <div className="fitness-training-footer">
                <span>今日勾选进度已自动暂存在本机，提交后保存云端记录。</span>
                <div className="fitness-training-footer-actions">
                  {checked.size > 0 && <button type="button" className="fitness-outline" onClick={clearChecked}>清空勾选</button>}
                  <button type="button" className="fitness-primary" disabled={!allDone || busy} onClick={() => void finishTraining()}>完成训练并打卡 →</button>
                </div>
              </div>
            </>}
          </div>}
        </div>}

        {section === 'records' && <div className="fitness-panel fitness-records-panel">
          <div className="fitness-panel-heading">
            <div><span className="fitness-eyebrow">03 / THE RECORD</span><h2>打卡记录<span>.</span></h2></div>
            <div className="fitness-record-stats">
              <div><strong>{thisMonthDays}</strong><span>本月天数</span></div>
              <div><strong>{trainedDays}</strong><span>累计天数</span></div>
              <div><strong>{recordCount}</strong><span>累计次数</span></div>
            </div>
          </div>
          <Calendar records={records} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
          <div className="fitness-history">
            <div className="fitness-history-title">
              <div>
                <span className="fitness-eyebrow">TRAINING LOG</span>
                <h3>{selectedDate ? `${formatDate(selectedDate)} 训练日志` : '训练日志'}</h3>
              </div>
              {selectedDate && (
                <button type="button" className="fitness-outline fitness-filter-clear" onClick={() => setSelectedDate(null)}>
                  查看全部 ({records.length})
                </button>
              )}
            </div>
            {loading ? <p className="fitness-empty">正在加载记录…</p> : displayedRecords.length === 0 ? <p className="fitness-empty">还没有打卡记录。完成一次训练后会显示在这里。</p> : displayedRecords.map(record => {
              const logNo = records.length - records.indexOf(record)
              return (
                <article className="fitness-record" key={record.id}>
                  <div className="fitness-record-date"><strong>{formatDate(record.trained_on)}</strong><span>{record.trained_on.slice(0, 4)} / LOG {String(logNo).padStart(3, '0')}</span></div>
                  <div className="fitness-record-body">
                    <h4>{record.plan_name}</h4>
                    <div>{record.exercises.map((exercise, item) => <span key={exercise.id ?? item}>{exercise.name} · {formatExerciseLoad(exercise)}</span>)}</div>
                  </div>
                  {canEdit && <button className="fitness-record-delete" type="button" disabled={busy} onClick={() => void deleteRecord(record)}>删除记录</button>}
                </article>
              )
            })}
          </div>
        </div>}
        <div className="fitness-bottom"><span>KEEP MOVING / ONE SET AT A TIME</span><a href="#/">返回首页 ↑</a></div>
      </div>
      <ExerciseDetails exercise={activeExercise} onClose={() => setActiveExercise(null)} />
    </section>
  )
}

export default FitnessPage
