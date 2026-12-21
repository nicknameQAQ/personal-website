export const EXTERNAL_DOCS_URL = ''

export type StudyDoc = {
  id: string
  folder: string
  title: string
  content: string
  tags: string[]
  starred: boolean
  updated_at: string
  created_at: string
}

export const DEFAULT_FOLDERS = ['课程笔记', '算法与刷题', '全栈开发', '项目复盘']

export const INITIAL_DOCS: StudyDoc[] = [
  {
    id: 'doc-welcome',
    folder: '课程笔记',
    title: '使用指南 · 个人学习知识库',
    tags: ['指南', '知识库'],
    starred: true,
    updated_at: '2026-12-21T11:30:00.000Z',
    created_at: '2026-12-21T11:30:00.000Z',
    content: `> [!TIP] 类飞书学习空间已上线
> 这里支持按目录归档文档、星标置顶、全文搜索、左右分屏 Markdown 写作、右侧实时大纲以及可勾选的任务清单。

## 核心功能速览

- [x] 左侧目录树：按文件夹分类，支持新建目录与一键搜索
- [x] 快捷块工具栏：编辑时一键插入标题、高亮提示块、代码块、表格和待办清单
- [x] 导入 / 导出 \`.md\`：与本地笔记或飞书导出的 Markdown 无缝衔接
- [ ] 执行 \`supabase/workspace.sql\` 开启云端跨端同步

## 支持的排版语法

| 元素 | 写法示例 | 适用场景 |
| --- | --- | --- |
| 飞书提示块 | \`> [!NOTE]\` / \`> [!TIP]\` / \`> [!WARNING]\` | 重点结论与踩坑提醒 |
| 任务清单 | \`- [ ] 待办\` / \`- [x] 已完成\` | 复习计划与实验步骤 |
| 代码块 | 三个反引号加语言名 | 算法模板与命令行备忘 |

## 示例：快捷键提示

在编辑文档时，按下 \`Ctrl + S\`（macOS 为 \`Cmd + S\`）即可快速保存当前内容。`,
  },
  {
    id: 'doc-network',
    folder: '课程笔记',
    title: '计算机网络 · TCP 三次握手与拥塞控制',
    tags: ['计网', '期末复习'],
    starred: false,
    updated_at: '2026-12-20T14:20:00.000Z',
    created_at: '2026-12-20T14:20:00.000Z',
    content: `> [!IMPORTANT] 期末高频考点
> 区分 **流量控制（接收窗口 rwnd）** 与 **拥塞控制（拥塞窗口 cwnd）**，发送窗口 \`swnd = min(rwnd, cwnd)\`。

## 三次握手核心状态

1. 客户端发送 \`SYN=1, seq=x\`，进入 \`SYN-SENT\`
2. 服务端回复 \`SYN=1, ACK=1, seq=y, ack=x+1\`，进入 \`SYN-RCVD\`
3. 客户端回复 \`ACK=1, seq=x+1, ack=y+1\`，双方进入 \`ESTABLISHED\`

## 拥塞控制四阶段

- **慢开始**：\`cwnd\` 每轮 RTT 指数翻倍，直到 \`ssthresh\`
- **拥塞避免**：超过阈值后每轮 RTT 线性 \`+1\`
- **快重传**：连续收到 3 个重复 ACK 立即重传丢失报文
- **快恢复**：\`ssthresh = cwnd / 2\`，\`cwnd = ssthresh\` 进入拥塞避免

## 实验复习清单

- [ ] 用 Wireshark 抓取一次完整的 HTTP/TCP 连接
- [ ] 整理四次挥手 \`TIME-WAIT\` 为什么等待 \`2MSL\``,
  },
  {
    id: 'doc-algo-template',
    folder: '算法与刷题',
    title: '二分查找 & 滑动窗口常用模板',
    tags: ['算法', '模板', 'LeetCode'],
    starred: true,
    updated_at: '2026-12-19T18:00:00.000Z',
    created_at: '2026-12-19T18:00:00.000Z',
    content: `> [!NOTE] 统一闭区间写法
> 牢记循环条件 \`left <= right\` 与边界收缩 \`mid ± 1\`，基本不会写死循环。

## 左边界二分模板（找第一个 >= target）

\`\`\`ts
function lowerBound(nums: number[], target: number): number {
  let left = 0
  let right = nums.length - 1
  while (left <= right) {
    const mid = left + ((right - left) >> 1)
    if (nums[mid] >= target) {
      right = mid - 1
    } else {
      left = mid + 1
    }
  }
  return left
}
\`\`\`

## 滑动窗口通用骨架

\`\`\`ts
let left = 0
for (let right = 0; right < s.length; right++) {
  // 1. 移入 s[right]，更新窗口状态
  while (/* 窗口需要收缩 */ false) {
    // 2. 移出 s[left]，更新窗口状态
    left++
  }
  // 3. 记录当前合法窗口答案
}
\`\`\`

## 刷题打卡

- [x] LeetCode 34 · 在排序数组中查找元素的第一个和最后一个位置
- [x] LeetCode 3 · 无重复字符的最长子串
- [ ] LeetCode 76 · 最小覆盖子串`,
  },
  {
    id: 'doc-supabase-memo',
    folder: '全栈开发',
    title: 'Supabase RLS 权限隔离配置备忘',
    tags: ['Supabase', 'SQL', '全栈'],
    starred: false,
    updated_at: '2026-12-18T10:15:00.000Z',
    created_at: '2026-12-18T10:15:00.000Z',
    content: `> [!WARNING] 安全红线
> 永远不要把 \`service_role\` / \`secret\` 密钥写进前端 \`VITE_\` 环境变量，前端隐藏按钮也不等于权限控制。

## 本站通用鉴权思路

1. 开启表级 \`ENABLE ROW LEVEL SECURITY\`
2. 公开只读表向 \`anon, authenticated\` 开放 \`SELECT\`
3. 写入策略统一调用 \`private.is_fitness_owner()\` 验证 \`auth.uid()\`

## 快速验证 SQL

\`\`\`sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public';
\`\`\``,
  },
]
