import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { AuthProvider, useAuth } from './lib/AuthContext'
import GradientWaves from './GradientWaves'
import FuzzyText from './FuzzyText'
import BorderGlow from './BorderGlow'
import DecayCard from './DecayCard'

const FitnessPage = lazy(() => import('./fitness/FitnessPage'))
const SchedulePage = lazy(() => import('./schedule/SchedulePage'))
const ProjectsPage = lazy(() => import('./projects/ProjectsPage'))
const BookmarksPage = lazy(() => import('./bookmarks/BookmarksPage'))
const DocsPage = lazy(() => import('./docs/DocsPage'))

const GITHUB_URL = 'https://github.com/nicknameQAQ'
const BILIBILI_URL = 'https://www.bilibili.com/video/BV1GJ411x7h7/?spm_id_from=333.337.search-card.all.click&vd_source=576e958b1b41835af816e7211239f7ce'
const PORTRAIT_TIPS = [
  '咦，你戳到我啦！(｡•́︿•̀｡)',
  '又来？我的像素头发都要乱啦～',
  '好啦好啦，真的有感觉到！(*/ω＼*)',
  '再戳，我可要偷偷准备惊喜了喔。',
  '最后一次提醒：再戳就送你去看惊喜！',
]
const MASTHEAD_GRADIENT = Array.from({ length: 101 }, (_, index) => index < 72 ? '#111115' : '#625bff')
const BORDER_GLOW_PROPS = {
  edgeSensitivity: 30,
  glowColor: '258 92 77',
  backgroundColor: 'rgba(19, 17, 35, 0.64)',
  borderRadius: 28,
  glowRadius: 40,
  glowIntensity: 1.0,
  coneSpread: 25,
  animated: false,
  colors: ['#9188ff', '#c084fc', '#63c6f5'],
}

type Page = 'home' | 'fitness' | 'schedule' | 'projects' | 'bookmarks' | 'docs'

const PAGE_TITLES: Record<Page, string> = {
  home: '个人空间',
  fitness: '健身计划与打卡',
  schedule: '我的课表',
  projects: '作品集',
  bookmarks: '收藏夹',
  docs: '学习文档',
}

function getPage(): Page {
  const hash = window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '')
  if (hash === 'fitness' || hash === 'schedule' || hash === 'projects' || hash === 'bookmarks' || hash === 'docs') {
    return hash
  }
  return 'home'
}

function ArrowIcon({ diagonal = false }: { diagonal?: boolean }) {
  return diagonal ? (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M7 5h12v12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 12h17m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" /></svg>
  )
}

function PixelHand({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 48" xmlns="http://www.w3.org/2000/svg" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d="M13 1h8v3h-8zM10 4h3v23h-3zM21 4h3v14h-3zM24 15h4v-3h5v3h4v4h2v17h-3v5h-4v4H14v-3H9v-4H6v-4H3v-4H0v-7h3v-3h6v3h4V4h8v23h3V18h4v9h2V15h3v14h2V19h2v17h-3v5h-4v3H14v-3H9v-4H6v-4H3v-4H0v-3h3v-3h3v3h3v3h4V4h8V1h-8z" />
      <path fill="var(--pixel-cut, #ebe9e3)" d="M13 5h7v22h-3v4h-4zM24 18h3v13h-3zM30 16h2v15h-2zM35 20h2v11h-2zM4 29h3v3H4z" />
    </svg>
  )
}

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

