-- ============================================================================
-- nicknameQAQ 个人网站 · 全站数据库初始化与初始数据脚本（幂等可重复执行）
-- 在 Supabase SQL Editor 中整段粘贴运行即可：
--   1) 兼容已执行过 supabase/fitness.sql 的项目，不会覆盖已有管理员 UUID 或数据；
--   2) 所有业务表对访客公开只读（SELECT），仅 fitness_admin 中的站长账号可写入；
--   3) 作品集、收藏夹、学习文档若为空表，会自动写入初始数据。
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 01. 管理员与权限校验函数
-- ----------------------------------------------------------------------------
create schema if not exists private;

create table if not exists public.fitness_admin (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.fitness_admin enable row level security;
revoke all on public.fitness_admin from anon, authenticated;

create or replace function private.is_fitness_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.fitness_admin
    where user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_fitness_owner() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_fitness_owner() to authenticated;

-- ----------------------------------------------------------------------------
-- 02. 健身计划与打卡表（fitness_plans / fitness_records）
-- ----------------------------------------------------------------------------
create table if not exists public.fitness_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  exercises jsonb not null check (jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.fitness_records (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.fitness_plans(id) on delete set null,
  plan_name text not null check (char_length(trim(plan_name)) between 1 and 80),
  exercises jsonb not null check (jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) > 0),
  trained_on date not null,
  created_at timestamptz not null default now()
);

create index if not exists fitness_records_created_at_idx on public.fitness_records (created_at desc);
create index if not exists fitness_records_trained_on_idx on public.fitness_records (trained_on);

alter table public.fitness_plans enable row level security;
alter table public.fitness_records enable row level security;

revoke all on public.fitness_plans, public.fitness_records from anon, authenticated;
grant select on public.fitness_plans, public.fitness_records to anon, authenticated;
grant insert, update, delete on public.fitness_plans to authenticated;
grant insert, delete on public.fitness_records to authenticated;

drop policy if exists "fitness plans public read" on public.fitness_plans;
create policy "fitness plans public read" on public.fitness_plans
  for select to anon, authenticated using (true);
drop policy if exists "fitness plans owner insert" on public.fitness_plans;
create policy "fitness plans owner insert" on public.fitness_plans
  for insert to authenticated with check ((select private.is_fitness_owner()));
drop policy if exists "fitness plans owner update" on public.fitness_plans;
create policy "fitness plans owner update" on public.fitness_plans
  for update to authenticated using ((select private.is_fitness_owner())) with check ((select private.is_fitness_owner()));
drop policy if exists "fitness plans owner delete" on public.fitness_plans;
create policy "fitness plans owner delete" on public.fitness_plans
  for delete to authenticated using ((select private.is_fitness_owner()));

drop policy if exists "fitness records public read" on public.fitness_records;
create policy "fitness records public read" on public.fitness_records
  for select to anon, authenticated using (true);
drop policy if exists "fitness records owner insert" on public.fitness_records;
create policy "fitness records owner insert" on public.fitness_records
  for insert to authenticated
  with check ((select private.is_fitness_owner()) and trained_on = (now() at time zone 'Asia/Shanghai')::date);
drop policy if exists "fitness records owner delete" on public.fitness_records;
create policy "fitness records owner delete" on public.fitness_records
  for delete to authenticated using ((select private.is_fitness_owner()));

-- ----------------------------------------------------------------------------
-- 03. GitHub 作品集精选表（site_projects）
-- ----------------------------------------------------------------------------
create table if not exists public.site_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 120),
  subtitle text not null default '',
  kind text not null check (kind in ('project', 'contribution', 'experiment')),
  status text not null default '持续迭代中',
  summary text not null default '',
  highlights jsonb not null default '[]'::jsonb check (jsonb_typeof(highlights) = 'array'),
  stack jsonb not null default '[]'::jsonb check (jsonb_typeof(stack) = 'array'),
  repo_url text not null,
  demo_url text,
  year text not null default '2026',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists site_projects_sort_idx on public.site_projects (sort_order asc, created_at desc);
alter table public.site_projects enable row level security;

revoke all on public.site_projects from anon, authenticated;
grant select on public.site_projects to anon, authenticated;
grant insert, update, delete on public.site_projects to authenticated;

drop policy if exists "site projects public read" on public.site_projects;
create policy "site projects public read" on public.site_projects
  for select to anon, authenticated using (true);
drop policy if exists "site projects owner insert" on public.site_projects;
create policy "site projects owner insert" on public.site_projects
  for insert to authenticated with check ((select private.is_fitness_owner()));
