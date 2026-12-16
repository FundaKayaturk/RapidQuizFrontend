<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'

const dialog = useTemplateRef('dialog')
const isOpen = ref(false)
let answer: ((shouldExit: boolean) => void) | null = null

/** Pencereyi açar; oyuncu çıkmak isterse true döner. */
function ask(): Promise<boolean> {
  answer?.(false)
  if (!isOpen.value) {
    dialog.value?.showModal()
    isOpen.value = true
  }
  return new Promise((resolve) => (answer = resolve))
}

function close(shouldExit: boolean) {
  answer?.(shouldExit)
  answer = null
  isOpen.value = false
  dialog.value?.close()
}

defineExpose({ ask, isOpen })
</script>

<template>
  <!-- cancel: Esc tuşu ve Android geri hareketi -->
  <dialog ref="dialog" aria-labelledby="exit-title" @cancel.prevent="close(false)">
    <h2 id="exit-title">Oyundan çıkmak istiyor musun?</h2>
    <p>Bu turun puanı kaydedilmez. Süre işlemeye devam ediyor!</p>
    <div class="actions">
      <button class="button" type="button" autofocus @click="close(false)">Oyuna dön</button>
      <button class="button button--quiet" type="button" @click="close(true)">Çık</button>
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(420px, calc(100vw - 32px));
  padding: var(--space-3);
  border: 0;
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  color: var(--color-text);
  text-align: center;
}

dialog::backdrop {
  background: rgb(31 26 46 / 0.6);
}

dialog[open] {
  animation: appear 180ms ease-out;
}

h2 {
  margin-bottom: var(--space-1);
  font-size: 24px;
}

.actions {
  display: grid;
  gap: var(--space-1);
  margin-top: var(--space-3);
}

@keyframes appear {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}
</style>
