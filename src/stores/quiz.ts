import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import {
  api,
  ApiError,
  type AnswerResult,
  type CategoryRef,
  type Question,
  type ScoreSubmitted,
  type SessionCredentials,
  type Summary,
} from '@/api/client'
import { readSession, writeSession } from '@/utils/storage'

export type QuizStatus = 'idle' | 'countdown' | 'question' | 'feedback' | 'finished'

interface SavedGame extends SessionCredentials {
  category: CategoryRef
  submitted: ScoreSubmitted | null
}

const STORAGE_KEY = 'rapid-quiz:game'

/**
 * Aktif tur. Puan, süre ve sıra sunucudan gelir; burada yalnızca gösterilecek durum tutulur.
 * İşlemler hata fırlatmaz, `error` alanını doldurur; `retry()` son işlemi tekrarlar.
 */
export const useQuizStore = defineStore('quiz', () => {
  const saved = readSession<SavedGame>(STORAGE_KEY)

  const credentials = ref<SessionCredentials | null>(
    saved && { sessionId: saved.sessionId, sessionToken: saved.sessionToken },
  )
  const category = ref<CategoryRef | null>(saved?.category ?? null)
  const submitted = ref<ScoreSubmitted | null>(saved?.submitted ?? null)

  const status = ref<QuizStatus>('idle')
  const currentQuestion = ref<Question | null>(null)
  const selectedOptionId = ref<number | null>(null)
  const lastResult = ref<AnswerResult | null>(null)
  const score = ref(0)
  const summary = ref<Summary | null>(null)

  const isAnswering = ref(false)
  const error = ref<ApiError | null>(null)
  let lastAction: (() => Promise<void>) | null = null
  /** Her yeni turda artar. Önceki turdan geç gelen yanıtlar bununla ayıklanır. */
  let round = 0

  const hasSession = computed(() => credentials.value !== null)
  /** Tekrar denemenin işe yaramayacağı hatalar: yeni tur başlatmak gerekir. */
  const isSessionLost = computed(() =>
    ['session_expired', 'invalid_session_token', 'not_found'].includes(error.value?.code ?? ''),
  )

  function save() {
    writeSession(
      STORAGE_KEY,
      credentials.value && {
        ...credentials.value,
        category: category.value,
        submitted: submitted.value,
      },
    )
  }

  function reset() {
    round += 1
    credentials.value = null
    category.value = null
    submitted.value = null
    status.value = 'idle'
    currentQuestion.value = null
    selectedOptionId.value = null
    lastResult.value = null
    score.value = 0
    summary.value = null
    isAnswering.value = false
    error.value = null
    lastAction = null
    save()
  }

  async function run(action: () => Promise<void>) {
    lastAction = () => run(action)
    error.value = null
    const startedIn = round
    try {
      await action()
    } catch (cause) {
      if (!(cause instanceof ApiError)) throw cause
      // Bu arada yeni tur başladıysa eski turun hatası gösterilmez.
      if (round === startedIn) error.value = cause
    }
  }

  const retry = () => lastAction?.() ?? Promise.resolve()

  async function startSession(slug: string) {
    reset()
    status.value = 'countdown'
    const startedIn = round
    await run(async () => {
      const session = await api.startSession(slug)
      if (round !== startedIn) return
      credentials.value = {
        sessionId: session.session_id,
        sessionToken: session.session_token,
      }
      category.value = session.category
      save()
    })
  }

  async function fetchQuestion() {
    const game = credentials.value
    if (!game) return
    await run(async () => {
      let question: Question
      try {
        question = await api.question(game)
      } catch (cause) {
        // Son sorunun süresi sunucuda dolmuş olabilir; özet oturum durumundan alınır.
        if (cause instanceof ApiError && cause.code === 'session_completed') return loadState(game)
        throw cause
      }
      if (credentials.value !== game) return
      currentQuestion.value = question
      selectedOptionId.value = null
      lastResult.value = null
      isAnswering.value = false
      status.value = 'question'
    })
  }

  /** Sayfa yenilendiğinde kaldığı yerden devam eder. */
  async function resume() {
    const game = credentials.value
    if (!game) return
    await run(() => loadState(game))
  }

  async function loadState(game: SessionCredentials) {
    const state = await api.sessionState(game)
    if (credentials.value !== game) return
    category.value = state.category
    score.value = state.score
    summary.value = state.summary
    if (state.status === 'completed') status.value = 'finished'
    if (state.status === 'expired') {
      throw new ApiError('session_expired', 'Oturumun süresi doldu. Yeni bir tur başlat!')
    }
  }

  async function submitAnswer(optionId: number | null) {
    const game = credentials.value
    const question = currentQuestion.value
    if (!game || !question || status.value !== 'question' || isAnswering.value) return
    isAnswering.value = true
    selectedOptionId.value = optionId
    await run(async () => {
      let result: AnswerResult
      try {
        result = await api.submitAnswer(game, question.index, optionId)
      } catch (cause) {
        // Sunucu bu soruyu kapatmış (ör. başka sekme); sıradaki soruya geç.
        if (cause instanceof ApiError && cause.code === 'answer_out_of_order') {
          return fetchQuestion()
        }
        throw cause
      }
      if (credentials.value !== game) return
      lastResult.value = result
      score.value = result.score
      summary.value = result.summary
      status.value = 'feedback'
    })
  }

  /** Geri bildirimden sonra: sıradaki soru ya da sonuç. */
  async function advance() {
    if (status.value !== 'feedback') return
    if (lastResult.value?.is_last) status.value = 'finished'
    else await fetchQuestion()
  }

  /** İsmi kaydeder. İsim hatasını form göstereceği için bu işlem hatayı fırlatır. */
  async function submitScore(playerName: string) {
    if (!credentials.value) return
    submitted.value = await api.submitScore(credentials.value, playerName)
    save()
  }

  return {
    category,
    status,
    currentQuestion,
    selectedOptionId,
    lastResult,
    score,
    summary,
    submitted,
    isAnswering,
    error,
    hasSession,
    isSessionLost,
    startSession,
    fetchQuestion,
    resume,
    submitAnswer,
    advance,
    submitScore,
    retry,
    reset,
  }
})
