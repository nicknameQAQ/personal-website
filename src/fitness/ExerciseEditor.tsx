import type { Exercise } from './data'
import { ExerciseDetailsButton } from './ExerciseDetails'
import { EXERCISE_GROUPS, exercisePresetsById } from './exercisePresets'

type Props = {
  exercise: Exercise
  index: number
  count: number
  onChange: (patch: Partial<Exercise>) => void
  onMove: (offset: number) => void
  onRemove: () => void
  onPreview: (exercise: Exercise) => void
}

export function ExerciseEditor({ exercise, index, count, onChange, onMove, onRemove, onPreview }: Props) {
  const preset = exercise.presetId ? exercisePresetsById.get(exercise.presetId) : undefined

  function selectPreset(id: string) {
    const nextPreset = exercisePresetsById.get(id)
    if (!nextPreset) {
      onChange({ presetId: undefined })
      return
    }

    onChange({
      presetId: nextPreset.id,
      name: nextPreset.name,
      targetMuscle: nextPreset.targetMuscle,
      tips: nextPreset.tips,
      mediaUrl: undefined,
    })
  }

  function handleNameChange(value: string) {
    const keepPreset = preset && value.trim().includes(preset.name)
    onChange({ name: value, presetId: keepPreset ? preset.id : undefined })
  }

  function handleSetsChange(raw: string) {
    if (raw === '') {
      onChange({ sets: 0 })
      return
    }
    const parsed = Number(raw)
    if (Number.isFinite(parsed)) {
      onChange({ sets: Math.max(0, Math.min(30, Math.trunc(parsed))) })
    }
  }

  return (
    <div className="fitness-exercise-editor">
      <div className="fitness-preset-tools">
        <label className="fitness-field fitness-preset-field">
          动作快选
          <select value={preset?.id ?? ''} onChange={event => selectPreset(event.target.value)}>
            <option value="">手动填写</option>
            {EXERCISE_GROUPS.map(group => (
              <optgroup key={group.name} label={group.name}>
                {group.exercises.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        {exercise.name.trim() && <ExerciseDetailsButton exercise={exercise} onOpen={onPreview} />}
      </div>
      <div className="fitness-editor-row">
        <span className="fitness-editor-index">{String(index + 1).padStart(2, '0')}</span>
        <label>
          动作名称
          <input value={exercise.name} maxLength={80} required placeholder="例如：俯卧撑"
            onChange={event => handleNameChange(event.target.value)} />
        </label>
        <label>
          组数
          <input type="number" min={1} max={30} value={exercise.sets > 0 ? exercise.sets : ''} required
            onChange={event => handleSetsChange(event.target.value)} />
        </label>
        <div className="fitness-row-actions">
          <button type="button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`上移 ${exercise.name || '动作'}`}>↑</button>
          <button type="button" onClick={() => onMove(1)} disabled={index === count - 1} aria-label={`下移 ${exercise.name || '动作'}`}>↓</button>
          <button type="button" onClick={onRemove} disabled={count === 1} aria-label={`删除 ${exercise.name || '动作'}`}>×</button>
        </div>
      </div>
      <details className="fitness-editor-details">
        <summary>动作详情（选填）</summary>
        <div className="fitness-editor-detail-fields">
          <label className="fitness-field">
            次数或时长
            <input value={exercise.reps ?? ''} maxLength={40} placeholder="12 次 / 45 秒"
              onChange={event => onChange({ reps: event.target.value })} />
          </label>
          <label className="fitness-field">
            负重
            <input value={exercise.weight ?? ''} maxLength={40} placeholder="20 kg / 自重"
              onChange={event => onChange({ weight: event.target.value })} />
          </label>
          <label className="fitness-field">
            目标肌群
            <input value={exercise.targetMuscle ?? ''} maxLength={80}
              onChange={event => onChange({ targetMuscle: event.target.value })} />
          </label>
          <label className="fitness-field">
            演示素材地址
            <input value={exercise.mediaUrl ?? ''} maxLength={2048} inputMode="url"
              placeholder={preset?.demo?.url ?? 'https://… 或 /fitness/…'}
              onChange={event => onChange({ mediaUrl: event.target.value })} />
          </label>
          <label className="fitness-field fitness-exercise-tips-field">
            动作要领
            <textarea value={exercise.tips ?? ''} maxLength={1000} rows={3}
              onChange={event => onChange({ tips: event.target.value })} />
          </label>
        </div>
      </details>
    </div>
  )
}
