import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { useQuizStore } from '@/stores/quiz'

import {
  answerResult,
  HttpError,
  mockApi,
  question,
  SESSION,
  sessionState,
  SUMMARY,
} from './mockApi'

const QUESTION = 'GET /sessions/abc/question/'
const ANSWERS = 'POST /sessions/abc/answers/'
const STATE = 'GET /sessions/abc/'

beforeEach(() => setActivePinia(createPinia()))

async function startGame(replies: Parameters<typeof mockApi>[0] = {}) {
  const fetchMock = mockApi({
    'POST /sessions/': SESSION,
    [QUESTION]: question(0),
    [ANSWERS]: answerResult(0),
    ...replies,
  })
  const quiz = useQuizStore()
  await quiz.startSession('software')
  await quiz.fetchQuestion()
  return { quiz, fetchMock }
}

describe('oyun akışı', () => {
  it('başlar, cevaplar ve biter', async () => {
    let index = 0
    const { quiz, fetchMock } = await startGame({
      [QUESTION]: () => question(index),
      [ANSWERS]: () => answerResult(index),
    })
    expect(quiz.status).toBe('question')

    await quiz.submitAnswer(1)
    expect(quiz.status).toBe('feedback')
    expect(quiz.score).toBe(132)

    index = 1
    await quiz.advance()
    expect(quiz.currentQuestion?.index).toBe(1)
    expect(quiz.lastResult).toBeNull()

    await quiz.submitAnswer(null)
    await quiz.advance()
    expect(quiz.status).toBe('finished')
    expect(quiz.summary).toEqual(SUMMARY)

    const init = fetchMock.mock.calls[1]![1]
    expect(init.headers).toMatchObject({
      Authorization: 'Session gizli',
      'X-Client-Platform': 'web',
    })
  })

  it('çift tıklamada tek cevap gönderir', async () => {
    const { quiz, fetchMock } = await startGame()
    const before = fetchMock.mock.calls.length
    await Promise.all([quiz.submitAnswer(1), quiz.submitAnswer(2)])
    expect(fetchMock.mock.calls.length - before).toBe(1)
    expect(quiz.selectedOptionId).toBe(1)
  })

  it('son sorunun süresi sunucuda dolduysa özeti oturumdan alır', async () => {
    const { quiz } = await startGame({
      [QUESTION]: () => new HttpError(409, 'session_completed'),
      [STATE]: sessionState({ status: 'completed', summary: SUMMARY }),
    })
    expect(quiz.status).toBe('finished')
    expect(quiz.summary).toEqual(SUMMARY)
  })

  it('soru başka yerde kapandıysa sıradakine geçer', async () => {
    let index = 0
    const { quiz } = await startGame({
      [QUESTION]: () => question(index),
      [ANSWERS]: () => new HttpError(409, 'answer_out_of_order'),
    })
    index = 1
    await quiz.submitAnswer(1)
    expect(quiz.currentQuestion?.index).toBe(1)
    expect(quiz.isAnswering).toBe(false)
    expect(quiz.error).toBeNull()
  })
})

describe('bağlantı sorunları', () => {
  it('kopan cevabı bir kez kendiliğinden tekrar dener', async () => {
    let attempts = 0
    const { quiz } = await startGame({
      [ANSWERS]: () => {
        attempts += 1
        if (attempts === 1) throw new TypeError('ağ')
        return answerResult(0)
      },
    })
    await quiz.submitAnswer(1)
    expect(attempts).toBe(2)
    expect(quiz.status).toBe('feedback')
  })

  it('bağlantı gelmezse hata gösterir, retry aynı cevabı gönderir', async () => {
    let isOnline = false
    const sent: unknown[] = []
    const { quiz } = await startGame({
      [ANSWERS]: (body: unknown) => {
        if (!isOnline) throw new TypeError('ağ')
        sent.push(body)
        return answerResult(0)
      },
    })
    await quiz.submitAnswer(1)
    expect(quiz.error?.code).toBe('network_error')

    isOnline = true
    await quiz.retry()
    expect(sent).toEqual([{ index: 0, option_id: 1 }])
    expect(quiz.error).toBeNull()
    expect(quiz.status).toBe('feedback')
  })

  it('süresi dolan oturumu kayıp sayar', async () => {
    const { quiz } = await startGame({ [ANSWERS]: () => new HttpError(410, 'session_expired') })
    await quiz.submitAnswer(1)
    expect(quiz.isSessionLost).toBe(true)
  })

  it('eski turdan geç gelen yanıt yeni turu bozmaz', async () => {
    let finishFirst = (() => {}) as (session: unknown) => void
    let calls = 0
    mockApi({
      'POST /sessions/': () => {
        calls += 1
        if (calls > 1) return { ...SESSION, category: { slug: 'physics', name: 'Fizik' } }
        return new Promise((resolve) => (finishFirst = resolve))
      },
    })
    const quiz = useQuizStore()
    const first = quiz.startSession('software')
    await quiz.startSession('physics')
    finishFirst(SESSION)
    await first
    expect(quiz.category?.slug).toBe('physics')
  })
})

describe('sayfa yenileme', () => {
  it('kaldığı yerden devam eder', async () => {
    const { quiz } = await startGame({ [STATE]: sessionState() })
    expect(quiz.hasSession).toBe(true)

    setActivePinia(createPinia())
    const reloaded = useQuizStore()
    expect(reloaded.hasSession).toBe(true)
    await reloaded.resume()
    expect(reloaded.score).toBe(132)
    expect(reloaded.category?.name).toBe('Yazılım')
  })

  it('reset kaydı siler', async () => {
    const { quiz } = await startGame()
    quiz.reset()
    setActivePinia(createPinia())
    expect(useQuizStore().hasSession).toBe(false)
  })
})
