import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Exercise, FitnessPlan, TrainingRecord } from './data'
import { beijingDate, isConfigured, ownerId, supabase } from './data'
import './fitness.css'

type Draft = { id?: string; name: string; exercises: Exercise[] }
type Section = 'plans' | 'train' | 'records'

const emptyDraft = (): Draft => ({ name: '', exercises: [{ id: crypto.randomUUID(), name: '', sets: 3 }] })
const monthKey = (date: string) => date.slice(0, 7)
const formatDate = (date: string) => `${Number(date.slice(5, 7))} 月 ${Number(date.slice(8, 10))} 日`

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

function Calendar({ records }: { records: TrainingRecord[] }) {
  const today = beijingDate()
  const [month, setMonth] = useState(monthKey(today))
  const { count, offset } = monthDays(month)
  const trained = new Set(records.map(record => record.trained_on))
  return (
    <div className="fitness-calendar">
      <div className="fitness-calendar-top">
        <div><span className="fitness-eyebrow">TRAINING CALENDAR</span><h3>训练日历<span>.</span></h3></div>
        <div className="fitness-month-controls">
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
          const state = date > today ? 'future' : trained.has(date) ? 'done' : 'missed'
          return <div key={date} className={`fitness-day fitness-day-${state}${date === today ? ' is-today' : ''}`} aria-label={`${date}，${state === 'done' ? '已训练' : state === 'future' ? '未来日期' : '未训练'}`}>{index + 1}</div>
        })}
      </div>
      <div className="fitness-legend"><span><i className="done" />已训练</span><span><i className="missed" />截至今日未训练</span><span><i className="future" />未来日期</span></div>
    </div>
  )
}

