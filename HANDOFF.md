# 项目交接文档（HANDOFF）

> **协作约定**：**每次对话结束时必须更新本文件**（补充变更日志、最新页面状态、未完成事项与已知问题），确保后续任意一次新会话都能快速接手。
>
> **最后更新时间**：2026-12-21 13:12 (UTC+8)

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

当前已收敛为**极简主义风格**：
- **配色体系**：暖纸底 `#f3f2ee`、纯白卡片 `#ffffff`、次级表面 `#faf9f6`、深色导航/工具条 `#101015` / `#15141e`、品牌紫强调 `#625bff`、细边框 `#dddbd4` / `#eceae4`。
- **文案原则**：去除所有装饰性英文角标（如 `PERSONAL JOURNAL`、`VOL. 00X`）、巨型编号水印、长段引导语和底部口号栏，**只保留标题、核心数据与关键操作按钮**。
- **阴影与质感**：去除全站网点纹理和厚重偏移硬阴影，统一改为轻量 `1px` 细边框与克制留白；首页保留 `FuzzyText` 刊头、`DecayCard` 人物互动（含 6 次点击彩蛋）、`GradientWaves` + `BorderGlow` 目录区。

---

## 3. 页面路由与文件结构

站内使用 Hash 路由，所有子页面均通过 `React.lazy` 按需懒加载：

| 路由 | 导航名 | 入口文件 | 核心功能 |
| --- | --- | --- | --- |
| `#/` | 首页 | `src/App.tsx`, `src/style.css` | 刊头动效、互动人物头像（点击彩蛋）、简短自我介绍、5 入口目录网格 |
| `#/fitness` | 健身 | `src/fitness/FitnessPage.tsx`, `data.ts`, `fitness.css` | Supabase 站长鉴权、训练计划 CRUD、逐组打卡、按月训练日历、历史日志 |
| `#/schedule` | 课表 | `src/schedule/SchedulePage.tsx`, `data.ts`, `schedule.css` | 18 周按周切换、本周定位、网格/列表视图自适应、课程详情弹窗（支持点遮罩关闭） |
| `#/projects` | 作品 | `src/projects/ProjectsPage.tsx`, `data.ts`, `projects.css` | 精选成果 CRUD（自研/开源/实验）、GitHub 公开仓库实时同步（10 分钟缓存）、语言筛选/排序/Fork 开关、仓库一键收录为精选 |
| `#/bookmarks` | 收藏 | `src/bookmarks/BookmarksPage.tsx`, `data.ts`, `bookmarks.css` | 常用置顶速达、关键词实时搜索、5 分类筛选、书签全量 CRUD + 置顶切换、JSON 备份导出/导入 |
| `#/docs` | 文档 | `src/docs/DocsPage.tsx`, `markdown.tsx`, `data.ts`, `docs.css` | 类飞书三栏学习知识库：目录树折叠/新建/星标/搜索、分屏实时 Markdown 写作、快捷块插入栏、可勾选任务清单、代码复制、右侧自动大纲、`.md` 导入导出 |

### 共享模块
- `src/lib/supabase.ts`：全站唯一 Supabase 单例客户端 + 缺表错误检测 `isMissingTableError()`（`fitness/data.ts` 也已复用该单例）。
- `src/lib/useSiteAuth.ts`：统一站长登录态 Hook（任意页面登录全站共享会话）。
- `src/lib/OwnerAuthBar.tsx` & `owner-bar.css`：极简状态条（显示 `本地存储` 或 `云端 · 已登录/只读`，支持站长登录/退出）。

---

## 4. 数据持久化与 Supabase 配置

- **健身模块**：依赖 `supabase/fitness.sql`（表 `fitness_admin`、`fitness_plans`、`fitness_records` 与函数 `private.is_fitness_owner()`）。
- **作品 / 收藏 / 文档模块**（**云端 + 本地双模式**）：
  - **本地模式（默认开箱即用）**：当未配置 Supabase 或尚未建表时，自动降级为浏览器 `localStorage` 持久化（`nq_site_projects_v1`、`nq_site_bookmarks_v2`、`nq_study_docs_v1`、`nq_study_folders_v1`），所有增删改查功能立即可用。
  - **云端同步模式**：在 Supabase SQL Editor 中执行 `supabase/workspace.sql`（创建 `site_projects`、`site_bookmarks`、`study_docs` 三张表并复用 `private.is_fitness_owner()` RLS 策略）后，页面自动切换为云端模式（访客只读，站长登录后可跨端写入，空表时支持一键导入默认示例数据）。
- **外链预留**：`src/docs/data.ts` 顶部保留 `EXTERNAL_DOCS_URL`，若后续有外部飞书知识库链接可直接填入并在顶部显示直达入口。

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
5. **Git 迭代与分支实操教学**：当前所有新功能与极简改版代码均留在工作区（尚未提交，由站长亲手操作 Git 分支流程：新建功能分支 → 提交 → 合并回 `main` → 推送远程）。

---

## 6. 待办与后续优化建议（供后续对话选用）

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
