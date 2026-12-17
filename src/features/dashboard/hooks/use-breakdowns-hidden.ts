import { useCallback, useState } from 'react'

const key = (user: string) => `politex.dashboard.hideBreakdowns.${user}`

function read(user: string | undefined) {
  if (!user) return false
  try {
    return window.localStorage.getItem(key(user)) === '1'
  } catch {
    return false // storage blocked (private window, policy): just show the breakdowns
  }
}

/** Operators can hide the breakdown block; remembered per person on this browser only. */
export function useBreakdownsHidden(user: string | undefined) {
  const [hidden, setHidden] = useState(() => read(user))
  const set = useCallback(
    (value: boolean) => {
      setHidden(value)
      if (!user) return
      try {
        if (value) window.localStorage.setItem(key(user), '1')
        else window.localStorage.removeItem(key(user))
      } catch {
        // Not remembered; the choice still holds until the page is reloaded
      }
    },
    [user],
  )
  return [hidden, set] as const
}
