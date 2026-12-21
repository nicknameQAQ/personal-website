# 项目交接文档（HANDOFF）

> **协作约定**：**每次对话结束时必须更新本文件**（补充变更日志、最新页面状态、未完成事项与已知问题），确保后续任意一次新会话都能快速接手。
>
> **最后更新时间**：2026-12-21 14:59 (UTC+8)

---

## 1. 项目概览

- **项目名称**：`nicknameqaq-personal-site`（个人网站）
- **仓库路径**：`e:\quanzhan\个人网站`
- **技术栈**：React 19 + TypeScript 5.9 + Vite 7 + Supabase (`@supabase/supabase-js`) + OGL (`GradientWaves`) + GSAP (`DecayCard`)
- **常用命令**：
  - 本地开发：`npm run dev`
  - 类型检查与生产构建：`npm run build`
  - 预览构建产物：`npm run preview`

### 原版备份（重要）
在新增作品集、收藏夹、学习文档与极简改版前，已将原始提交 `cf9e79f`（`Add weekly schedule view`）完整备份在 Git 中：
- 备份分支：`backup/v1-original`
- 备份标签：`v1-original-backup`
- 回退命令：`git checkout backup/v1-original`

---

## 2. 设计风格约定

站内采用**双区协调视觉策略**：
- **原有页面（首页、健身、课表）**：完整保留原版杂志粗野风（暖纸底 `#e9e8e3`、墨黑 `#111115`、品牌紫 `#625bff`、网点底纹、像素手、跑马灯、硬阴影、`FuzzyText` / `DecayCard` / `GradientWaves` + `BorderGlow` 五卡片目录）。
- **新建三大功能页面（作品集、收藏夹、学习文档）**：采用**极简工具风格**——沿用相同底色 `#e9e8e3` 与主色调 `#625bff` / `#15141e`，去除装饰英文角标、巨型水印、长段介绍语和底部口号栏，使用轻量 `1px` 细边框与纯白卡片，只保留标题、核心数据与关键操作。

---

## 3. 页面路由与文件结构

站内使用 Hash 路由，所有子页面均通过 `React.lazy` 按需懒加载：

| 路由 | 导航名 | 入口文件 | 核心功能 |
| --- | --- | --- | --- |
| `#/` | 首页 | `src/App.tsx`, `src/style.css` | 原版杂志封面、互动人物头像、自我介绍、跑马灯、5 入口 `BorderGlow` 目录网格 |
| `#/fitness` | 健身计划 | `src/fitness/FitnessPage.tsx`, `data.ts`, `fitness.css` | 原版视觉：Supabase 站长鉴权、训练计划 CRUD、逐组打卡、按月训练日历、历史日志 |
| `#/schedule` | 课表 | `src/schedule/SchedulePage.tsx`, `data.ts`, `schedule.css` | 原版视觉：18 周按周切换、本周定位、网格/列表视图自适应、课程详情弹窗 |
| `#/projects` | 作品集 | `src/projects/ProjectsPage.tsx`, `data.ts`, `projects.css` | 极简风：精选成果管理、读取 Supabase `github_snapshot` 定时同步快照（零限流）、语言筛选/排序/Fork 开关、仓库一键收录 |
| `#/bookmarks` | 收藏夹 | `src/bookmarks/BookmarksPage.tsx`, `data.ts`, `bookmarks.css` | 极简风：常用置顶速达、关键词实时搜索、5 分类筛选、书签全量 CRUD + 置顶切换、JSON 备份导出/导入 |
| `#/docs` | 文档 | `src/docs/DocsPage.tsx`, `markdown.tsx`, `data.ts`, `docs.css` | 极简风类飞书三栏知识库：目录树折叠/新建/星标/搜索、分屏实时 Markdown 写作、快捷块工具栏、可勾选任务清单、代码复制、右侧自动大纲、`.md` 导入导出 |

