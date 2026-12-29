import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, type FavoriteKind, type User } from '../api'
import { AuthDialog } from '../components/AuthDialog'

interface Session {
  user: User | null
  /** False until the first session check has finished. */
  ready: boolean
  setUser: (user: User | null) => void
  signOut: () => Promise<void>
  /** Runs `action` now if signed in, otherwise after a successful sign-in. */
  withSignIn: (action?: (user: User) => void, reason?: string) => void
  /** Asks for a sign-in even if one was held, for sessions that have expired. */
  askToSignIn: (action?: (user: User) => void, reason?: string) => void
  /** A message about something that failed away from any form. */
  notice?: string
  setNotice: (notice?: string) => void
  isFavorite: (kind: FavoriteKind, id: string) => boolean
  toggleFavorite: (kind: FavoriteKind, id: string) => void
  unread: number
  refreshUnread: () => void
}

const favoriteKey = (kind: FavoriteKind, id: string) => `${kind}:${id}`

const Context = createContext<Session | null>(null)

export function useSession() {
  const value = useContext(Context)
  if (!value) throw new Error('useSession needs a SessionProvider')
  return value
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [prompt, setPrompt] = useState<{ action?: (user: User) => void; reason?: string } | null>(null)
  const [favorites, setFavorites] = useState(new Set<string>())
  const [unread, setUnread] = useState(0)
  const [notice, setNotice] = useState<string>()

  useEffect(() => {
    api.me().then(setUser, () => setUser(null)).finally(() => setReady(true))
  }, [])

  const refreshUnread = useCallback(() => {
    api.notifications().then((list) => setUnread(list.filter((n) => !n.read).length), () => setUnread(0))
  }, [])

  const userId = user?.id
  const isCustomer = user?.role === 'customer'
  useEffect(() => {
    setFavorites(new Set())
    setUnread(0)
    if (!userId) return
    refreshUnread()
    if (isCustomer) {
      api.favorites().then(({ vehicles, brands, sellers }) => setFavorites(new Set([
        ...vehicles.map((v) => favoriteKey('vehicle', v.id)),
        ...brands.map((b) => favoriteKey('brand', b.id)),
        ...sellers.map((s) => favoriteKey('seller', s.id)),
      ])), () => undefined)
    }
  }, [userId, isCustomer, refreshUnread])

  const askToSignIn = useCallback<Session['askToSignIn']>((action, reason) => setPrompt({ action, reason }), [])
  const withSignIn = useCallback<Session['withSignIn']>((action, reason) => {
    if (user) action?.(user)
    else setPrompt({ action, reason })
  }, [user])

  const isFavorite = useCallback((kind: FavoriteKind, id: string) => favorites.has(favoriteKey(kind, id)), [favorites])

  const toggleFavorite = useCallback((kind: FavoriteKind, id: string) => {
    const key = favoriteKey(kind, id)
    withSignIn((signedIn) => {
      if (signedIn.role !== 'customer') return
      const saved = !favorites.has(key)
      const apply = (on: boolean) => setFavorites((prev) => {
        const next = new Set(prev)
        if (on) next.add(key)
        else next.delete(key)
        return next
      })
      apply(saved)
      api.setFavorite(kind, id, saved).catch(() => {
        apply(!saved)
        setNotice('Your favorites could not be updated. Try again.')
      })
    }, 'Sign in to save cars and companies to your favorites.')
  }, [favorites, withSignIn])

  const value = useMemo<Session>(() => ({
    user, ready, setUser, withSignIn, askToSignIn, notice, setNotice, isFavorite, toggleFavorite, unread, refreshUnread,
    signOut: async () => {
      try {
        await api.signOut()
        setUser(null)
      } catch {
        setNotice('You could not be signed out. Try again.')
      }
    },
  }), [user, ready, withSignIn, askToSignIn, notice, isFavorite, toggleFavorite, unread, refreshUnread])

  return (
    <Context.Provider value={value}>
      {children}
      {prompt && (
        <AuthDialog
          reason={prompt.reason}
          onClose={() => setPrompt(null)}
          onSignedIn={(signedIn) => {
            setUser(signedIn)
            setPrompt(null)
            prompt.action?.(signedIn)
          }}
        />
      )}
    </Context.Provider>
  )
}
