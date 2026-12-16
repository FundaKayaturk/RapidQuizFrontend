<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'

import { ApiError } from '@/api/client'
import ErrorPanel from '@/components/ErrorPanel.vue'
import { useCountUp } from '@/composables/useCountUp'
import { useQuizStore } from '@/stores/quiz'
import { celebrate } from '@/utils/confetti'
import { formatNumber, formatSeconds } from '@/utils/format'

const quiz = useQuizStore()
const router = useRouter()
const input = useTemplateRef('input')
const name = ref('')
const nameError = ref('')
const isSaving = ref(false)
const { value: shownScore, countTo } = useCountUp()

const leaderboard = computed(() => ({
  name: 'leaderboard',
  params: { category: quiz.category?.slug },
}))

const title = computed(() => {
  const correct = quiz.summary?.correct_count ?? 0
  if (correct >= 16) return 'Süper!'
  return correct >= 10 ? 'İyi iş!' : 'Isınma turu tamam!'
})

onMounted(async () => {
  if (quiz.status !== 'finished') await quiz.resume()
  await showWhenReady()
})

async function showWhenReady() {
  if (quiz.error) return
  if (quiz.status !== 'finished') {
    // Tur henüz bitmemiş: oyuna geri dön.
    await router.replace({ name: 'question', params: { category: quiz.category?.slug } })
    return
  }
  countTo(quiz.summary?.score ?? 0)
  await nextTick()
  input.value?.focus()
}

async function recover() {
  if (quiz.isSessionLost) return router.replace({ name: 'home' })
  await quiz.retry()
  await showWhenReady()
}

async function save() {
  if (isSaving.value) return
  isSaving.value = true
  nameError.value = ''
  try {
    await quiz.submitScore(name.value)
    if (quiz.submitted?.in_top_10) void celebrate()
    await router.push(leaderboard.value)
  } catch (cause) {
    if (!(cause instanceof ApiError)) throw cause
    const [fieldError] = (cause.details.player_name as string[] | undefined) ?? []
    nameError.value = fieldError ?? cause.message
    await nextTick()
    input.value?.focus()
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <main class="page page--narrow">
    <ErrorPanel
      v-if="quiz.error"
      :message="quiz.error.message"
      :action-label="quiz.isSessionLost ? 'Ana sayfa' : 'Tekrar dene'"
      @action="recover"
    />
    <template v-else-if="quiz.status === 'finished' && quiz.summary">
      <section class="summary">
        <p class="category">{{ quiz.category?.name }}</p>
        <h1>{{ title }}</h1>
        <p class="score" aria-hidden="true">{{ formatNumber(shownScore) }}<span> puan</span></p>
        <p class="sr-only">{{ formatNumber(quiz.summary.score) }} puan</p>
        <dl>
          <div>
            <dt>Doğru cevap</dt>
            <dd>{{ quiz.summary.correct_count }}</dd>
          </div>
          <div>
            <dt>Ortalama süre</dt>
            <dd>{{ formatSeconds(quiz.summary.average_time_ms) }}</dd>
          </div>
        </dl>
      </section>

      <div v-if="quiz.submitted" class="saved">
        <p>Skorun {{ quiz.submitted.entry.player_name }} adıyla kaydedildi.</p>
        <RouterLink class="button" :to="leaderboard">Scoreboard'a git</RouterLink>
      </div>
      <form v-else novalidate @submit.prevent="save">
        <label for="player-name">Scoreboard'da hangi isimle görünesin?</label>
        <input
          id="player-name"
          ref="input"
          v-model="name"
          type="text"
          autocomplete="nickname"
          maxlength="20"
          enterkeyhint="done"
          :aria-invalid="nameError !== ''"
          aria-describedby="name-message"
        />
        <p id="name-message" :class="{ error: nameError }" aria-live="polite">
          {{ nameError || '2-20 karakter: harf, rakam, boşluk, _ ve -' }}
        </p>
        <button class="button" type="submit" :disabled="isSaving">
          {{ isSaving ? 'Kaydediliyor...' : 'Skorumu kaydet' }}
        </button>
        <RouterLink class="button button--quiet" :to="leaderboard">Kaydetmeden geç</RouterLink>
      </form>
    </template>
    <p v-else class="loading" role="status">Sonuçların geliyor...</p>
  </main>
</template>

<style scoped>
.summary {
  margin-top: var(--space-2);
  padding: var(--space-4) var(--space-3);
  border-radius: var(--radius-card);
  background: var(--gradient-hero);
  color: #fff;
  text-align: center;
}

.category {
  font-weight: 600;
}

h1 {
  font-size: 32px;
}

.score {
  margin: var(--space-1) 0 var(--space-3);
  font-family: var(--font-heading);
  font-size: 72px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}

.score span {
  font-size: 24px;
}

dl {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-2);
  margin: 0;
}

dl div {
  display: flex;
  flex-direction: column-reverse;
  padding: 12px;
  border-radius: var(--radius-button);
  background: var(--color-surface);
  color: var(--color-text);
}

dt {
  color: var(--color-text-muted);
  font-size: 14px;
}

dd {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 28px;
  font-weight: 700;
}

form,
.saved {
  display: grid;
  gap: var(--space-1);
  margin-top: var(--space-4);
}

label {
  font-family: var(--font-heading);
  font-size: 20px;
  font-weight: 600;
}

input {
  min-height: 56px;
  padding: 0 var(--space-2);
  border: 2px solid var(--color-text-muted);
  border-radius: var(--radius-button);
  background: var(--color-surface);
  font-size: 20px;
}

input[aria-invalid='true'] {
  border-color: var(--color-error);
}

#name-message {
  min-height: 24px;
  margin-bottom: var(--space-1);
  color: var(--color-text-muted);
  font-size: 15px;
}

#name-message.error {
  color: #b91c1c;
  font-weight: 600;
}

.loading {
  margin-top: var(--space-8);
  text-align: center;
}
</style>