### 共享模块
- `src/lib/supabase.ts`：全站唯一 Supabase 单例客户端 + 缺表检测 `isMissingTableError()`（`fitness/data.ts` 复用该单例）。
- `src/lib/AuthContext.tsx`：全站共享登录上下文（`AuthProvider` + `useAuth`），与导航栏右上角 `登录 / 退出` 按钮及登录弹窗 `<dialog>` 联动。

---

## 4. 数据持久化与权限规则（Supabase）

- **统一入口**：页面顶部右上角提供站长「登录 / 退出」（桌面与移动端均常驻），点击后弹出登录框，登录成功后全站 4 个数据页面即时解锁写权限；所有页面内部不再放置独立登录条。
- **严格权限控制**：
  - **未登录访客**：全站公开只读（健身、作品集、收藏夹、学习文档均隐藏全部增/删/改/置顶/导入入口，数据库 RLS 同样禁止写入）；
  - **站长登录后**：解锁健身计划与打卡、作品集编辑/删除与从 GitHub 仓库一键收录（已移除作品集手动 `＋ 添加` 按钮）、收藏夹增删改/置顶/导入导出、学习文档新建/编辑/删除/目录管理/待办勾选与 `.md` 导入。
- **数据库脚本**：[`supabase/database.sql`](supabase/database.sql)（整份幂等可重复执行，兼容已运行的 `supabase/fitness.sql`）：
  - `public.fitness_admin` + `private.is_fitness_owner()`（站长 UUID 校验）
  - `public.fitness_plans` / `public.fitness_records`（健身）
  - `public.site_projects`（作品集精选 + 初始数据）
  - `public.site_bookmarks`（常用网站收藏夹 + 13 条初始常用网站）
  - `public.study_docs`（学习文档知识库 + 4 篇初始笔记）
  - `public.github_snapshot`（GitHub 公开仓库定时快照表，由 `.github/workflows/sync-github.yml` + `scripts/sync-github.mjs` 每 6 小时自动同步写入，兼容新版 `sb_secret_` 与旧版 `service_role` 密钥）
  - 若尚未在 Supabase SQL Editor 执行 `supabase/database.sql`，前端会向访客展示静态兜底数据（只读），并在站长登录后提示执行建表脚本。
- **外链预留**：`src/docs/data.ts` 顶部保留 `EXTERNAL_DOCS_URL`，若后续有外部飞书知识库链接可直接填入并在文档页右上角显示直达入口。

---

## 5. 变更日志

### 2026-12-21
1. **创建原版备份**：在 `cf9e79f` 创建 Git 分支 `backup/v1-original` 与标签 `v1-original-backup`。
2. **新增三大功能模块并实现完整交互**：
   - 新增 `#/projects`（GitHub 作品集 + 公开仓库同步 + 一键收录精选）；
   - 新增 `#/bookmarks`（常用网站收藏夹 + 置顶/搜索/分类/增删改/JSON 导入导出）；
   - 新增 `#/docs`（类飞书三栏学习文档工作台 + 零依赖 Markdown/Callout/Checklist/表格/代码块引擎 + 实时大纲 + `.md` 导入导出）；
   - 新增 `src/lib/` 共享鉴权层与 `supabase/workspace.sql` 云端建表与 RLS 权限脚本。
3. **全站极简改版**：
   - 统一精简首页、导航栏、页脚及全部 5 个子页面，去除多余英文装饰标、巨型水印、引导段落与厚重硬阴影；
   - 顺手修复首页回顶按钮、`SchedulePage` 跨时段节次动态计算与弹窗点遮罩关闭、B 站彩蛋新标签页打开。
4. **构建验证**：`npm run build`（`tsc -b && vite build`）全部通过，零报错。
5. **Git 分支迭代与样式修正**：
   - 站长已在 `feat/v2-minimal-workspace` 上完成首轮提交（`7e26ea3`），`main` 与 `backup/v1-original` 仍停留在 `cf9e79f`；
   - 按要求将 **首页、健身页、课表页** 完整还原为原版杂志视觉，仅 **作品集、收藏夹、学习文档** 三个新建页面保持极简风格，并统一底色为 `#e9e8e3`。
