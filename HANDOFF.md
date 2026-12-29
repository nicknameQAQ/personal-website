# 项目交接文档（HANDOFF）

> **协作约定**：**每次对话结束时必须更新本文件**（补充变更日志、最新页面状态、未完成事项与已知问题），确保后续任意一次新会话都能快速接手。
>
> **最近核查日期**：2026-12-29 13:20（UTC+8）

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
| `#/fitness` | 健身计划 | `src/fitness/FitnessPage.tsx`, `data.ts`, `fitness.css` | 原版视觉：Supabase 站长鉴权、训练计划编辑、动作快选与详情、逐组打卡、按月训练日历、历史日志 |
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

### 2026-12-29 健身板块实战体验优化与同步发布

- **负荷信息全链路透出**：在 `src/fitness/data.ts` 新增 `formatExerciseLoad()`，将已填写的「次数/时长」与「负重」直接展示在训练计划卡片、开始训练动作头与历史打卡日志中（未填时保持原有 `X 组`）。
- **训练流程增强**：
  - 训练计划卡片新增「开始训练 →」快捷按钮，一键切到训练页并选中该计划；
  - 当天勾选进度与选中计划自动暂存 `localStorage`（按北京时间日期校验，跨天自动重置，提交或手动清空后清除），防止健身房切屏误丢；
  - 新增组间休息倒计时条（默认 60s / 90s / 120s 记忆，勾完一组自动计时，支持暂停/继续、`+15s`、重置与关闭，基于时间戳计算防切后台失准）。
