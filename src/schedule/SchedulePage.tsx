import { useEffect, useRef, useState } from 'react'
import { COURSES, SEMESTER, TIME_SLOTS, WEEKDAYS, type Course } from './data'
import './schedule.css'

const HUE_URL = 'https://jwxt.hue.edu.cn/jsxsd/framework/xsMain.jsp'

type View = 'grid' | 'list'

const firstMonday = new Date(`${SEMESTER.firstMonday}T00:00:00Z`)
const dayMilliseconds = 24 * 60 * 60 * 1000

function dateFor(week: number, day = 0) {
  return new Date(firstMonday.getTime() + ((week - 1) * 7 + day) * dayMilliseconds)
}

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

function getCurrentWeek() {
  const today = new Date()
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.floor((todayUtc - firstMonday.getTime()) / (dayMilliseconds * 7)) + 1
}

function formatDate(date: Date) {
  return `${date.getUTCMonth() + 1}月${date.getUTCDate()}日`
}

function describeWeeks(weeks: number[]) {
  if (weeks.length > 2 && weeks.every((week, index) => index === 0 || week - weeks[index - 1] === 2)) {
    return `${weeks[0]}–${weeks[weeks.length - 1]} 周 · ${weeks[0] % 2 ? '单周' : '双周'}`
  }
  const ranges: string[] = []
  let start = weeks[0]
  let end = start
  for (const week of weeks.slice(1)) {
    if (week === end + 1) {
      end = week
    } else {
      ranges.push(start === end ? `${start}` : `${start}–${end}`)
      start = end = week
    }
  }
  ranges.push(start === end ? `${start}` : `${start}–${end}`)
  return `${ranges.join('、')} 周`
}

function CourseCard({ course, onOpen, compact = false }: { course: Course; onOpen: (course: Course) => void; compact?: boolean }) {
  return (
    <button className={`schedule-course schedule-course--${course.category}${compact ? ' schedule-course--compact' : ''}`} type="button" onClick={() => onOpen(course)} aria-label={`查看${course.name}详情，${course.location}`}>
      <strong>{course.name}</strong>
      <span>{course.location}</span>
      {course.note?.includes('部分调课') && <small>部分调课</small>}
    </button>
  )
}

