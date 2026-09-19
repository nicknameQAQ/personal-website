# nicknameQAQ 个人网站

基于 React、TypeScript 和 Vite 的个人网站，包含首页、健身计划与打卡、按周查看的课表，以及 GitHub 和 HUE 教务系统入口。

## 本地运行

```bash
npm install
npm run dev
```

打开终端显示的本地地址。构建生产版本：

```bash
npm run build
```

站内页面使用 `#/fitness`、`#/schedule` 导航，刷新后仍会停留在对应页面。外部链接定义在 `src/App.tsx` 顶部，人物图片位于 `public/portrait.png`，后续可直接替换。

## 课表数据

课表位于 `src/schedule/data.ts`，目前根据 2026—2027 学年第一学期截图录入；第 1 周周一为 2026 年 8 月 31 日，共 18 周。网站按当前日期定位本周，也可切换任意周。课程详情展示老师、地点和上课周次。当前版本只读，换课表时可替换该数据文件并重新构建；导入与在线编辑功能留待后续实现。

## 配置健身数据

健身页面使用 Supabase 的登录与数据库。未配置时网站仍可运行，但健身数据不能读取或编辑。

1. 新建 Supabase 项目，在 **SQL Editor** 执行 [`supabase/fitness.sql`](supabase/fitness.sql)。脚本只建表和权限，不会创建或开放管理员账户。
2. 在 **Authentication → Users → Add user → Create new user** 直接为自己的邮箱设置强密码；若界面提供邮箱确认选项，完成确认。复制该用户的 UUID。在 **Authentication → Sign In / Providers** 中关闭 **Allow new users to sign up**（可展开 **Email** 查找），并关闭 **Allow anonymous sign-ins**。保持 Email 登录开启，不要在网站中提供注册入口。当前登录页使用邮箱和密码，因此请不要选需要另行设置密码的邀请流程。
3. 在 SQL Editor 单独执行下面的语句，将 UUID 改成自己的。`fitness_admin` 应仅有这一个账户：

   ```sql
   insert into public.fitness_admin (user_id) values ('你的账户 UUID');
   ```

4. 复制 `.env.example` 为 `.env.local`，填入项目 URL、**publishable key** 和同一个 UUID。部署时在托管平台配置这三个 `VITE_` 环境变量，再重新构建。UUID 用于前端显示编辑入口；真正的写入权限由数据库规则判定。
5. 登录健身页面后即可编辑计划和打卡。数据库只允许 `fitness_admin` 中的站长账户写入；当前使用邮箱和密码登录，暂不要求双重验证。请为站长账户设置强密码，之后可再启用双重验证。

请勿将 Supabase `secret` / `service_role` 密钥写入 `.env.local` 的 `VITE_` 变量或前端文件。`.env.local` 已被 `.gitignore` 排除。计划和打卡记录对所有访客可读；计划只有站长能编辑，打卡只有站长能提交或删除。

健身计划可包含多份独立计划；每份计划记录动作名称、组数和顺序。训练时逐组勾选，所有组完成后才能提交，当天日期以北京时间计算。未提交勾选不会跨页面保存。历史打卡存储训练时的计划快照，之后修改或删除计划不会改变旧记录。同一天可提交多次。

首页人物可点击：前五次会显示互动提示，第六次跳转到设定的 Bilibili 视频。提示文案与视频地址也在 `src/App.tsx` 顶部调整。

深色入口区使用 [React Bits GradientWaves](https://reactbits.dev/backgrounds/gradient-waves) 的 JS-CSS 版本，源码位于 `src/GradientWaves.jsx` 和 `src/GradientWaves.css`，依赖 `ogl`。组件参数在 `src/App.tsx` 的入口区设置。

首页刊头使用 [React Bits FuzzyText](https://reactbits.dev/text-animations/fuzzy-text)，三个入口卡片使用 [React Bits BorderGlow](https://reactbits.dev/components/border-glow)。组件源码分别位于 `src/FuzzyText.jsx`、`src/BorderGlow.jsx` 和 `src/BorderGlow.css`，无需额外依赖；展示参数在 `src/App.tsx` 中设置。

首页人物图片使用 [React Bits DecayCard](https://reactbits.dev/components/decay-card) 的 JS-CSS 版本，移动鼠标时出现扭曲动画。源码位于 `src/DecayCard.jsx` 和 `src/DecayCard.css`，依赖 `gsap`。系统开启减少动态效果时显示静态图片；原有点击提示与 Bilibili 彩蛋仍可使用。

## 后续功能需求与访问规则

以下是产品需求。健身板块已实现第一版；课表目前提供只读的每周网格和列表视图。

### 账户与数据

- 网站只有站长一个可登录账户，不开放访客注册。站长在手机和电脑上登录同一账户，编辑结果与打卡记录要同步。
- 健身计划、打卡记录和课表都需要持久化存储；修改这些内容后，页面从存储的数据读取更新，无需重新构建和部署网站。
- 可继续将前端部署为静态网站，登录和数据存储使用提供服务端鉴权的服务。具体服务与数据结构留待实现时确定。

### 页面可见性与编辑权限

| 内容 | 未登录访客 | 站长登录后 |
| --- | --- | --- |
| 健身计划 | 可查看 | 可查看、添加、修改、删除 |
| 健身打卡记录 | 可查看 | 可查看、添加、删除（第一版提交后不编辑内容） |
| 课表 | 可查看 | 可查看、添加、修改、删除 |

- 健身页面展示计划与公开打卡记录，并附有按月展示的日期图；图中列出该月的具体日期。
- 已打卡训练的日期使用一种颜色，过去及当天没有训练打卡记录的日期使用另一种颜色，并提供颜色图例，直观对比已练和未练的日期；未来日期不计入未练。
- 日期图根据站长账户保存的打卡记录生成；站长新增、修改或删除打卡后，对应日期的颜色随数据更新。不在日期格内显示“未打卡”字样。

### 安全要求

- 健身计划、打卡记录和课表均允许所有访客读取；只有站长账户可以写入。
- 新增、修改、删除操作必须由服务端或数据库权限规则验证为站长的唯一账户。前端隐藏编辑按钮不能作为权限控制。
- 禁止公开注册；数据库管理员密钥、服务端密钥不得写进前端代码或提交到仓库。
- 站长账户应使用强密码；双重验证可在后续启用。
