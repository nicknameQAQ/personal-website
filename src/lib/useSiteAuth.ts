import { useCallback, useEffect, useState } from 'react'
import { isConfigured, ownerId, supabase } from './supabase'

export function useSiteAuth() {
  const [userId, setUserId] = useState<string | null>(null)
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState('')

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
    return () => {
      listener.subscription.unsubscribe()
    }
  }, [syncAuth])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return false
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

  return {
    isConfigured,
    userId,
    isOwner,
    authBusy,
    authError,
    setAuthError,
    signIn,
    signOut,
  }
}
