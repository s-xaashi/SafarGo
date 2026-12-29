import { useCallback, useEffect, useState, type DependencyList } from 'react'

export interface AsyncState<T> {
  data?: T
  error?: Error
  loading: boolean
  reload: () => void
}

/**
 * Loads data and ignores answers that arrive after `deps` have changed.
 * Previous data stays visible during a reload to avoid flicker.
 */
export function useAsync<T>(load: () => Promise<T>, deps: DependencyList): AsyncState<T> {
  const [state, setState] = useState<{ data?: T; error?: Error; loading: boolean }>({ loading: true })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setState((s) => ({ data: s.data, loading: true }))
    load().then(
      (data) => active && setState({ data, loading: false }),
      (error: Error) => active && setState({ error, loading: false }),
    )
    return () => { active = false }
    // The caller declares what the request depends on.
  }, [...deps, attempt])

  return { ...state, reload: useCallback(() => setAttempt((n) => n + 1), []) }
}
