import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { isConfigured, ownerId, supabase } from './supabase'

type AuthContextValue = {
  isConfigured: boolean
  userId: string | null
  isOwner: boolean
  authBusy: boolean
  authError: string
  loginModalOpen: boolean
  openLoginModal: () => void
  closeLoginModal: () => void
  setAuthError: (message: string) => void
  signIn: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function formatAuthError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes('invalid login credentials')) {
    return '邮箱或密码不正确（请确认该邮箱已在 Supabase Users 中创建，且密码区分大小写）。'
  }
  if (lower.includes('email not confirmed')) {
    return '该邮箱尚未确认：请在 Supabase → Authentication → Users 里为该用户执行 Confirm email。'
  }
  if (lower.includes('too many requests') || lower.includes('rate limit')) {
    return '尝试次数过多，触发登录频控，请几分钟后再试。'
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return '无法连接 Supabase 服务，请检查网络或代理设置。'
  }
  return `登录失败：${message}`
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [loginModalOpen, setLoginModalOpen] = useState(false)

  const syncAuth = useCallback(async () => {
    if (!supabase) return
    try {
      const { data } = await supabase.auth.getUser()
      setUserId(data.user?.id ?? null)
    } catch {
      // ignore transient network errors on background focus sync
    }
  }, [])

  useEffect(() => {
    if (!supabase) return
    void syncAuth()
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null)
    })
    const onFocus = () => {
      void syncAuth()
    }
    window.addEventListener('focus', onFocus)
    return () => {
      listener.subscription.unsubscribe()
      window.removeEventListener('focus', onFocus)
    }
  }, [syncAuth])

  const openLoginModal = useCallback(() => {
    setAuthError('')
    setLoginModalOpen(true)
  }, [])

  const closeLoginModal = useCallback(() => {
    setAuthError('')
    setLoginModalOpen(false)
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      setAuthError('尚未配置 Supabase 环境变量。')
      return false
    }
    setAuthBusy(true)
    setAuthError('')
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        setAuthError(formatAuthError(error.message))
        return false
      }
      const nextId = data.user?.id ?? null
      setUserId(nextId)
      if (ownerId && nextId && nextId.toLowerCase() !== ownerId.trim().toLowerCase()) {
        setAuthError(`已登录，但该账号 UUID 与 .env.local 中的 VITE_SUPABASE_OWNER_ID 不一致（当前：${nextId}）。`)
        return false
      }
      setLoginModalOpen(false)
      return true
    } catch (err) {
      setAuthError(formatAuthError(err instanceof Error ? err.message : '未知网络异常'))
      return false
    } finally {
      setAuthBusy(false)
    }
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    setAuthBusy(true)
    setAuthError('')
    try {
      const { error } = await supabase.auth.signOut()
      if (error) {
        setAuthError(error.message)
      } else {
        setUserId(null)
      }
    } finally {
      setAuthBusy(false)
    }
  }, [])

  const isOwner = Boolean(ownerId && userId && userId.toLowerCase() === ownerId.trim().toLowerCase())

  return (
    <AuthContext.Provider
      value={{
        isConfigured,
        userId,
        isOwner,
        authBusy,
        authError,
        loginModalOpen,
        openLoginModal,
        closeLoginModal,
        setAuthError,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
