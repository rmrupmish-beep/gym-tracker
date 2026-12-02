import { useEffect, useState } from 'react'
import type { OfflineState } from './offlineStatus.ts'

async function isAppCached(): Promise<boolean> {
  await navigator.serviceWorker.ready
  const page = await caches.match(`${import.meta.env.BASE_URL}index.html`, {
    ignoreSearch: true, // cached addresses end in a version number
  })
  return page !== undefined
}

/** "ready" means the service worker is active and the app itself is cached. */
export function useOfflineState(): OfflineState {
  const [state, setState] = useState<OfflineState>(() =>
    'serviceWorker' in navigator ? 'preparing' : 'unsupported',
  )

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    let mounted = true
    isAppCached().then(
      (cached) => {
        if (mounted && cached) setState('ready')
      },
      () => {
        // Storage is unavailable: don't claim to be ready.
      },
    )
    return () => {
      mounted = false
    }
  }, [])

  return state
}