- **训练日历互动与统计升级**：日历中已训练日期改为可点击按钮，支持按日期筛选下方训练日志与「查看全部」复位；新增「本月」快捷返回按钮与「本月天数」统计。
- **编辑器与弹窗细节打磨**：修复组数输入框清空时跳 `0` 卡手问题；修改预设动作名若仍包含原名（如加括号备注）时保留动图关联；动作详情弹窗新增素材加载占位状态；窗口聚焦刷新增加 30 秒冷却，成功提示 4 秒后自动收起。
- **构建与同步**：与此前本地的 `src/lib/AuthContext.tsx`（登录错误提示增强）及 `supabase/database.sql`（`service_role` 授权补充）一并通过 `npm run build` 验证并提交至 `main`，推送 GitHub 触发 Cloudflare Pages 自动部署。
- **全量切换 `exercises-dataset-zh` 动图**：将 `E:\quanzhan\exercises-dataset-zh-main\videos\` 中对应的全部 21 张动作 GIF（总计 1.91 MB）复制到 `public/fitness/<presetId>.gif`（替换原有 4 张 Wikimedia Commons GIF 并补齐其余 17 个动作），移除 `vite.config.ts` / `vite-env.d.ts` 中的本机预览扫描逻辑，开发与生产环境统一直接加载全部 21 张演示图。

### 2026-12-28 健身动作快选与详情（本地）

- 计划编辑器可按 7 个部位快选 21 个动作，自动填入动作名、目标肌群和动作要领，也可手动填写。次数或时长、负重和演示素材地址可选。
- 训练计划和开始训练页都可打开动作详情。已有计划和打卡兼容原有字段，打卡沿用计划快照，历史日志继续以文字展示。新增字段保存在现有 `exercises` JSON 中。
- 内置动作收录在 `src/fitness/exercisePresets.ts`。获得公开发布授权后，可将演示素材放入 `public/fitness/`，设置预设的 `demo`，记录本地文件地址、作者、原文件和许可。详情弹窗打开时加载素材。
- TypeScript 类型检查和生产构建通过。Chrome 使用模拟后台验证了旧计划与历史、站长新建计划、素材地址校验、详情弹窗和训练打卡。公网当前仍使用已发布版本。
- 修复内网 HTTP 打开健身页时，新建计划与添加动作依赖 `crypto.randomUUID()` 导致失败的问题。两处共用 `crypto.getRandomValues()` 生成动作 ID，编辑器打开后显示在列表上方并滚动到可见位置。已在 457 像素宽的 HTTP 预览中复测新建、添加动作和保存。
- 21 个预设已逐项对应到 [`Devillmy/exercises-dataset-zh` 的数据条目](https://github.com/Devillmy/exercises-dataset-zh/blob/c335dbc6c9f21d70e585ebffec2481496c059b92/data/exercises.json)，详情提供「在原仓库查看演示」，全部链接对应的文件均已验证。Gym visual 原素材依据仓库 NOTICE 单独授权，站内使用的 GIF 来自 Wikimedia Commons。杠铃平板卧推、俯卧撑、引体向上和哑铃弯举已有本地演示，详情显示逐项作者、来源与许可。编辑计划时可在快选旁预览，无需先保存。
- 本机开发预览安装了同一提交的 21 张 Gym visual GIF，原文件置于 Git 忽略的 `fitness-media.local/`。开发服务识别存在的文件，打开详情时显示并标注原作者。已逐个验证内网 HTTP 加载，生产构建只包含四张 Wikimedia Commons GIF。

### 2026-12-27 线上复核

- [主站](https://wxj666.cc.cd/)和 [Cloudflare Pages 备用地址](https://personal-website-4pg.pages.dev/)均返回 HTTP 200，加载同一前端构建。GitHub `main` 为 `a33ff6b`，该提交的 Cloudflare Pages 构建检查成功。
- 用 Chrome 实测首页、健身页、课表、作品集、收藏夹、学习文档以及导航栏登录弹窗均能打开。站长账号的实际登录和写入仍待验证。
- Supabase 状态为 `ACTIVE_HEALTHY`，访客可以读取健身计划 1 份、打卡 2 条、精选项目 2 个、收藏 13 条、学习文档 4 篇，以及包含 9 个公开仓库的 GitHub 快照。线上 `service_role` 已具有快照读写权限。
- GitHub Actions 定时同步已连续成功，最新一次在 12 月 26 日 21:10（北京时间）写入快照。[同步记录](https://github.com/nicknameQAQ/personal-website/actions/runs/51952394959)
- 本地 `src/lib/AuthContext.tsx` 的登录错误提示和异常处理改动尚未提交，线上构建仍使用原登录提示。`supabase/database.sql` 的快照授权补充也尚未提交，云端权限已核对。当前工作区通过了 TypeScript 类型检查、Vite 生产构建和同步脚本语法检查。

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
   - 在 `supabase/database.sql` 中新增 `public.github_snapshot` 快照表及 RLS 策略（含 `grant select, insert, update on public.github_snapshot to service_role;` 以兼容服务端密钥写入）；
   - 新增 `scripts/sync-github.mjs`（Node 20+ 原生 `fetch`，兼容新版 `sb_secret_` 与旧版 JWT 密钥）和 `.github/workflows/sync-github.yml`（每 6 小时自动同步 + 支持手动触发）；
   - 改造 `src/projects/ProjectsPage.tsx` 改为读取 Supabase `github_snapshot`（访客不再直连 `api.github.com`，彻底消除 60 次/小时限流；站长登录后可选手动触发同步），通过 `node --check` 与 `npm run build` 验证；
   - 将 `feat/v2-minimal-workspace` 合并到 `main` 并推送至 `origin/main`（同时推送原版备份标签 `v1-original-backup`），清理已合并临时分支；
   - 站长已完成 Supabase 建表、GitHub Actions Secrets 配置与首次同步验证，定时同步已正式跑通。
8. **登录异常处理增强 & 排查**：
   - 优化 `src/lib/AuthContext.tsx`：补充 `try/finally` 防止网络报错导致按钮卡在“登录中…”，将常见 Supabase 登录错误翻译为明确中文提示；
   - 站长反馈登录报 `Invalid login credentials`（已核对 `auth.users` 中用户 ID 与 `.env.local` 一致且已确认邮箱，正在通过 SQL 重置密码验证登录）。
8. **前端去冗余文案清理（仅前端样式与文案）**：
   - 移除健身页（`FitnessPage.tsx`）、课表页（`SchedulePage.tsx`）和首页目录区/5 张卡片（`App.tsx`）中多余的装饰性引导小字，课表列表无课提示精简为「无课程」；
   - 同步微调 `fitness.css` / `schedule.css` 标题底部间距，通过 `npm run build` 验证。

---

## 6. 待办与后续优化建议（供后续对话选用）

- **云端配置状态（已完成）**：
  - [x] Supabase SQL Editor 已执行 `supabase/database.sql` 并补齐 `service_role` 对 `github_snapshot` 的写入授权；
  - [x] GitHub Actions Secrets（`SUPABASE_URL`、`SUPABASE_SECRET_KEY`）已配置且首次手动触发同步成功，后续每 6 小时自动更新。
- **安全加固建议（2026-12-21 安全体检）**：
  - 登录防护：Supabase 自带服务端 Rate Limit（不能无限试错），但建议开启 **MFA（TOTP 双重验证）** 并在 Supabase Attack Protection 开启 **CAPTCHA（如 Cloudflare Turnstile）**，同时更换独立强密码；
  - 链接协议校验：给 `ProjectsPage` / `BookmarksPage` 的外链渲染及数据库 `url` 字段补充 `https?://` 协议白名单校验（`markdown.tsx` 已具备）；
  - 隐私评估：`src/schedule/data.ts` 公开暴露了学校、教室与每周实时行踪，公网大范围传播前可考虑脱敏或改为登录后可见；
  - 部署安全头：上线时配置 `X-Frame-Options`、`X-Content-Type-Options`、`Referrer-Policy` 与 CSP。
- **需求细化（由站长后续确认）**：
  - 按实际需求补充个人真实 GitHub 精选项目、常用网站列表和学习文档；
  - 用站长账号复测线上登录和编辑，再确认是否发布本地的登录错误处理改动；
  - 课表页是否需要参照健身/文档页升级为在线可编辑（写入 Supabase）。
- **健身需求复核**：现有流程为编辑训练计划、逐组勾选、提交当天打卡、按月查看记录。README 的第一版权限表允许站长新增和删除打卡，后面的日历描述提到修改打卡。当前实现允许当天新增和删除打卡，是否支持修改历史打卡仍待确认。
- **性能优化储备（此前体检发现，待站长需要时再做）**：
  - `public/portrait.png` 当前 1.50 MB，可转 WebP 压缩至 ~100 KB；
  - `index.html` 的 Google Fonts 在国内可能阻塞 `FuzzyText` 渲染，建议英文字体本地自托管、中文走系统字体栈；
  - `FuzzyText` 与 `DecayCard` 在滚出视口/后台标签页时增加 `IntersectionObserver` 暂停，且 `DecayCard` 可去 `gsap` 依赖缩小首屏包体积；
  - 补全 SVG Favicon 与社交分享 Open Graph 标签。
