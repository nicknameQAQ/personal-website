import { useState } from 'react'
import type { FormEvent } from 'react'
import { useSiteAuth } from './useSiteAuth'
import './owner-bar.css'

type OwnerAuthBarProps = {
  storageMode: 'cloud' | 'local'
  cloudTableHint: string
  extraAction?: React.ReactNode
}

function OwnerAuthBar({ storageMode, cloudTableHint, extraAction }: OwnerAuthBarProps) {
  const { isConfigured, userId, isOwner, authBusy, authError, setAuthError, signIn, signOut } = useSiteAuth()
  const [authOpen, setAuthOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const ok = await signIn(email, password)
    if (ok) {
      setPassword('')
      setAuthOpen(false)
    }
  }

  return (
    <div className="owner-bar-wrap">
      {authError && (
        <div className="owner-bar-alert" role="status">
          <span>{authError}</span>
          <button type="button" onClick={() => setAuthError('')} aria-label="关闭提示">×</button>
        </div>
      )}

      <div className="owner-bar">
        <div className="owner-bar-status" title={storageMode === 'local' ? `执行 supabase/workspace.sql（${cloudTableHint}）可开启云端同步` : undefined}>
          <span className={`owner-mode-dot is-${storageMode}`} aria-hidden="true" />
          <span className="owner-bar-text">
            {storageMode === 'cloud'
              ? isOwner
                ? '云端 · 已登录'
                : userId
                  ? '云端 · 只读'
                  : '云端 · 只读'
              : '本地存储'}
          </span>
        </div>

        <div className="owner-bar-actions">
          {extraAction}
          {storageMode === 'cloud' && isConfigured && (
            userId ? (
              <button type="button" className="owner-bar-link" onClick={() => void signOut()} disabled={authBusy}>
                退出
              </button>
            ) : (
              <button type="button" className="owner-bar-link" onClick={() => setAuthOpen(v => !v)}>
                {authOpen ? '收起' : '站长登录'}
              </button>
            )
          )}
        </div>
      </div>

      {storageMode === 'cloud' && authOpen && !userId && (
        <form className="owner-bar-login" onSubmit={handleSubmit}>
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
          <button type="submit" className="owner-bar-submit" disabled={authBusy}>
            {authBusy ? '登录中…' : '登录'}
          </button>
        </form>
      )}
    </div>
  )
}

export default OwnerAuthBar
