import { afterEach, vi } from 'vitest'

// jsdom'da olmayan tarayıcı işlevi
window.scrollTo = () => {}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  sessionStorage.clear()
})
