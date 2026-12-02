import { offlineStatusText } from './offlineStatus.ts'
import { useOfflineState } from './useOfflineState.ts'

export default function App() {
  const offlineState = useOfflineState()

  return (
    <main className="screen">
      <h1>Gym Tracker</h1>
      <p className="offline-status" data-state={offlineState} role="status">
        {offlineStatusText(offlineState)}
      </p>
    </main>
  )
}