function FitnessPage() {
  const [section, setSection] = useState<Section>('plans')
  const [plans, setPlans] = useState<FitnessPlan[]>([])
  const [records, setRecords] = useState<TrainingRecord[]>([])
  const [loading, setLoading] = useState(isConfigured)
  const [notice, setNotice] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authOpen, setAuthOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [selectedPlanId, setSelectedPlanId] = useState('')
  const [checked, setChecked] = useState<Set<string>>(new Set())

  const isOwner = userId === ownerId
  const canEdit = isOwner
  const selectedPlan = plans.find(plan => plan.id === selectedPlanId)
  const totalSets = selectedPlan?.exercises.reduce((sum, exercise) => sum + exercise.sets, 0) ?? 0
  const allDone = totalSets > 0 && selectedPlan!.exercises.every(exercise =>
    Array.from({ length: exercise.sets }, (_, index) => checked.has(`${exercise.id}:${index}`)).every(Boolean))

  const refresh = useCallback(async () => {
    if (!supabase) return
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

  const syncAuth = useCallback(async () => {
    if (!supabase) return
    const { data: userData } = await supabase.auth.getUser()
    const id = userData.user?.id ?? null
    setUserId(id)
  }, [])

  useEffect(() => {
    if (!supabase) return
    void refresh()
    void syncAuth()
    const { data: listener } = supabase.auth.onAuthStateChange(() => { setTimeout(() => { void syncAuth() }, 0) })
    const onFocus = () => { void refresh(); void syncAuth() }
    window.addEventListener('focus', onFocus)
    return () => { listener.subscription.unsubscribe(); window.removeEventListener('focus', onFocus) }
  }, [refresh, syncAuth])

  useEffect(() => {
    if (selectedPlanId && !plans.some(plan => plan.id === selectedPlanId)) {
      setSelectedPlanId('')
      setChecked(new Set())
    }
  }, [plans, selectedPlanId])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setNotice('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) setNotice(`登录失败：${error.message}`)
    else { setPassword(''); setAuthOpen(false); await syncAuth() }
    setBusy(false)
  }

  async function signOut() {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) setNotice(error.message)
    else { setUserId(null); setDraft(null) }
  }

  function openEditor(plan?: FitnessPlan) {
    setDraft(plan ? { id: plan.id, name: plan.name, exercises: plan.exercises.map(exercise => ({ ...exercise })) } : emptyDraft())
    setNotice('')
    setSection('plans')
  }

  function updateExercise(index: number, patch: Partial<Exercise>) {
    setDraft(current => current && ({ ...current, exercises: current.exercises.map((exercise, item) => item === index ? { ...exercise, ...patch } : exercise) }))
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
    const exercises = draft.exercises.map(exercise => ({ ...exercise, name: exercise.name.trim() }))
    if (!name || !exercises.length || exercises.some(exercise => !exercise.name || !Number.isInteger(exercise.sets) || exercise.sets < 1 || exercise.sets > 30)) {
      setNotice('请填写计划名和动作名，每个动作设置 1–30 组。')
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

  function selectPlan(id: string) {
    if (id === selectedPlanId) return
    if (checked.size && !window.confirm('切换计划会清空当前未提交的勾选，确定切换吗？')) return
    setSelectedPlanId(id)
    setChecked(new Set())
  }

  function toggleSet(key: string) {
    setChecked(current => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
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
    else { setChecked(new Set()); setNotice('训练已完成，打卡记录已保存。'); await refresh(); setSection('records') }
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

  return (
    <section className="fitness-page" aria-labelledby="fitness-title">
      <div className="shell fitness-shell">
        <div className="fitness-meta"><span>PERSONAL JOURNAL / DAILY MOVE</span><span>VOL. 001 / 2026</span></div>
        <header className="fitness-hero">
          <div><span className="section-label"><span className="label-square" /> DAILY MOVE / 001</span><h1 id="fitness-title">健身计划<br /><em>与打卡。</em></h1><p>把每一次训练写进日常。从一组动作开始，留下持续向前的痕迹。</p></div>
          <div className="fitness-hero-aside"><strong>MOVE<br />TODAY<span>.</span></strong><span>SHOW UP. DO THE WORK.</span></div>
        </header>

        {!isConfigured && <div className="fitness-alert" role="status">健身数据服务尚未配置。请按 README 配置 Supabase 后查看和编辑计划。</div>}
        {notice && <div className="fitness-alert" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="关闭提示">×</button></div>}
        {isConfigured && <div className="fitness-account">
          <span>{canEdit ? '站长已登录 · 可编辑计划与打卡' : userId ? '当前账户没有编辑权限' : '访客模式 · 内容公开可读'}</span>
          {userId ? <button type="button" onClick={() => void signOut()}>退出登录 ↗</button> : <button type="button" onClick={() => setAuthOpen(value => !value)}>{authOpen ? '收起登录' : '站长登录 ↗'}</button>}
        </div>}
        {authOpen && !userId && <form className="fitness-login" onSubmit={signIn}>
          <label>邮箱<input type="email" value={email} onChange={event => setEmail(event.target.value)} required autoComplete="username" /></label>
          <label>密码<input type="password" value={password} onChange={event => setPassword(event.target.value)} required autoComplete="current-password" /></label>
          <button className="fitness-primary" type="submit" disabled={busy}>登录</button>
        </form>}

        <nav className="fitness-section-nav" aria-label="健身板块">
          {([['plans', '01', '训练计划'], ['train', '02', '开始训练'], ['records', '03', '打卡记录']] as const).map(([key, number, label]) => <button type="button" key={key} className={section === key ? 'active' : ''} onClick={() => setSection(key)}><span>{number}</span>{label}</button>)}
        </nav>

        {section === 'plans' && <div className="fitness-panel">
          <div className="fitness-panel-heading"><div><span className="fitness-eyebrow">01 / YOUR ROUTINE</span><h2>训练计划<span>.</span></h2><p>多份独立计划，按当天想练的内容选择。</p></div>{canEdit && <button className="fitness-primary" type="button" onClick={() => openEditor()}>＋ 新建计划</button>}</div>
          {loading ? <p className="fitness-empty">正在加载计划…</p> : plans.length === 0 ? <p className="fitness-empty">还没有训练计划。{canEdit ? '点击“新建计划”开始。' : '站长添加后会显示在这里。'}</p> : <div className="fitness-plan-grid">{plans.map((plan, index) => <article className="fitness-plan-card" key={plan.id}>
            <div className="fitness-plan-top"><span>ROUTINE / {String(index + 1).padStart(2, '0')}</span><strong>{String(plan.exercises.reduce((sum, item) => sum + item.sets, 0)).padStart(2, '0')} SETS</strong></div>
            <h3>{plan.name}</h3><div className="fitness-plan-exercises">{plan.exercises.map((exercise, item) => <div key={exercise.id}><span>{String(item + 1).padStart(2, '0')}</span><strong>{exercise.name}</strong><small>{exercise.sets} 组</small></div>)}</div>
            {canEdit && <div className="fitness-card-actions"><button type="button" onClick={() => openEditor(plan)}>编辑计划 ↗</button><button type="button" onClick={() => void deletePlan(plan)} disabled={busy}>删除</button></div>}
          </article>)}</div>}
          {draft && canEdit && <form className="fitness-editor" onSubmit={savePlan}>
            <div className="fitness-editor-header"><div><span className="fitness-eyebrow">PLAN EDITOR</span><h3>{draft.id ? '编辑计划' : '新建计划'}</h3></div><button type="button" onClick={() => setDraft(null)} aria-label="关闭编辑器">×</button></div>
            <label className="fitness-field">计划名称<input value={draft.name} maxLength={80} onChange={event => setDraft(current => current && ({ ...current, name: event.target.value }))} placeholder="例如：上肢训练" required /></label>
            <div className="fitness-editor-list"><span className="fitness-eyebrow">EXERCISES / 动作列表</span>{draft.exercises.map((exercise, index) => <div className="fitness-editor-row" key={exercise.id}>
              <span className="fitness-editor-index">{String(index + 1).padStart(2, '0')}</span>
              <label>动作名称<input value={exercise.name} maxLength={80} onChange={event => updateExercise(index, { name: event.target.value })} placeholder="例如：俯卧撑" required /></label>
              <label>组数<input type="number" min={1} max={30} value={exercise.sets} onChange={event => updateExercise(index, { sets: Number(event.target.value) })} required /></label>
              <div className="fitness-row-actions"><button type="button" onClick={() => moveExercise(index, -1)} disabled={index === 0} aria-label={`上移 ${exercise.name || '动作'}`}>↑</button><button type="button" onClick={() => moveExercise(index, 1)} disabled={index === draft.exercises.length - 1} aria-label={`下移 ${exercise.name || '动作'}`}>↓</button><button type="button" onClick={() => setDraft(current => current && ({ ...current, exercises: current.exercises.filter((_, item) => item !== index) }))} disabled={draft.exercises.length === 1} aria-label={`删除 ${exercise.name || '动作'}`}>×</button></div>
            </div>)}</div>
            <div className="fitness-editor-footer"><button type="button" className="fitness-outline" onClick={() => setDraft(current => current && ({ ...current, exercises: [...current.exercises, { id: crypto.randomUUID(), name: '', sets: 3 }] }))}>＋ 添加动作</button><button type="submit" className="fitness-primary" disabled={busy}>保存计划 →</button></div>
          </form>}
        </div>}

        {section === 'train' && <div className="fitness-panel">
          <div className="fitness-panel-heading"><div><span className="fitness-eyebrow">02 / CHECK IN</span><h2>开始训练<span>.</span></h2><p>选一份计划，逐组完成。全部勾选后才能提交打卡。</p></div></div>
          {!canEdit ? <p className="fitness-empty">训练打卡仅站长登录后可用。</p> : plans.length === 0 ? <p className="fitness-empty">先创建一份训练计划，再开始打卡。</p> : <div className="fitness-training">
            <label className="fitness-field">选择训练计划<select value={selectedPlanId} onChange={event => selectPlan(event.target.value)}><option value="">请选择计划</option>{plans.map(plan => <option key={plan.id} value={plan.id}>{plan.name}</option>)}</select></label>
            {selectedPlan && <><div className="fitness-training-head"><div><span>TRAINING IN PROGRESS</span><h3>{selectedPlan.name}</h3></div><strong>{checked.size}<small> / {totalSets} 组</small></strong></div>
              <div className="fitness-check-list">{selectedPlan.exercises.map((exercise, index) => <div className="fitness-check-exercise" key={exercise.id}><div className="fitness-check-exercise-head"><span>{String(index + 1).padStart(2, '0')}</span><h4>{exercise.name}</h4><small>{exercise.sets} 组</small></div><div className="fitness-set-list">{Array.from({ length: exercise.sets }, (_, setIndex) => { const key = `${exercise.id}:${setIndex}`; return <label className={`fitness-set${checked.has(key) ? ' checked' : ''}`} key={key}><span>第 {setIndex + 1} 组</span><input type="checkbox" checked={checked.has(key)} onChange={() => toggleSet(key)} /><span className="fitness-checkmark" aria-hidden="true">✓</span></label> })}</div></div>)}</div>
              <div className="fitness-training-footer"><span>勾选进度只保留在当前页面，提交后才保存记录。</span><button type="button" className="fitness-primary" disabled={!allDone || busy} onClick={() => void finishTraining()}>完成训练并打卡 →</button></div>
            </>}
          </div>}
        </div>}

        {section === 'records' && <div className="fitness-panel fitness-records-panel">
          <div className="fitness-panel-heading"><div><span className="fitness-eyebrow">03 / THE RECORD</span><h2>打卡记录<span>.</span></h2><p>每一次完成，都留在这里。</p></div><div className="fitness-record-stats"><div><strong>{recordCount}</strong><span>训练次数</span></div><div><strong>{trainedDays}</strong><span>训练天数</span></div></div></div>
          <Calendar records={records} />
          <div className="fitness-history"><div className="fitness-history-title"><span className="fitness-eyebrow">TRAINING LOG</span><h3>训练日志</h3></div>{loading ? <p className="fitness-empty">正在加载记录…</p> : records.length === 0 ? <p className="fitness-empty">还没有打卡记录。完成一次训练后会显示在这里。</p> : records.map((record, index) => <article className="fitness-record" key={record.id}>
            <div className="fitness-record-date"><strong>{formatDate(record.trained_on)}</strong><span>{record.trained_on.slice(0, 4)} / LOG {String(records.length - index).padStart(3, '0')}</span></div>
            <div className="fitness-record-body"><h4>{record.plan_name}</h4><div>{record.exercises.map((exercise, item) => <span key={exercise.id ?? item}>{exercise.name} · {exercise.sets} 组</span>)}</div></div>
            {canEdit && <button className="fitness-record-delete" type="button" disabled={busy} onClick={() => void deleteRecord(record)}>删除记录</button>}
          </article>)}</div>
        </div>}
        <div className="fitness-bottom"><span>KEEP MOVING / ONE SET AT A TIME</span><a href="#/">返回首页 ↑</a></div>
      </div>
    </section>
  )
}

export default FitnessPage
