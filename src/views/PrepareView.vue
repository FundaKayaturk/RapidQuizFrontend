<script setup lang="ts">
import { onMounted, onUnmounted, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'

import ErrorPanel from '@/components/ErrorPanel.vue'
import { useQuizStore } from '@/stores/quiz'

const props = defineProps<{ category: string }>()

const quiz = useQuizStore()
const router = useRouter()
const count = ref(3)
let interval = 0

onMounted(() => {
  void quiz.startSession(props.category)
  interval = window.setInterval(() => {
    count.value -= 1
    if (count.value === 0) clearInterval(interval)
  }, 1000)
})

onUnmounted(() => clearInterval(interval))

// Geri sayım ve oturum birlikte hazırlanır; ikisi de bitince oyun başlar.
// replace: geri tuşu geri sayıma değil ana sayfaya dönsün.
watchEffect(() => {
  if (count.value === 0 && quiz.hasSession) {
    void router.replace({ name: 'question', params: { category: props.category } })
  }
})
</script>

<template>
  <main class="page page--narrow prepare">
    <ErrorPanel v-if="quiz.error" :message="quiz.error.message" @action="quiz.retry">
      <RouterLink class="button button--quiet" :to="{ name: 'home' }">Ana sayfa</RouterLink>
    </ErrorPanel>
    <template v-else>
      <h1>{{ quiz.category?.name ?? 'Hazır mısın?' }}</h1>
      <p :key="count" class="count">{{ count || 'Başla!' }}</p>
      <p>İlk dokunduğun cevap geçerli. Geri dönüş yok!</p>
    </template>
  </main>
</template>

<style scoped>
.prepare {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: var(--space-2);
  min-height: 100dvh;
  text-align: center;
}

h1 {
  font-size: 28px;
}

.count {
  color: var(--color-primary);
  font-family: var(--font-heading);
  font-size: clamp(96px, 32vw, 176px);
  font-weight: 800;
  line-height: 1.1;
  animation: pop 250ms ease-out;
}

@keyframes pop {
  from {
    opacity: 0;
    transform: scale(1.4);
  }
}
</style>