function Header({ page, floating }: { page: Page; floating: boolean }) {
  const { isConfigured, userId, isOwner, authBusy, openLoginModal, signOut } = useAuth()

  return (
    <header className={`site-header${floating ? ' is-floating' : ''}`}>
      <div className="shell header-inner">
        <a className="brand" href="#/" onClick={page === 'home' ? scrollToTop : undefined} aria-label="nicknameQAQ 首页"><span className="brand-symbol">N<span>Q</span><i /></span><span>nicknameQAQ<span className="brand-dot">.</span></span></a>
        <nav className="main-nav" aria-label="主导航">
          <a className={page === 'home' ? 'active' : ''} href="#/" onClick={page === 'home' ? scrollToTop : undefined}>首页</a>
          <a className={page === 'fitness' ? 'active' : ''} href="#/fitness">健身计划</a>
          <a className={page === 'schedule' ? 'active' : ''} href="#/schedule">课表</a>
          <a className={page === 'projects' ? 'active' : ''} href="#/projects">作品集</a>
          <a className={page === 'bookmarks' ? 'active' : ''} href="#/bookmarks">收藏夹</a>
          <a className={page === 'docs' ? 'active' : ''} href="#/docs">文档</a>
        </nav>
        <div className="header-actions">
          <a className="header-external" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GITHUB <ArrowIcon diagonal /></a>
          {isConfigured && (
            userId ? (
              <button
                type="button"
                className={`header-auth${isOwner ? ' is-owner' : ''}`}
                onClick={() => void signOut()}
                disabled={authBusy}
                title={isOwner ? '站长已登录，点击退出' : '当前账号无站长权限，点击退出'}
              >
                <span className="header-auth-dot" aria-hidden="true" />
                {isOwner ? '退出' : '退出'}
              </button>
            ) : (
              <button type="button" className="header-auth" onClick={openLoginModal}>
                登录
              </button>
            )
          )}
        </div>
      </div>
    </header>
  )
}

function LoginModal() {
  const { loginModalOpen, closeLoginModal, signIn, authBusy, authError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (loginModalOpen && !dialog.open) dialog.showModal()
    if (!loginModalOpen && dialog.open) dialog.close()
  }, [loginModalOpen])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const ok = await signIn(email, password)
    if (ok) setPassword('')
  }

  return (
    <dialog
      ref={dialogRef}
      className="auth-dialog"
      onClose={closeLoginModal}
      onClick={event => {
        if (event.target === event.currentTarget) closeLoginModal()
      }}
      aria-label="站长登录"
    >
      <div className="auth-dialog-body">
        <div className="auth-dialog-top">
          <h2>站长登录</h2>
          <button type="button" onClick={closeLoginModal} aria-label="关闭登录弹窗">×</button>
        </div>
        {authError && <p className="auth-dialog-error" role="status">{authError}</p>}
        <form className="auth-dialog-form" onSubmit={handleSubmit}>
          <label>
            邮箱
            <input
              type="email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
              autoComplete="username"
            />
          </label>
          <label>
            密码
            <input
              type="password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          <button type="submit" className="auth-dialog-submit" disabled={authBusy}>
            {authBusy ? '登录中…' : '登录'}
          </button>
        </form>
      </div>
    </dialog>
  )
}

function Portrait() {
  const clicks = useRef(0)
  const portraitRef = useRef<HTMLDivElement>(null)
  const tipTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [tip, setTip] = useState('')
  const [reduceMotion, setReduceMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReduceMotion(preference.matches)
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => () => {
    if (tipTimer.current) clearTimeout(tipTimer.current)
  }, [])

  function handleClick() {
    clicks.current += 1
    if (clicks.current > 5) {
      window.location.assign(BILIBILI_URL)
      return
    }
    if (tipTimer.current) clearTimeout(tipTimer.current)
    setTip(PORTRAIT_TIPS[clicks.current - 1])
    tipTimer.current = setTimeout(() => setTip(''), 2800)
  }

  function handlePointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    if (reduceMotion) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2
    const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2
    const maxX = Math.min(48, Math.max(22, (window.innerWidth - bounds.width) / 2 - 16))
    portraitRef.current?.style.setProperty('--portrait-shift-x', `${x * maxX}px`)
    portraitRef.current?.style.setProperty('--portrait-shift-y', `${y * 30}px`)
    portraitRef.current?.style.setProperty('--portrait-tilt', `${x * 3}deg`)
  }

  function resetPointer() {
    portraitRef.current?.style.removeProperty('--portrait-shift-x')
    portraitRef.current?.style.removeProperty('--portrait-shift-y')
    portraitRef.current?.style.removeProperty('--portrait-tilt')
  }

  return (
    <div className="portrait-block" ref={portraitRef}>
      <div className="portrait-caption-top"><span>SUBJECT / NICKNAMEQAQ</span><span>FIG. 001</span></div>
      <button className="portrait-frame" type="button" onClick={handleClick} onPointerMove={handlePointerMove} onPointerLeave={resetPointer} aria-label="点击人物查看互动提示">
        <img src="/portrait.png" alt="" />
        {!reduceMotion && <span className="portrait-decay" aria-hidden="true"><DecayCard width={600} height={600} image="/portrait.png" maxDisplacement={480} /></span>}
        <span className="frame-handle handle-tl" /><span className="frame-handle handle-tr" />
        <span className="frame-handle handle-bl" /><span className="frame-handle handle-br" />
        <PixelHand className="portrait-cursor" />
      </button>
      <div className={`portrait-tip${tip ? ' is-shown' : ''}`} role="status" aria-live="polite">{tip}</div>
      <div className="portrait-caption-bottom"><span>ORIGINAL AVATAR / 2026</span><span>SELECTED ✓</span></div>
    </div>
  )
}

