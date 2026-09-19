export const SEMESTER = {
  name: '2026—2027 学年 · 第一学期',
  firstMonday: '2026-08-31',
  totalWeeks: 18,
} as const

export const TIME_SLOTS = [
  { label: '第 1–2 节', time: '08:00–09:40' },
  { label: '第 3–4 节', time: '10:00–11:40' },
  { label: '第 5–6 节', time: '14:00–15:40' },
  { label: '第 7–8 节', time: '16:00–17:40' },
  { label: '第 9–10 节', time: '18:30–20:10' },
  { label: '第 11 节', time: '20:20–21:05' },
] as const

export const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] as const

export type Course = {
  id: string
  name: string
  teacher: string
  location: string
  day: number
  slots: number[]
  weeks: number[]
  note?: string
  category: 'theory' | 'lab' | 'practice' | 'general'
}

const weeks = (start: number, end: number) => Array.from({ length: end - start + 1 }, (_, i) => start + i)
const oddWeeks = weeks(1, 15).filter(week => week % 2 === 1)
const evenWeeks = weeks(2, 16).filter(week => week % 2 === 0)

export const COURSES: Course[] = [
  { id: 'software-mon', name: '软件工程', teacher: '张晶晶', location: '报5', day: 0, slots: [0], weeks: weeks(1, 16), category: 'theory' },
  { id: 'software-fri', name: '软件工程', teacher: '张晶晶', location: 'S4407 计算机专业实验室', day: 4, slots: [1], weeks: oddWeeks, note: '分组 01', category: 'lab' },
  { id: 'embedded-mon', name: '嵌入式系统原理', teacher: '史毓达', location: '10402', day: 0, slots: [1], weeks: weeks(1, 12), category: 'theory' },
  { id: 'embedded-wed', name: '嵌入式系统原理', teacher: '史毓达', location: 'S4109 大数据与智能计算实验室', day: 2, slots: [0], weeks: weeks(1, 12), note: '分组 01', category: 'lab' },
  { id: 'algorithm-mon', name: '算法设计与分析', teacher: '刘利敏', location: '10402', day: 0, slots: [2], weeks: weeks(1, 16).filter(week => week !== 3), category: 'theory' },
  { id: 'algorithm-thu-lab', name: '算法设计与分析', teacher: '刘利敏', location: 'S4108 人工智能实验室', day: 3, slots: [1], weeks: evenWeeks, note: '分组 02', category: 'lab' },
  { id: 'algorithm-thu-adjusted', name: '算法设计与分析', teacher: '刘利敏', location: '10302', day: 3, slots: [3], weeks: [10], note: '部分调课，请以教务系统通知为准', category: 'theory' },
  { id: 'project-management-tue', name: '软件项目管理', teacher: '杨宣波', location: '10402', day: 1, slots: [0], weeks: weeks(1, 12), category: 'theory' },
  { id: 'project-management-wed', name: '软件项目管理', teacher: '杨宣波', location: 'S4309', day: 2, slots: [2], weeks: weeks(5, 12), note: '分组 01', category: 'lab' },
  { id: 'network-tue', name: '计算机网络', teacher: '许芷岩', location: '报1', day: 1, slots: [1], weeks: weeks(1, 16), category: 'theory' },
  { id: 'network-tue-lab', name: '计算机网络', teacher: '许芷岩', location: 'S4308 计算机网络实验室', day: 1, slots: [3], weeks: oddWeeks, note: '分组 02', category: 'lab' },
  { id: 'java-tue', name: 'JavaEE架构与应用', teacher: '许庆炜', location: '报1', day: 1, slots: [2], weeks: weeks(1, 16), category: 'theory' },
  { id: 'java-tue-lab', name: 'JavaEE架构与应用', teacher: '许庆炜', location: 'S4407 计算机专业实验室', day: 1, slots: [3], weeks: evenWeeks, note: '分组 02', category: 'lab' },
  { id: 'python-mon', name: 'Python编程', teacher: '郭波', location: 'S4109 大数据与智能计算实验室', day: 0, slots: [4], weeks: evenWeeks, note: '分组 02', category: 'lab' },
  { id: 'python-tue', name: 'Python编程', teacher: '郭波', location: '10402', day: 1, slots: [4], weeks: weeks(1, 16), category: 'theory' },
  { id: 'os-wed', name: '网络操作系统', teacher: '刘坤', location: '报4', day: 2, slots: [4], weeks: weeks(1, 12), category: 'theory' },
  { id: 'os-fri', name: '网络操作系统', teacher: '刘坤', location: 'S4407 计算机专业实验室', day: 4, slots: [3], weeks: weeks(5, 12), note: '分组 01', category: 'lab' },
  { id: 'policy-sat', name: '形势与政策 V', teacher: '朱睿', location: 'BY202', day: 5, slots: [0], weeks: [8], category: 'general' },
  ...Array.from({ length: 6 }, (_, day): Course => ({
    id: `practice-${day}`,
    name: '专业项目实训 IV',
    teacher: '尚俊',
    location: 'S4405 计算机专业实验室',
    day,
    slots: [0, 1, 2, 3],
    weeks: [17, 18],
    category: 'practice',
  })),
]
