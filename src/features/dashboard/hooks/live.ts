/** Dashboard blocks refresh every minute and when the window gets focus again */
export const LIVE = {
  refetchInterval: 60_000,
  refetchOnWindowFocus: true,
  staleTime: 30_000,
} as const