function scrollToDirectory() {
  document.getElementById('directory')?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

function scrollToStory() {
  document.getElementById('story')?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

function Home() {
  const [storyVisible, setStoryVisible] = useState(false)

  useEffect(() => {
    const story = document.getElementById('story')
    if (!story) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStoryVisible(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setStoryVisible(true)
        observer.disconnect()
      }
    }, { threshold: 0.16 })
    observer.observe(story)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <section className="cover" aria-label="人物封面">
        <div className="shell cover-inner">
          <div className="cover-meta"><span>PERSONAL JOURNAL</span><span>VOL. 001&nbsp; / &nbsp;2026</span><span>HUBEI, CN</span></div>
          <div className="cover-masthead" role="img" aria-label="NICKNAMEQAQ">
            <FuzzyText
              baseIntensity={0.2}
              hoverIntensity={0.5}
              enableHover={true}
              fontSize={200}
              fontWeight={400}
              fontFamily="'Anton', Impact, sans-serif"
              gradient={MASTHEAD_GRADIENT}
            >NICKNAMEQAQ</FuzzyText>
          </div>
          <div className="cover-rule"><span>一个关于日常的小站</span><span>PERSONAL SPACE / ONLINE</span></div>
          <div className="cover-stage">
            <Portrait />
          </div>
          <div className="cover-bottom"><span>NO. 001&nbsp; — &nbsp;PERSONAL EDITION</span><button type="button" onClick={scrollToStory}>SCROLL TO THE STORY ↓</button></div>
        </div>
      </section>

      <section className={`story-section${storyVisible ? ' is-visible' : ''}`} id="story" aria-labelledby="hero-title">
        <div className="shell story-inner">
          <PixelHand className="cover-hand" />
            <div className="cover-copy">
              <span className="section-label"><span className="label-square" /> THE STORY / 001</span>
              <h1 id="hero-title">你好，<br />我是 <em>nicknameQAQ</em><span className="heading-stop">.</span></h1>
              <p>一名大学生。这里是我给日常留出的版面：训练、课程，还有偶尔冒出来的代码灵感。</p>
              <button className="cover-cta" type="button" onClick={scrollToDirectory}>翻开我的日常 <ArrowIcon /></button>
              <div className="cover-side-note">EVERY DAY IS A NEW PAGE.</div>
            </div>
        </div>
      </section>

      <div className="marquee-band" aria-hidden="true"><div>MOVE <span>✦</span> STUDY <span>✦</span> BUILD <span>✦</span> MOVE <span>✦</span> STUDY <span>✦</span> BUILD <span>✦</span></div></div>

      <section className="directory" id="directory" aria-labelledby="directory-title">
        <div className="directory-waves" aria-hidden="true">
          <GradientWaves
            horizonColor="#5227FF"
            waveColor="#FF9FFC"
            crestColor="#FFFFFF"
            speed={0.4}
            amplitude={2.5}
            waveScale={0.6}
            waveRatio={0.9}
            swell={35}
            turbulence={20}
            tilt={1.11}
            zoom={1.0}
            height={5.5}
            fogDepth={15}
            detail="medium"
            brightness={1.0}
            opacity={1.0}
            mouseInteraction={true}
            parallaxStrength={0.5}
            grain={true}
            grainIntensity={0.05}
          />
        </div>
        <div className="shell directory-content">
          <div className="directory-heading"><div><span className="section-label"><span className="label-square" /> DIRECTORY / 005</span><h2 id="directory-title">THE <span>INDEX</span><i>.</i></h2></div></div>
          <div className="directory-grid">
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/fitness"><span className="card-index">01 / DAILY MOVE</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-giant">01</span><span className="card-graphic card-fitness" aria-hidden="true">↗</span><span className="card-info"><strong>健身计划<br />与打卡</strong><span>进入空间 <ArrowIcon /></span></span></a></BorderGlow>
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/schedule"><span className="card-index">02 / CLASS NOTES</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-giant">02</span><span className="card-graphic card-schedule" aria-hidden="true"><span>MON<br />TUE<br />WED</span></span><span className="card-info"><strong>我的课程<br />时间表</strong><span className="card-cta">查看课表 <ArrowIcon /></span></span></a></BorderGlow>
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/projects"><span className="card-index">03 / CODE &amp; WORKS</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-giant">03</span><span className="card-graphic card-github" aria-hidden="true">&lt;/&gt;</span><span className="card-info"><strong>GitHub<br />成果与项目</strong><span>浏览作品 <ArrowIcon /></span></span></a></BorderGlow>
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/bookmarks"><span className="card-index">04 / BOOKMARKS</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-giant">04</span><span className="card-graphic card-bookmarks" aria-hidden="true"><span>WWW<br />HUB</span></span><span className="card-info"><strong>常用网站<br />收藏夹</strong><span>打开收藏 <ArrowIcon /></span></span></a></BorderGlow>
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/docs"><span className="card-index">05 / STUDY DOCS</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-giant">05</span><span className="card-graphic card-docs" aria-hidden="true"><span>DOC<br />005</span></span><span className="card-info"><strong>学习文档<br />知识库</strong><span>进入空间 <ArrowIcon /></span></span></a></BorderGlow>
          </div>
        </div>
      </section>
      <section className="closing shell"><span>END OF PAGE / 001</span><p>生活正在编辑中。<br /><em>TO BE CONTINUED.</em></p><a href="#/">BACK TO TOP ↑</a></section>
    </>
  )
}

function Footer() {
  return <footer className="site-footer"><div className="shell footer-inner"><a className="footer-brand" href="#/">NICKNAMEQAQ<span>.</span></a><span>© {new Date().getFullYear()} / PERSONAL EDITION</span><a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GITHUB <ArrowIcon diagonal /></a></div></footer>
}

function App() {
  const [page, setPage] = useState<Page>(getPage)
  const [floating, setFloating] = useState(false)

  useEffect(() => {
    if (window.location.hash === '#directory') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/`)
      window.scrollTo(0, 0)
    }
    const onHashChange = () => setPage(getPage())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    document.title = `${PAGE_TITLES[page]} · nicknameQAQ`
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [page])

  useEffect(() => {
    if (page !== 'home') {
      setFloating(false)
      return
    }

    let frame = 0
    const update = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const story = document.getElementById('story')
        setFloating(Boolean(story && story.getBoundingClientRect().top <= 2))
      })
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [page])

  function renderPage() {
    switch (page) {
      case 'fitness':
        return <Suspense fallback={<div className="page-fallback" role="status"><div className="shell">加载中…</div></div>}><FitnessPage /></Suspense>
      case 'schedule':
        return <Suspense fallback={<div className="page-fallback" role="status"><div className="shell">加载中…</div></div>}><SchedulePage /></Suspense>
      case 'projects':
        return <Suspense fallback={<div className="page-fallback" role="status"><div className="shell">加载中…</div></div>}><ProjectsPage /></Suspense>
      case 'bookmarks':
        return <Suspense fallback={<div className="page-fallback" role="status"><div className="shell">加载中…</div></div>}><BookmarksPage /></Suspense>
      case 'docs':
        return <Suspense fallback={<div className="page-fallback" role="status"><div className="shell">加载中…</div></div>}><DocsPage /></Suspense>
      default:
        return <Home />
    }
  }

  return (
    <AuthProvider>
      <div className="site">
        <div className="header-slot"><Header page={page} floating={floating} /></div>
        <main id="main-content">{renderPage()}</main>
        <Footer />
        <LoginModal />
      </div>
    </AuthProvider>
  )
}

export default App
