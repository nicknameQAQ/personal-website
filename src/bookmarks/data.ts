export type BookmarkCategoryId = 'dev' | 'ai' | 'study' | 'design' | 'campus'

export type BookmarkCategory = {
  id: BookmarkCategoryId
  label: string
  en: string
  accent: string
  bg: string
}

export type BookmarkItem = {
  id: string
  name: string
  url: string
  description: string
  category: BookmarkCategoryId
  tags: string[]
  pinned?: boolean
  isCustom?: boolean
}

export const BOOKMARK_CATEGORIES: BookmarkCategory[] = [
  { id: 'dev', label: '开发与代码', en: 'DEV & CODE', accent: '#625bff', bg: '#eceaff' },
  { id: 'ai', label: 'AI 与效率', en: 'AI TOOLS', accent: '#2994b3', bg: '#e4f5f8' },
  { id: 'study', label: '学习与刷题', en: 'LEARNING', accent: '#b66f37', bg: '#fbefdf' },
  { id: 'design', label: '设计与灵感', en: 'DESIGN', accent: '#bd6085', bg: '#fbe9f0' },
  { id: 'campus', label: '校园常用', en: 'CAMPUS', accent: '#4d7c59', bg: '#e7f2ea' },
]

/**
 * 常用网站默认清单：可直接在这里增删改，重新构建后全站访客可见。
 * 页面内也支持临时「添加本地书签」并导出配置片段。
 */
export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'github',
    name: 'GitHub',
    url: 'https://github.com/nicknameQAQ',
    description: '代码托管、开源协作与日常提交记录的主阵地。',
    category: 'dev',
    tags: ['Git', '开源'],
    pinned: true,
  },
  {
    id: 'mdn',
    name: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/zh-CN/',
    description: 'HTML / CSS / JavaScript 权威查询手册，写前端必备。',
    category: 'dev',
    tags: ['文档', '前端'],
  },
  {
    id: 'supabase',
    name: 'Supabase',
    url: 'https://supabase.com/dashboard',
    description: '开源 Postgres 数据库与鉴权服务，本站健身数据后端。',
    category: 'dev',
    tags: ['数据库', 'Auth'],
  },
  {
    id: 'vercel',
    name: 'Vercel',
    url: 'https://vercel.com/',
    description: '前端项目自动化部署与预览托管平台。',
    category: 'dev',
    tags: ['部署', '托管'],
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    description: '日常问答、查错与头脑风暴的 AI 助手。',
    category: 'ai',
    tags: ['对话', '编程'],
    pinned: true,
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    description: '中文推理与代码辅助表现极佳的国产大模型。',
    category: 'ai',
    tags: ['推理', '中文'],
  },
  {
    id: 'kimi',
    name: 'Kimi',
    url: 'https://kimi.moonshot.cn/',
    description: '长文本 PDF、论文和资料速读总结工具。',
    category: 'ai',
    tags: ['阅读', '论文'],
  },
  {
    id: 'leetcode',
    name: '力扣 LeetCode',
    url: 'https://leetcode.cn/',
    description: '数据结构与算法每日一题和面试题库。',
    category: 'study',
    tags: ['算法', '刷题'],
    pinned: true,
  },
  {
    id: 'bilibili',
    name: 'Bilibili',
    url: 'https://www.bilibili.com/',
    description: '网课教程、计算机基础视频和下饭日常。',
    category: 'study',
    tags: ['视频', '网课'],
  },
  {
    id: 'hello-algo',
    name: 'Hello 算法',
    url: 'https://www.hello-algo.com/',
    description: '动画图解数据结构与算法，复习课程概念非常清晰。',
    category: 'study',
    tags: ['图解', '开源书'],
  },
  {
    id: 'react-bits',
    name: 'React Bits',
    url: 'https://reactbits.dev/',
    description: '高质感开源 React 动效组件库，本站多个动效的灵感来源。',
    category: 'design',
    tags: ['组件', '动效'],
    pinned: true,
  },
  {
    id: 'figma',
    name: 'Figma',
    url: 'https://www.figma.com/',
    description: '界面排版草图、配图与视觉灵感整理工具。',
    category: 'design',
    tags: ['UI', '原型'],
  },
  {
    id: 'hue-jwxt',
    name: 'HUE 教务系统',
    url: 'https://jwxt.hue.edu.cn/jsxsd/framework/xsMain.jsp',
    description: '查课表、选课、考试安排与成绩查询直达入口。',
    category: 'campus',
    tags: ['教务', '课表'],
    pinned: true,
  },
]
