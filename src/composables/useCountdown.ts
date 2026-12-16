import { onScopeDispose, ref } from 'vue'

/**
 * Akıcı geri sayım. Süre performance.now() ile ölçülür; sekme arka plandayken
 * kare çizilmez ama dönüldüğünde geçen süre doğru hesaplanır.
 */
export function useCountdown(onFinish: () => void) {
  const remainingMs = ref(0)
  let frame = 0
  let deadline = 0

  function tick() {
    remainingMs.value = Math.max(0, deadline - performance.now())
    if (remainingMs.value > 0) frame = requestAnimationFrame(tick)
    else onFinish()
  }

  function start(durationMs: number) {
    stop()
    deadline = performance.now() + durationMs
    remainingMs.value = durationMs
    frame = requestAnimationFrame(tick)
  }

  function stop() {
    cancelAnimationFrame(frame)
  }

  onScopeDispose(stop)

  return { remainingMs, start, stop }
}
