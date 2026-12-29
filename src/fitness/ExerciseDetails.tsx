import { useEffect, useRef, useState } from 'react'
import { getExerciseMediaUrl, type Exercise } from './data'
import { EXERCISE_DATASET_DEMOS, exerciseDemoCredits, exercisePresetsById, exercisePresetsByName } from './exercisePresets'

const localDemoFiles = new Set(__FITNESS_LOCAL_DEMO_FILES__)

function getExerciseDemo(exercise: Exercise) {
  const preset = exercise.presetId ? exercisePresetsById.get(exercise.presetId) : exercisePresetsByName.get(exercise.name.trim())
  const localDemoUrl = import.meta.env.DEV && preset && localDemoFiles.has(preset.datasetDemoFile)
    ? `/fitness-media.local/${preset.datasetDemoFile}`
    : undefined
  const mediaUrl = getExerciseMediaUrl(exercise.mediaUrl) ?? localDemoUrl ?? preset?.demo?.url
  return {
    mediaUrl,
    isLocalDemo: Boolean(localDemoUrl && mediaUrl === localDemoUrl),
    datasetDemoUrl: preset ? EXERCISE_DATASET_DEMOS + preset.datasetDemoFile : undefined,
  }
}

export function ExerciseDetailsButton({ exercise, onOpen }: {
  exercise: Exercise
  onOpen: (exercise: Exercise) => void
}) {
  const { mediaUrl, datasetDemoUrl } = getExerciseDemo(exercise)
  const label = mediaUrl ? '演示' : '详情'
  if (!mediaUrl && !datasetDemoUrl && ![exercise.reps, exercise.weight, exercise.targetMuscle, exercise.tips].some(value => value?.trim())) return null

  return (
    <button className="fitness-details-button" type="button" aria-label={`查看${exercise.name}${label}`} aria-haspopup="dialog"
      onClick={() => onOpen(exercise)}>{label}</button>
  )
}

function ExerciseMedia({ url, name }: { url: string; name: string }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  if (status === 'error') return <p className="fitness-media-message" role="status">演示素材加载失败。</p>

  const isVideo = /\.mp4(?:[?#]|$)/i.test(url)
  return (
    <div className={`fitness-media-stage${status === 'loading' ? ' is-loading' : ''}`}>
      {status === 'loading' && <span className="fitness-media-loading" role="status">正在加载演示…</span>}
      {isVideo ? (
        <video className="fitness-exercise-media" src={url} aria-label={`${name}动作演示`} controls playsInline preload="metadata"
          onLoadedData={() => setStatus('ready')} onError={() => setStatus('error')} />
      ) : (
        <img className="fitness-exercise-media" src={url} alt={`${name}动作演示`} referrerPolicy="no-referrer"
          onLoad={() => setStatus('ready')} onError={() => setStatus('error')} />
      )}
    </div>
  )
}

export function ExerciseDetails({ exercise, onClose }: { exercise: Exercise | null; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (exercise && dialog && !dialog.open) dialog.showModal()
    if (!exercise && dialog?.open) dialog.close()
  }, [exercise])

  const { mediaUrl, isLocalDemo, datasetDemoUrl } = exercise ? getExerciseDemo(exercise) : {}
  const credit = mediaUrl ? exerciseDemoCredits.get(mediaUrl.split(/[?#]/, 1)[0]) : undefined

  return (
    <dialog ref={dialogRef} className="fitness-exercise-dialog" aria-labelledby="fitness-exercise-title"
      onCancel={event => { event.preventDefault(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      {exercise && <div className="fitness-exercise-dialog-content">
        <div className="fitness-exercise-dialog-header">
          <h2 id="fitness-exercise-title">{exercise.name}</h2>
          <button type="button" aria-label="关闭动作详情" onClick={onClose}>×</button>
        </div>
        <dl className="fitness-exercise-facts">
          <div><dt>组数</dt><dd>{exercise.sets} 组</dd></div>
          {exercise.reps && <div><dt>次数或时长</dt><dd>{exercise.reps}</dd></div>}
          {exercise.weight && <div><dt>负重</dt><dd>{exercise.weight}</dd></div>}
          {exercise.targetMuscle && <div><dt>目标肌群</dt><dd>{exercise.targetMuscle}</dd></div>}
        </dl>
        {mediaUrl && <figure className="fitness-exercise-demo">
          <ExerciseMedia key={mediaUrl} url={mediaUrl} name={exercise.name} />
          {isLocalDemo && datasetDemoUrl && <figcaption className="fitness-exercise-credit">
            <a href="https://gymvisual.com/" target="_blank" rel="noopener noreferrer">© Gym visual</a>
            {' · '}<a href={datasetDemoUrl} target="_blank" rel="noopener noreferrer">原始文件</a>
            {' · 本机预览'}
          </figcaption>}
          {credit && <figcaption className="fitness-exercise-credit">
            <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer">{credit.title}</a>
            {' · '}{credit.author}{' · '}
            {credit.licenseUrl
              ? <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer">{credit.license}</a>
              : credit.license}
            {credit.changes && ` · ${credit.changes}`}
          </figcaption>}
        </figure>}
        {exercise.tips && <div className="fitness-exercise-tips"><h3>动作要领</h3><p>{exercise.tips}</p></div>}
        {datasetDemoUrl && <a className="fitness-dataset-demo-link" href={datasetDemoUrl} target="_blank" rel="noopener noreferrer">在原仓库查看演示 ↗</a>}
      </div>}
    </dialog>
  )
}
