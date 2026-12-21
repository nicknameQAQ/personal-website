export const GITHUB_USERNAME = 'nicknameQAQ'
export const GITHUB_PROFILE_URL = `https://github.com/${GITHUB_USERNAME}`

export type FeaturedWork = {
  id: string
  title: string
  subtitle: string
  kind: 'project' | 'contribution' | 'experiment'
  status: string
  summary: string
  highlights: string[]
  stack: string[]
  repoUrl: string
  demoUrl?: string
  year: string
}

export type GitHubProfile = {
  login: string
  name: string | null
  bio: string | null
  public_repos: number
  followers: number
  following: number
  html_url: string
}

export type GitHubRepo = {
  id: number
  name: string
  full_name: string
  description: string | null
  html_url: string
  homepage: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
  fork: boolean
  archived: boolean
  topics?: string[]
  pushed_at: string
  updated_at: string
}

export const WORK_KIND_LABEL: Record<FeaturedWork['kind'], string> = {
  project: '自研项目',
  contribution: '开源贡献',
  experiment: '灵感实验',
}

/**
 * 精选成果列表：可随时在这里补充自己的代表项目、课程设计或开源 PR。
 * 下方的「公开仓库」板块会自动从 GitHub API 同步最新公开仓库作为补充。
 */
export const FEATURED_WORKS: FeaturedWork[] = [
  {
    id: 'personal-site',
    title: 'nicknameQAQ 个人空间',
    subtitle: 'EDITORIAL PERSONAL WEBSITE',
    kind: 'project',
    status: '持续迭代中',
    summary: '基于 React、TypeScript 与 Vite 构建的个人主页。融合杂志网格排版、Canvas/WebGL 视觉动效与实用生活工具，内置健身打卡、周课表、作品展示、收藏夹与学习文档入口。',
    highlights: [
      '健身板块接入 Supabase Auth + RLS 权限隔离',
      '课表支持按周定位、网格/列表自适应视图切换',
      '融合 FuzzyText、DecayCard、GradientWaves 交互动效',
    ],
    stack: ['React 19', 'TypeScript', 'Vite', 'Supabase', 'OGL'],
    repoUrl: GITHUB_PROFILE_URL,
    demoUrl: '#/',
    year: '2026',
  },
  {
    id: 'codex-dream-skin-pr',
    title: 'Codex-Dream-Skin · PR #513',
    subtitle: 'OPEN SOURCE CONTRIBUTION',
    kind: 'contribution',
    status: '已提交贡献',
    summary: '参与开源项目 Fei-Away/Codex-Dream-Skin 的问题排查与修复：定位 Windows Microsoft Store 构建版本中的共享可执行文件清单兼容问题，提交修复方案与回归测试。',
    highlights: [
      '定位新版 Windows Store 分发包路径与清单识别异常',
      '编写最小化修复逻辑并补全回归测试用例',
    ],
    stack: ['Windows', 'Open Source', 'Testing'],
    repoUrl: 'https://github.com/Fei-Away/Codex-Dream-Skin',
    year: '2026',
  },
]
