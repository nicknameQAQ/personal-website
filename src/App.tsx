import { lazy, Suspense, useEffect, useRef, useState } from 'react'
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
const BILIBILI_URL = 'https://www.bilibili.com/video/BV1GJ411x7h7/'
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
  backgroundColor: 'rgba(19, 17, 35, 0.58)',
  borderRadius: 20,
  glowRadius: 32,
  glowIntensity: 0.85,
  coneSpread: 25,
  animated: false,
  colors: ['#9188ff', '#c084fc', '#63c6f5'],
}

type Page = 'home' | 'fitness' | 'schedule' | 'projects' | 'bookmarks' | 'docs'

const PAGE_TITLES: Record<Page, string> = {
  home: '个人空间',
  fitness: '健身',
  schedule: '课表',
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

function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}

function Header({ page, floating }: { page: Page; floating: boolean }) {
  return (
    <header className={`site-header${floating ? ' is-floating' : ''}`}>
      <div className="shell header-inner">
        <a className="brand" href="#/" onClick={page === 'home' ? scrollToTop : undefined} aria-label="nicknameQAQ 首页">
          <span className="brand-symbol">N<span>Q</span></span>
          <span>nicknameQAQ<span className="brand-dot">.</span></span>
        </a>
        <nav className="main-nav" aria-label="主导航">
          <a className={page === 'home' ? 'active' : ''} href="#/" onClick={page === 'home' ? scrollToTop : undefined}>首页</a>
          <a className={page === 'fitness' ? 'active' : ''} href="#/fitness">健身</a>
          <a className={page === 'schedule' ? 'active' : ''} href="#/schedule">课表</a>
          <a className={page === 'projects' ? 'active' : ''} href="#/projects">作品</a>
          <a className={page === 'bookmarks' ? 'active' : ''} href="#/bookmarks">收藏</a>
          <a className={page === 'docs' ? 'active' : ''} href="#/docs">文档</a>
        </nav>
        <a className="header-external" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GITHUB <ArrowIcon diagonal /></a>
      </div>
    </header>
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
      clicks.current = 0
      window.open(BILIBILI_URL, '_blank', 'noopener,noreferrer')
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
    const maxX = Math.min(36, Math.max(18, (window.innerWidth - bounds.width) / 2 - 16))
    portraitRef.current?.style.setProperty('--portrait-shift-x', `${x * maxX}px`)
    portraitRef.current?.style.setProperty('--portrait-shift-y', `${y * 22}px`)
    portraitRef.current?.style.setProperty('--portrait-tilt', `${x * 2.5}deg`)
  }

  function resetPointer() {
    portraitRef.current?.style.removeProperty('--portrait-shift-x')
    portraitRef.current?.style.removeProperty('--portrait-shift-y')
    portraitRef.current?.style.removeProperty('--portrait-tilt')
  }

  return (
    <div className="portrait-block" ref={portraitRef}>
      <button className="portrait-frame" type="button" onClick={handleClick} onPointerMove={handlePointerMove} onPointerLeave={resetPointer} aria-label="点击人物查看互动提示">
        <img src="/portrait.png" alt="" />
        {!reduceMotion && <span className="portrait-decay" aria-hidden="true"><DecayCard width={600} height={600} image="/portrait.png" maxDisplacement={480} /></span>}
      </button>
      <div className={`portrait-tip${tip ? ' is-shown' : ''}`} role="status" aria-live="polite">{tip}</div>
    </div>
  )
}

function scrollToDirectory() {
  document.getElementById('directory')?.scrollIntoView({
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
          <div className="cover-stage">
            <Portrait />
          </div>
          <div className="cover-bottom">
            <button type="button" onClick={scrollToDirectory}>INDEX ↓</button>
          </div>
        </div>
      </section>

      <section className={`story-section${storyVisible ? ' is-visible' : ''}`} id="story" aria-labelledby="hero-title">
        <div className="shell story-inner">
          <div className="cover-copy">
            <h1 id="hero-title">你好，我是 <em>nicknameQAQ</em><span className="heading-stop">.</span></h1>
            <p>大学生 · 记录训练、课表、代码与笔记。</p>
            <button className="cover-cta" type="button" onClick={scrollToDirectory}>进入目录 <ArrowIcon /></button>
          </div>
        </div>
      </section>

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
          <div className="directory-heading">
            <h2 id="directory-title">INDEX<i>.</i></h2>
          </div>
          <div className="directory-grid">
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/fitness"><span className="card-index">01</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-info"><strong>健身计划</strong><small>训练与打卡</small></span></a></BorderGlow>
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/schedule"><span className="card-index">02</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-info"><strong>课程表</strong><small>每周安排</small></span></a></BorderGlow>
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/projects"><span className="card-index">03</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-info"><strong>GitHub 作品</strong><small>项目与开源</small></span></a></BorderGlow>
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/bookmarks"><span className="card-index">04</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-info"><strong>常用网站</strong><small>个人收藏夹</small></span></a></BorderGlow>
            <BorderGlow {...BORDER_GLOW_PROPS} className="directory-glow"><a className="directory-card" href="#/docs"><span className="card-index">05</span><span className="card-top-arrow"><ArrowIcon diagonal /></span><span className="card-info"><strong>学习文档</strong><small>笔记知识库</small></span></a></BorderGlow>
          </div>
        </div>
      </section>
    </>
  )
}

function Footer({ page }: { page: Page }) {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <a className="footer-brand" href="#/" onClick={page === 'home' ? scrollToTop : undefined}>NICKNAMEQAQ<span>.</span></a>
        <span>© {new Date().getFullYear()}</span>
        <div className="footer-links">
          <button type="button" onClick={scrollToTop}>TOP ↑</button>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GITHUB <ArrowIcon diagonal /></a>
        </div>
      </div>
    </footer>
  )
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
    <div className="site">
      <div className="header-slot"><Header page={page} floating={floating} /></div>
      <main id="main-content">{renderPage()}</main>
      <Footer page={page} />
    </div>
  )
}

export default App