function SchedulePage() {
  const [week, setWeek] = useState(() => Math.min(SEMESTER.totalWeeks, Math.max(1, getCurrentWeek())))
  const [view, setView] = useState<View>(() => window.matchMedia('(max-width: 760px)').matches ? 'list' : 'grid')
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const viewChangedByUser = useRef(false)
  const currentWeek = getCurrentWeek()
  const todayKey = localDateKey(new Date())
  const weekCourses = COURSES.filter(course => course.weeks.includes(week))
  const weekStart = dateFor(week)
  const weekEnd = dateFor(week, 6)

  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)')
    const handleChange = () => {
      if (!viewChangedByUser.current) setView(media.matches ? 'list' : 'grid')
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (selectedCourse && !dialog.open) dialog.showModal()
    if (!selectedCourse && dialog.open) dialog.close()
  }, [selectedCourse])

  const setUserView = (nextView: View) => {
    viewChangedByUser.current = true
    setView(nextView)
  }

  return (
    <section className="schedule-page" aria-labelledby="schedule-title">
      <div className="shell schedule-shell">
        <div className="schedule-kicker"><span>PERSONAL JOURNAL / CLASS NOTES</span><span>VOL. 002 / 2026</span></div>
        <div className="schedule-heading">
          <div>
            <span className="schedule-eyebrow"><i /> CLASS NOTES / 002</span>
            <h1 id="schedule-title">我的课程<span>时间表<em>.</em></span></h1>
            <p>把一周的课程摊开，今天去哪里，一眼就知道。</p>
          </div>
          <div className="schedule-heading-mark" aria-hidden="true">02<span>/18</span></div>
        </div>

        <div className="schedule-panel">
          <div className="schedule-toolbar">
            <div className="schedule-week-copy">
              <span>{SEMESTER.name}</span>
              <h2>第 {String(week).padStart(2, '0')} 周 <small>/ {formatDate(weekStart)}—{formatDate(weekEnd)}</small></h2>
            </div>
            <div className="schedule-controls">
              <div className="schedule-week-controls" aria-label="切换周次">
                <button type="button" onClick={() => setWeek(value => Math.max(1, value - 1))} disabled={week === 1} aria-label="上一周">←</button>
                <select aria-label="选择周次" value={week} onChange={event => setWeek(Number(event.target.value))}>
                  {Array.from({ length: SEMESTER.totalWeeks }, (_, index) => <option value={index + 1} key={index + 1}>第 {index + 1} 周</option>)}
                </select>
                <button type="button" onClick={() => setWeek(value => Math.min(SEMESTER.totalWeeks, value + 1))} disabled={week === SEMESTER.totalWeeks} aria-label="下一周">→</button>
              </div>
              {currentWeek >= 1 && currentWeek <= SEMESTER.totalWeeks && <button className="schedule-today" type="button" onClick={() => setWeek(currentWeek)} disabled={week === currentWeek}>回到本周</button>}
              <div className="schedule-view-switch" role="group" aria-label="课表视图">
                <button type="button" className={view === 'grid' ? 'is-active' : ''} aria-pressed={view === 'grid'} onClick={() => setUserView('grid')}>网格</button>
                <button type="button" className={view === 'list' ? 'is-active' : ''} aria-pressed={view === 'list'} onClick={() => setUserView('list')}>列表</button>
              </div>
            </div>
          </div>

          <div className="schedule-summary" aria-live="polite"><span><b>{String(week).padStart(2, '0')}</b> / WEEK</span><span>本周 {weekCourses.reduce((count, course) => count + course.slots.length, 0)} 个课时段</span><span>点击课程查看老师、地点与上课周次</span></div>

          {view === 'grid' ? (
            <div className="schedule-grid-scroll" role="region" aria-label={`第 ${week} 周课表，可横向滚动`} tabIndex={0}>
              <div className="schedule-grid">
                <div className="schedule-grid-corner">TIME / DAY</div>
                {WEEKDAYS.map((day, dayIndex) => <div className={`schedule-grid-day${dateKey(dateFor(week, dayIndex)) === todayKey ? ' is-today' : ''}`} key={day}><strong>{day}</strong><span>{formatDate(dateFor(week, dayIndex))}</span></div>)}
                {TIME_SLOTS.map((slot, slotIndex) => <div className="schedule-grid-row" key={slot.label}>
                  <div className="schedule-grid-time"><strong>{slot.label}</strong><span>{slot.time}</span></div>
                  {WEEKDAYS.map((day, dayIndex) => {
                    const courses = weekCourses.filter(course => course.day === dayIndex && course.slots.includes(slotIndex))
                    return <div className={`schedule-grid-cell${dateKey(dateFor(week, dayIndex)) === todayKey ? ' is-today' : ''}`} key={day}>
                      {courses.map(course => <CourseCard key={course.id} course={course} onOpen={setSelectedCourse} compact />)}
                    </div>
                  })}
                </div>)}
              </div>
            </div>
          ) : (
            <div className="schedule-list">
              {WEEKDAYS.map((day, dayIndex) => {
                const courses = weekCourses.filter(course => course.day === dayIndex).sort((a, b) => a.slots[0] - b.slots[0])
                return <section className={`schedule-list-day${dateKey(dateFor(week, dayIndex)) === todayKey ? ' is-today' : ''}`} key={day} aria-label={`${day}课程`}>
                  <div className="schedule-list-date"><span>{day}</span><strong>{String(dateFor(week, dayIndex).getUTCDate()).padStart(2, '0')}</strong><small>{formatDate(dateFor(week, dayIndex))}</small></div>
                  <div className="schedule-list-courses">{courses.length ? courses.map(course => <div className="schedule-list-item" key={course.id}><div className="schedule-list-time"><strong>{course.slots.length > 1 ? `${TIME_SLOTS[course.slots[0]].time.split('–')[0]}–${TIME_SLOTS[course.slots.at(-1)!].time.split('–')[1]}` : TIME_SLOTS[course.slots[0]].time}</strong><span>{course.slots.length > 1 ? `第 1–8 节` : TIME_SLOTS[course.slots[0]].label}</span></div><CourseCard course={course} onOpen={setSelectedCourse} /></div>) : <p className="schedule-list-empty">这天没有课程，留给自己一点空白。</p>}</div>
                </section>
              })}
            </div>
          )}
        </div>
        <div className="schedule-footer"><span>WEEKLY NOTES / 2026—2027</span><div><a href={HUE_URL} target="_blank" rel="noopener noreferrer">学校教务系统 ↗</a><a href="#/">← 返回首页</a></div></div>
      </div>

      <dialog ref={dialogRef} className="schedule-dialog" onClose={() => setSelectedCourse(null)} aria-label="课程详情">
        {selectedCourse && <div className="schedule-dialog-content">
          <div className="schedule-dialog-top"><span>COURSE DETAIL / {String(week).padStart(2, '0')}</span><button type="button" onClick={() => setSelectedCourse(null)} aria-label="关闭课程详情">×</button></div>
          <h2>{selectedCourse.name}</h2>
          <dl>
            <div><dt>上课时间</dt><dd>{WEEKDAYS[selectedCourse.day]} · {selectedCourse.slots.length > 1 ? '第 1–8 节' : TIME_SLOTS[selectedCourse.slots[0]].label}<br />{selectedCourse.slots.length > 1 ? `${TIME_SLOTS[selectedCourse.slots[0]].time.split('–')[0]}–${TIME_SLOTS[selectedCourse.slots.at(-1)!].time.split('–')[1]}` : TIME_SLOTS[selectedCourse.slots[0]].time}</dd></div>
            <div><dt>上课地点</dt><dd>{selectedCourse.location}</dd></div>
            <div><dt>任课老师</dt><dd>{selectedCourse.teacher}</dd></div>
            <div><dt>上课周次</dt><dd>{describeWeeks(selectedCourse.weeks)}</dd></div>
          </dl>
          {selectedCourse.note && <p className="schedule-dialog-note">{selectedCourse.note}</p>}
        </div>}
      </dialog>
    </section>
  )
}

export default SchedulePage
