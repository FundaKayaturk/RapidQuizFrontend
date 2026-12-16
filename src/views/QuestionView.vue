<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, useTemplateRef, watch } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'

import ErrorPanel from '@/components/ErrorPanel.vue'
import OptionButton, { type OptionState } from '@/components/OptionButton.vue'
import TimerRing from '@/components/TimerRing.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useQuizStore } from '@/stores/quiz'
import { formatNumber } from '@/utils/format'

const FEEDBACK_MS = 800
const LETTERS = ['A', 'B', 'C', 'D']

const quiz = useQuizStore()
const router = useRouter()
const heading = useTemplateRef('heading')
const timer = useCountdown(() => void quiz.submitAnswer(null))
let feedbackTimeout = 0

const question = computed(() => quiz.currentQuestion)
const result = computed(() => quiz.lastResult)
const isLocked = computed(() => quiz.isAnswering || quiz.status !== 'question')

const feedback = computed(() => {
  if (!result.value) return null
  if (result.value.result === 'correct') return { text: 'Doğru!', points: result.value.points }
  if (result.value.result === 'wrong') return { text: 'Yanlış!', points: 0 }
  return { text: 'Süre doldu!', points: 0 }
})

const announcement = computed(() => {
  if (feedback.value) return `${feedback.value.text} ${feedback.value.points} puan.`
  if (isLocked.value) return ''
  return timer.remainingMs.value <= 2000 ? '2 saniye kaldı' : ''
})

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  // Sayfa yenilendiyse puan ve durum sunucudan alınır.
  if (quiz.status === 'idle') await quiz.resume()
  if (quiz.status === 'finished') return showResult()
  if (!quiz.error) await quiz.fetchQuestion()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  clearTimeout(feedbackTimeout)
})

// Geri sayım, soru ekrana çizildikten sonra sunucunun bildirdiği kalan süreden başlar.
watch(question, async (next) => {
  if (!next) return
  await nextTick()
  heading.value?.focus({ preventScroll: true })
  timer.start(next.remaining_ms)
})

watch(
  () => quiz.status,
  (status) => {
    if (status === 'feedback') {
      feedbackTimeout = window.setTimeout(() => void quiz.advance(), FEEDBACK_MS)
    }
    if (status === 'finished') showResult()
  },
)

onBeforeRouteLeave((to) => {
  if (to.name === 'result' || quiz.isSessionLost) return
  if (!window.confirm('Oyundan çıkmak istiyor musun? Bu turun puanı kaydedilmez.')) return false
  quiz.reset()
})

function showResult() {
  void router.replace({ name: 'result' })
}

function answer(optionId: number) {
  timer.stop()
  void quiz.submitAnswer(optionId)
}

function onKeydown(event: KeyboardEvent) {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || isLocked.value) return
  const key = event.key.toUpperCase()
  const index = LETTERS.includes(key) ? LETTERS.indexOf(key) : Number(event.key) - 1
  const option = question.value?.options[index]
  if (option) answer(option.id)
}

function optionState(optionId: number): OptionState {
  if (result.value) {
    if (optionId === result.value.correct_option_id) return 'correct'
    return optionId === quiz.selectedOptionId ? 'wrong' : 'dimmed'
  }
  return optionId === quiz.selectedOptionId ? 'selected' : 'idle'
}

/** Hata sonrası: geçici hatada son işlemi tekrarla, oturum bittiyse yeni tur başlat. */
async function recover() {
  if (quiz.isSessionLost && quiz.category) {
    await router.replace({ name: 'prepare', params: { category: quiz.category.slug } })
    return
  }
  await quiz.retry()
  if (!quiz.error && !question.value && quiz.status === 'idle') await quiz.fetchQuestion()
}
</script>

<template>
  <main class="page game">
    <div v-if="question" class="top">
      <span class="progress-text">
        <span class="sr-only">Soru</span> {{ question.index + 1 }}/{{ question.total }}
      </span>
      <progress :value="question.index + 1" :max="question.total" aria-hidden="true"></progress>
      <span class="score"><span class="sr-only">Puan</span> {{ formatNumber(quiz.score) }}</span>
    </div>

    <ErrorPanel
      v-if="quiz.error"
      :message="quiz.error.message"
      :action-label="quiz.isSessionLost ? 'Yeni tur başlat' : 'Tekrar dene'"
      @action="recover"
    />
    <template v-else-if="question">
      <div class="status">
        <TimerRing :remaining-ms="timer.remainingMs.value" :limit-ms="question.time_limit_ms" />
        <p v-if="feedback" class="feedback" :class="result?.result" aria-hidden="true">
          {{ feedback.text }} <strong v-if="feedback.points">+{{ feedback.points }}</strong>
        </p>
      </div>

      <h1 ref="heading" tabindex="-1">{{ question.question.text }}</h1>

      <div class="options">
        <OptionButton
          v-for="(option, index) in question.options"
          :key="option.id"
          :letter="LETTERS[index] ?? ''"
          :text="option.text"
          :state="optionState(option.id)"
          :locked="isLocked"
          @select="answer(option.id)"
        />
      </div>
    </template>
    <p v-else class="loading" role="status">Soru geliyor...</p>

    <p class="sr-only" aria-live="assertive">{{ announcement }}</p>
  </main>
</template>

<style scoped>
.game {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  max-width: 800px;
}

.top {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-family: var(--font-heading);
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

progress {
  flex: 1;
  height: 12px;
  overflow: hidden;
  appearance: none;
  border: 0;
  border-radius: 6px;
  background: var(--color-line);
}

progress::-webkit-progress-bar {
  background: var(--color-line);
}

progress::-webkit-progress-value {
  border-radius: 6px;
  background: var(--color-primary);
}

progress::-moz-progress-bar {
  border-radius: 6px;
  background: var(--color-primary);
}

.score {
  min-width: 64px;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--color-sun);
  text-align: center;
}

.status {
  position: relative;
  display: grid;
  justify-items: center;
  /* Geri bildirim etiketi için yer ayrılır; çıkınca sayfa kaymaz. */
  padding-bottom: 44px;
}

.feedback {
  position: absolute;
  bottom: 0;
  padding: 4px 16px;
  border-radius: 999px;
  background: var(--color-error-soft);
  font-family: var(--font-heading);
  font-size: 18px;
  font-weight: 600;
  animation: rise 200ms ease-out;
}

.feedback.correct {
  background: var(--color-success-soft);
}

.feedback.timeout {
  background: var(--color-sun);
}

h1 {
  display: grid;
  place-items: center;
  min-height: 3.6em;
  font-size: 22px;
  text-align: center;
  outline: none;
}

.options {
  display: grid;
  gap: 12px;
}

.loading {
  margin-top: var(--space-8);
  text-align: center;
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

/* Kısa ekranlarda dört seçenek de kaydırmadan görünmeli. */
@media (max-height: 700px) {
  .game {
    gap: var(--space-1);
    padding-block: var(--space-1);
  }

  .status {
    --ring-size: 68px;
    padding-bottom: 38px;
  }

  h1 {
    font-size: 20px;
  }

  .options {
    --option-height: 56px;
    --option-font-size: 16px;
    gap: var(--space-1);
  }
}

@media (min-width: 720px) {
  .game {
    padding-top: var(--space-4);
  }

  .status {
    --ring-size: 128px;
  }

  h1 {
    min-height: 2.9em;
    font-size: 32px;
  }

  .options {
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
}
</style>
