<script setup lang="ts">
import { Check, X } from '@lucide/vue'

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dimmed'

defineProps<{ letter: string; text: string; state: OptionState; locked: boolean }>()
defineEmits<{ select: [] }>()
</script>

<template>
  <button class="option" :class="state" type="button" :disabled="locked" @click="$emit('select')">
    <span class="badge" aria-hidden="true">
      <Check v-if="state === 'correct'" :size="22" :stroke-width="3" />
      <X v-else-if="state === 'wrong'" :size="22" :stroke-width="3" />
      <template v-else>{{ letter }}</template>
    </span>
    <span class="text">{{ text }}</span>
    <span v-if="state === 'correct'" class="sr-only">(doğru cevap)</span>
    <span v-if="state === 'wrong'" class="sr-only">(yanlış)</span>
  </button>
</template>

<style scoped>
.option {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: var(--option-height, 64px);
  padding: var(--space-1) var(--space-2);
  border: 2px solid var(--color-line);
  border-radius: var(--radius-button);
  background: var(--color-surface);
  box-shadow: 0 4px 0 var(--color-line);
  font-size: var(--option-font-size, 18px);
  line-height: 1.25;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  touch-action: manipulation;
  transition:
    border-color 150ms,
    background-color 150ms,
    opacity 150ms;
}

.option:disabled {
  cursor: default;
}

@media (hover: hover) {
  .option:not(:disabled):hover {
    border-color: var(--color-primary);
  }
}

.badge {
  display: grid;
  flex: none;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--color-bg);
  color: var(--color-primary);
  font-family: var(--font-heading);
  font-weight: 700;
}

.text {
  overflow-wrap: anywhere;
}

.selected {
  border-color: var(--color-primary);
  box-shadow: 0 4px 0 var(--color-primary);
}

.correct {
  border-color: var(--color-success);
  background: var(--color-success-soft);
  box-shadow: 0 4px 0 var(--color-success);
}

.wrong {
  border-color: var(--color-error);
  background: var(--color-error-soft);
  box-shadow: 0 4px 0 var(--color-error);
}

.correct .badge {
  background: var(--color-success);
  color: var(--color-text);
}

.wrong .badge {
  background: var(--color-error);
  color: #fff;
}

.dimmed {
  opacity: 0.55;
}
</style>