drop policy if exists "site projects owner update" on public.site_projects;
create policy "site projects owner update" on public.site_projects
  for update to authenticated using ((select private.is_fitness_owner())) with check ((select private.is_fitness_owner()));
drop policy if exists "site projects owner delete" on public.site_projects;
create policy "site projects owner delete" on public.site_projects
  for delete to authenticated using ((select private.is_fitness_owner()));

-- ----------------------------------------------------------------------------
-- 04. 常用网站收藏夹表（site_bookmarks）
-- ----------------------------------------------------------------------------
create table if not exists public.site_bookmarks (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  url text not null,
  description text not null default '',
  category text not null check (category in ('dev', 'ai', 'study', 'design', 'campus')),
  tags jsonb not null default '[]'::jsonb check (jsonb_typeof(tags) = 'array'),
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists site_bookmarks_created_idx on public.site_bookmarks (pinned desc, created_at desc);
alter table public.site_bookmarks enable row level security;

revoke all on public.site_bookmarks from anon, authenticated;
grant select on public.site_bookmarks to anon, authenticated;
grant insert, update, delete on public.site_bookmarks to authenticated;

drop policy if exists "site bookmarks public read" on public.site_bookmarks;
create policy "site bookmarks public read" on public.site_bookmarks
  for select to anon, authenticated using (true);
drop policy if exists "site bookmarks owner insert" on public.site_bookmarks;
create policy "site bookmarks owner insert" on public.site_bookmarks
  for insert to authenticated with check ((select private.is_fitness_owner()));
drop policy if exists "site bookmarks owner update" on public.site_bookmarks;
create policy "site bookmarks owner update" on public.site_bookmarks
  for update to authenticated using ((select private.is_fitness_owner())) with check ((select private.is_fitness_owner()));
drop policy if exists "site bookmarks owner delete" on public.site_bookmarks;
create policy "site bookmarks owner delete" on public.site_bookmarks
  for delete to authenticated using ((select private.is_fitness_owner()));

-- ----------------------------------------------------------------------------
-- 05. 学习文档知识库表（study_docs）
-- ----------------------------------------------------------------------------
create table if not exists public.study_docs (
  id uuid primary key default gen_random_uuid(),
  folder text not null check (char_length(trim(folder)) between 1 and 60),
  title text not null check (char_length(trim(title)) between 1 and 140),
  content text not null default '',
  tags jsonb not null default '[]'::jsonb check (jsonb_typeof(tags) = 'array'),
  starred boolean not null default false,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists study_docs_updated_idx on public.study_docs (starred desc, updated_at desc);
alter table public.study_docs enable row level security;

revoke all on public.study_docs from anon, authenticated;
grant select on public.study_docs to anon, authenticated;
grant insert, update, delete on public.study_docs to authenticated;

drop policy if exists "study docs public read" on public.study_docs;
create policy "study docs public read" on public.study_docs
  for select to anon, authenticated using (true);
drop policy if exists "study docs owner insert" on public.study_docs;
create policy "study docs owner insert" on public.study_docs
  for insert to authenticated with check ((select private.is_fitness_owner()));
drop policy if exists "study docs owner update" on public.study_docs;
create policy "study docs owner update" on public.study_docs
  for update to authenticated using ((select private.is_fitness_owner())) with check ((select private.is_fitness_owner()));
drop policy if exists "study docs owner delete" on public.study_docs;
create policy "study docs owner delete" on public.study_docs
  for delete to authenticated using ((select private.is_fitness_owner()));

-- ----------------------------------------------------------------------------
-- 06. GitHub 公开仓库定时快照表（github_snapshot）
-- 由 GitHub Actions（.github/workflows/sync-github.yml）定时同步写入，
-- 前端直接读取本表，避免浏览器直连 GitHub API 触发 60 次/小时限流。
-- ----------------------------------------------------------------------------
create table if not exists public.github_snapshot (
  username text primary key,
  profile jsonb not null default '{}'::jsonb,
  repos jsonb not null default '[]'::jsonb check (jsonb_typeof(repos) = 'array'),
  synced_at timestamptz not null default now()
);

alter table public.github_snapshot enable row level security;

revoke all on public.github_snapshot from anon, authenticated;
grant select on public.github_snapshot to anon, authenticated;
grant insert, update on public.github_snapshot to authenticated;
grant select, insert, update on public.github_snapshot to service_role;

drop policy if exists "github snapshot public read" on public.github_snapshot;
create policy "github snapshot public read" on public.github_snapshot
  for select to anon, authenticated using (true);
drop policy if exists "github snapshot owner insert" on public.github_snapshot;
create policy "github snapshot owner insert" on public.github_snapshot
  for insert to authenticated with check ((select private.is_fitness_owner()));
drop policy if exists "github snapshot owner update" on public.github_snapshot;
create policy "github snapshot owner update" on public.github_snapshot
  for update to authenticated using ((select private.is_fitness_owner())) with check ((select private.is_fitness_owner()));

-- ----------------------------------------------------------------------------
-- 07. 初始业务数据（仅当对应表为空时写入，重复执行不会产生重复记录）
-- ----------------------------------------------------------------------------

-- 6.1 作品集精选初始数据
insert into public.site_projects (title, subtitle, kind, status, summary, highlights, stack, repo_url, demo_url, year, sort_order)
select v.title, v.subtitle, v.kind, v.status, v.summary, v.highlights, v.stack, v.repo_url, v.demo_url, v.year, v.sort_order
from (
  values
    (
      'nicknameQAQ 个人空间',
      'EDITORIAL PERSONAL WEBSITE',
      'project',
      '持续迭代中',
      '基于 React、TypeScript 与 Vite 构建的个人主页，内置健身打卡、周课表、作品集、常用网站收藏夹与学习文档知识库。',
      '["健身与内容模块接入 Supabase Auth + RLS 权限隔离", "课表支持按周定位、网格/列表自适应视图切换", "融合 FuzzyText、DecayCard、GradientWaves 交互动效"]'::jsonb,
      '["React 19", "TypeScript", "Vite", "Supabase", "OGL"]'::jsonb,
      'https://github.com/nicknameQAQ',
      '#/',
      '2026',
      0
    ),
    (
      'Codex-Dream-Skin · PR #513',
      'OPEN SOURCE CONTRIBUTION',
      'contribution',
      '已提交贡献',
      '参与开源项目 Fei-Away/Codex-Dream-Skin 的问题排查与修复：定位 Windows Microsoft Store 构建版本中的共享可执行文件清单兼容问题，提交修复方案与回归测试。',
      '["定位新版 Windows Store 分发包路径与清单识别异常", "编写最小化修复逻辑并补全回归测试用例"]'::jsonb,
      '["Windows", "Open Source", "Testing"]'::jsonb,
      'https://github.com/Fei-Away/Codex-Dream-Skin',
      null,
      '2026',
      1
    )
) as v(title, subtitle, kind, status, summary, highlights, stack, repo_url, demo_url, year, sort_order)
where not exists (select 1 from public.site_projects);

-- 6.2 常用网站收藏夹初始数据
insert into public.site_bookmarks (name, url, description, category, tags, pinned)
select v.name, v.url, v.description, v.category, v.tags, v.pinned
from (
  values
    ('GitHub', 'https://github.com/nicknameQAQ', '代码托管、开源协作与日常提交记录的主阵地。', 'dev', '["Git", "开源"]'::jsonb, true),
    ('MDN Web Docs', 'https://developer.mozilla.org/zh-CN/', 'HTML / CSS / JavaScript 权威查询手册，写前端必备。', 'dev', '["文档", "前端"]'::jsonb, false),
    ('Supabase', 'https://supabase.com/dashboard', '开源 Postgres 数据库与鉴权服务，本站数据后端。', 'dev', '["数据库", "Auth"]'::jsonb, false),
    ('Vercel', 'https://vercel.com/', '前端项目自动化部署与预览托管平台。', 'dev', '["部署", "托管"]'::jsonb, false),
    ('ChatGPT', 'https://chatgpt.com/', '日常问答、查错与头脑风暴的 AI 助手。', 'ai', '["对话", "编程"]'::jsonb, true),
    ('DeepSeek', 'https://chat.deepseek.com/', '中文推理与代码辅助表现极佳的国产大模型。', 'ai', '["推理", "中文"]'::jsonb, false),
    ('Kimi', 'https://kimi.moonshot.cn/', '长文本 PDF、论文和资料速读总结工具。', 'ai', '["阅读", "论文"]'::jsonb, false),
    ('力扣 LeetCode', 'https://leetcode.cn/', '数据结构与算法每日一题和面试题库。', 'study', '["算法", "刷题"]'::jsonb, true),
    ('Bilibili', 'https://www.bilibili.com/', '网课教程、计算机基础视频和下饭日常。', 'study', '["视频", "网课"]'::jsonb, false),
    ('Hello 算法', 'https://www.hello-algo.com/', '动画图解数据结构与算法，复习课程概念非常清晰。', 'study', '["图解", "开源书"]'::jsonb, false),
    ('React Bits', 'https://reactbits.dev/', '高质感开源 React 动效组件库，本站多个动效的灵感来源。', 'design', '["组件", "动效"]'::jsonb, true),
    ('Figma', 'https://www.figma.com/', '界面排版草图、配图与视觉灵感整理工具。', 'design', '["UI", "原型"]'::jsonb, false),
    ('HUE 教务系统', 'https://jwxt.hue.edu.cn/jsxsd/framework/xsMain.jsp', '查课表、选课、考试安排与成绩查询直达入口。', 'campus', '["教务", "课表"]'::jsonb, true)
) as v(name, url, description, category, tags, pinned)
where not exists (select 1 from public.site_bookmarks);

-- 6.3 学习文档初始数据
insert into public.study_docs (folder, title, content, tags, starred)
select v.folder, v.title, v.content, v.tags, v.starred
from (
  values
    (
      '课程笔记',
      '使用指南 · 个人学习知识库',
      E'> [!TIP] 个人学习知识库已接入云端\n> 支持按目录归档文档、星标置顶、全文搜索、左右分屏 Markdown 写作、右侧实时大纲以及可勾选的任务清单。\n\n## 核心功能\n\n- [x] 左侧目录树：按文件夹分类、新建目录与实时搜索\n- [x] 快捷块工具栏：插入标题、提示块、代码块、表格与待办\n- [x] 导入 / 导出 `.md` 文件\n- [x] 右上角站长登录后全站跨端云同步',
      '["指南", "知识库"]'::jsonb,
      true
    ),
    (
      '课程笔记',
      '计算机网络 · TCP 三次握手与拥塞控制',
      E'> [!IMPORTANT] 期末高频考点\n> 区分 **流量控制（接收窗口 rwnd）** 与 **拥塞控制（拥塞窗口 cwnd）**，发送窗口 `swnd = min(rwnd, cwnd)`。\n\n## 三次握手核心状态\n\n1. 客户端发送 `SYN=1, seq=x`，进入 `SYN-SENT`\n2. 服务端回复 `SYN=1, ACK=1, seq=y, ack=x+1`，进入 `SYN-RCVD`\n3. 客户端回复 `ACK=1, seq=x+1, ack=y+1`，双方进入 `ESTABLISHED`\n\n## 拥塞控制四阶段\n\n- **慢开始**：`cwnd` 每轮 RTT 指数翻倍，直到 `ssthresh`\n- **拥塞避免**：超过阈值后每轮 RTT 线性 `+1`\n- **快重传**：连续收到 3 个重复 ACK 立即重传丢失报文\n- **快恢复**：`ssthresh = cwnd / 2`，`cwnd = ssthresh`\n\n## 复习清单\n\n- [ ] 用 Wireshark 抓取一次完整的 HTTP/TCP 连接\n- [ ] 整理四次挥手 `TIME-WAIT` 为什么等待 `2MSL`',
      '["计网", "期末复习"]'::jsonb,
      false
    ),
    (
      '算法与刷题',
      '二分查找 & 滑动窗口常用模板',
      E'> [!NOTE] 统一闭区间写法\n> 牢记循环条件 `left <= right` 与边界收缩 `mid ± 1`，基本不会写死循环。\n\n## 左边界二分模板\n\n```ts\nfunction lowerBound(nums: number[], target: number): number {\n  let left = 0\n  let right = nums.length - 1\n  while (left <= right) {\n    const mid = left + ((right - left) >> 1)\n    if (nums[mid] >= target) right = mid - 1\n    else left = mid + 1\n  }\n  return left\n}\n```\n\n## 刷题打卡\n\n- [x] LeetCode 34 · 排序数组中查找元素位置\n- [x] LeetCode 3 · 无重复字符的最长子串\n- [ ] LeetCode 76 · 最小覆盖子串',
      '["算法", "模板", "LeetCode"]'::jsonb,
      true
    ),
    (
      '全栈开发',
      'Supabase RLS 权限隔离备忘',
      E'> [!WARNING] 安全红线\n> 永远不要把 `service_role` / `secret` 密钥写进前端 `VITE_` 环境变量。\n\n## 本站权限策略\n\n1. 所有公开表开启 `ENABLE ROW LEVEL SECURITY`\n2. `anon, authenticated` 仅授予 `SELECT`\n3. 写入策略统一调用 `private.is_fitness_owner()` 验证 `auth.uid()`',
      '["Supabase", "SQL", "全栈"]'::jsonb,
      false
    )
) as v(folder, title, content, tags, starred)
where not exists (select 1 from public.study_docs);
