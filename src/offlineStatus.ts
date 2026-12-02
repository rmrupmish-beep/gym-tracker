export type OfflineState = 'unsupported' | 'preparing' | 'ready'

export function offlineStatusText(state: OfflineState): string {
  switch (state) {
    case 'ready':
      return 'Ready to use offline'
    case 'preparing':
      return 'Getting ready for offline…'
    case 'unsupported':
      return 'This browser can’t work offline'
  }
}
