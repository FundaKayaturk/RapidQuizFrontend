<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ remainingMs: number; limitMs: number }>()

const CIRCUMFERENCE = 2 * Math.PI * 44

const seconds = computed(() => Math.ceil(props.remainingMs / 1000))
const offset = computed(() => CIRCUMFERENCE * (1 - props.remainingMs / props.limitMs))
const level = computed(() => {
  if (props.remainingMs > 3000) return 'calm'
  return props.remainingMs > 1500 ? 'hurry' : 'critical'
})
</script>

<template>
  <!-- Ekran okuyucuya her saniye okunmaz; "2 saniye kaldı" uyarısını soru ekranı verir. -->
  <div class="ring" :class="level" aria-hidden="true">
    <svg viewBox="0 0 100 100">
      <circle class="track" cx="50" cy="50" r="44" />
      <circle
        class="bar"
        cx="50"
        cy="50"
        r="44"
        :stroke-dasharray="CIRCUMFERENCE"
        :stroke-dashoffset="offset"
      />
    </svg>
    <span class="seconds">{{ seconds }}</span>
  </div>
</template>

<style scoped>
.ring {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--ring-size, 104px);
  aspect-ratio: 1;
  --ring-color: var(--color-success);
}

.hurry {
  --ring-color: var(--color-sun);
}

.critical {
  --ring-color: var(--color-error);
  animation: pulse 500ms ease-in-out infinite alternate;
}

svg {
  position: absolute;
  inset: 0;
  transform: rotate(-90deg);
}

circle {
  fill: var(--color-surface);
  stroke-width: 10;
}

.track {
  stroke: var(--color-line);
}

.bar {
  fill: none;
  stroke: var(--ring-color);
  stroke-linecap: round;
}

.seconds {
  position: relative;
  color: var(--color-text);
  font-family: var(--font-heading);
  font-size: calc(var(--ring-size, 104px) * 0.42);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

@keyframes pulse {
  to {
    transform: scale(1.06);
  }
}
</style>
