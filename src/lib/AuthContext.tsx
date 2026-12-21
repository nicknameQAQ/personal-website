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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')
  const [loginModalOpen, setLoginModalOpen] = useState(false)

  const syncAuth = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.auth.getUser()
    setUserId(data.user?.id ?? null)
  }, [])

  useEffect(() => {
    if (!supabase) return
    void syncAuth()
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => {
        void syncAuth()
      }, 0)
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
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      setAuthError(`登录失败：${error.message}`)
      setAuthBusy(false)
      return false
    }
    await syncAuth()
    setAuthBusy(false)
    setLoginModalOpen(false)
    return true
  }, [syncAuth])

  const signOut = useCallback(async () => {
    if (!supabase) return
    setAuthBusy(true)
    setAuthError('')
    const { error } = await supabase.auth.signOut()
    if (error) {
      setAuthError(error.message)
    } else {
      setUserId(null)
    }
    setAuthBusy(false)
  }, [])

  const isOwner = Boolean(ownerId && userId === ownerId)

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
