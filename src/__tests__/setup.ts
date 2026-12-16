import { afterEach, vi } from 'vitest'

// jsdom'da olmayan tarayıcı işlevleri
window.scrollTo = () => {}
window.matchMedia = (query) =>
  ({ matches: query.includes('reduce'), media: query }) as MediaQueryList
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
HTMLDialogElement.prototype.close = function () {
  this.open = false
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  sessionStorage.clear()
})
