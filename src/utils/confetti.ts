import { prefersReducedMotion } from './motion'

/** Kütüphane yalnızca gerektiğinde indirilir; inemezse kutlama sessizce atlanır. */
export async function celebrate() {
  if (prefersReducedMotion()) return
  try {
    const { default: confetti } = await import('canvas-confetti')
    const colors = ['#7c3aed', '#ff5c8a', '#ffc93c', '#10b981', '#0ea5e9']
    const options = { particleCount: 70, spread: 65, startVelocity: 48, colors }
    void confetti({ ...options, angle: 60, origin: { x: 0, y: 0.75 } })
    void confetti({ ...options, angle: 120, origin: { x: 1, y: 0.75 } })
  } catch {
    // Süs amaçlı, oyunu etkilemez.
  }
}