6. **全站登录统一到右上角 + 权限收口 + 数据库整合**：
   - 删除作品集中的 `＋ 添加` 按钮（保留登录后从 GitHub 仓库收录与编辑/删除）；
   - 新增全局 `src/lib/AuthContext.tsx` 并将登录/退出移至顶部导航栏右上角（弹窗登录，桌面与移动端均可用），移除健身页及三个新页面内的独立登录条；
   - 严格收口权限：健身、作品集、收藏夹、学习文档均要求站长登录后才可增删改，未登录访客完全只读；
   - 整理合并出全站幂等数据库脚本 `supabase/database.sql`（含建表、RLS 策略与初始业务数据），移除临时 `workspace.sql` 与 `OwnerAuthBar`。
7. **GitHub 公开仓库定时快照方案（方案一）落地 & 合并主线发布**：
   - 在 `supabase/database.sql` 中新增 `public.github_snapshot` 快照表及 RLS 策略；
   - 新增 `scripts/sync-github.mjs`（Node 20+ 原生 `fetch`，兼容新版 `sb_secret_` 与旧版 JWT 密钥）和 `.github/workflows/sync-github.yml`（每 6 小时自动同步 + 支持手动触发）；
   - 改造 `src/projects/ProjectsPage.tsx` 改为读取 Supabase `github_snapshot`（访客不再直连 `api.github.com`，彻底消除 60 次/小时限流；站长登录后可选手动触发同步），通过 `node --check` 与 `npm run build` 验证；
   - 将 `feat/v2-minimal-workspace` 合并到 `main` 并推送至 `origin/main`（同时推送原版备份标签 `v1-original-backup`），清理已合并临时分支。
8. **前端去冗余文案清理（仅前端样式与文案）**：
   - 移除健身页（`FitnessPage.tsx`）、课表页（`SchedulePage.tsx`）和首页目录区/5 张卡片（`App.tsx`）中多余的装饰性引导小字，课表列表无课提示精简为「无课程」；
   - 同步微调 `fitness.css` / `schedule.css` 标题底部间距，通过 `npm run build` 验证。

---

## 6. 待办与后续优化建议（供后续对话选用）

- **上线前一次性配置清单（站长待操作）**：
  1. 在 Supabase SQL Editor 执行最新 `supabase/database.sql`（新建/更新 `github_snapshot` 等表）；
  2. 将 `.github/workflows/sync-github.yml` 与 `scripts/sync-github.mjs` 推送到 GitHub 后，在仓库 **Settings → Secrets and variables → Actions** 中添加两个 Repository Secret：`SUPABASE_URL` 和 `SUPABASE_SECRET_KEY`（Supabase Dashboard → Project Settings → API Keys 中的 `sb_secret_...` 或 `service_role`）；
  3. 在 GitHub 仓库的 **Actions** 页签点一次 **Sync GitHub Snapshot to Supabase → Run workflow** 完成首次同步，之后每 6 小时自动更新。
- **需求细化（由站长后续确认）**：
  - 按实际需求补充个人真实 GitHub 精选项目、常用网站列表和学习文档；
  - 决定是否在 Supabase 执行 `supabase/workspace.sql` 开启全站云端同步；
  - 课表页是否需要参照健身/文档页升级为在线可编辑（写入 Supabase）。
- **性能优化储备（此前体检发现，待站长需要时再做）**：
  - `public/portrait.png` 当前 1.50 MB，可转 WebP 压缩至 ~100 KB；
  - `index.html` 的 Google Fonts 在国内可能阻塞 `FuzzyText` 渲染，建议英文字体本地自托管、中文走系统字体栈；
  - `FuzzyText` 与 `DecayCard` 在滚出视口/后台标签页时增加 `IntersectionObserver` 暂停，且 `DecayCard` 可去 `gsap` 依赖缩小首屏包体积；
  - 健身训练中勾选进度暂存 `localStorage` 防误刷丢失、训练日历点击某日联动高亮当日日志；
  - 补全 SVG Favicon 与社交分享 Open Graph 标签。
