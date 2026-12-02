import { describe, expect, it } from 'vitest'
import { offlineStatusText } from './offlineStatus.ts'

describe('offlineStatusText', () => {
  it('only claims to be ready once the app is ready', () => {
    expect(offlineStatusText('ready')).toBe('Ready to use offline')
    expect(offlineStatusText('preparing')).not.toContain('Ready to use')
    expect(offlineStatusText('unsupported')).not.toContain('Ready to use')
  })
})
