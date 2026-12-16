<script setup lang="ts">
import { Atom, Brain, CircleQuestionMark, Code, Compass, Cpu } from '@lucide/vue'
import { computed } from 'vue'

const props = defineProps<{ name: string }>()

/** Anahtarlar backend'deki Category.icon değerleridir; bilinmeyen ikonlar soru işareti olur. */
const icons = { atom: Atom, brain: Brain, code: Code, compass: Compass, cpu: Cpu }

const icon = computed(() => icons[props.name as keyof typeof icons] ?? CircleQuestionMark)
</script>

<template>
  <component :is="icon" aria-hidden="true" />
</template>
