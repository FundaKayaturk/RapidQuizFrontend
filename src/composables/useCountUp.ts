import { onScopeDispose, ref } from 'vue'

import { prefersReducedMotion } from '@/utils/motion'

/** Sayıyı 0'dan hedefe yavaşlayarak çıkarır. Azaltılmış harekette doğrudan hedefi gösterir. */
export function useCountUp(durationMs = 900) {
  const value = ref(0)
  let frame = 0

  function countTo(target: number) {
    cancelAnimationFrame(frame)
    if (prefersReducedMotion()) {
      value.value = target
      return
    }
    const startedAt = performance.now()
    const tick = () => {
      const progress = Math.min(1, (performance.now() - startedAt) / durationMs)
      value.value = Math.round(target * (1 - (1 - progress) ** 3))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    tick()
  }

  onScopeDispose(() => cancelAnimationFrame(frame))

  return { value, countTo }
}
