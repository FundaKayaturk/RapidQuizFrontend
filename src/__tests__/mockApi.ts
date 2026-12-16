import { vi } from 'vitest'

type Reply = unknown | ((body: unknown) => unknown)

export class HttpError {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details: Record<string, unknown> = {},
  ) {}
}

/**
 * fetch'i "METOT /yol" -> yanıt tablosuyla değiştirir. Yanıt bir fonksiyonsa istek gövdesiyle
 * çağrılır; HttpError döndürmek hata yanıtı, fırlatmak bağlantı kopması demektir.
 */
export function mockApi(replies: Record<string, Reply>) {
  const fetchMock = vi.fn(async (url: string, init: RequestInit) => {
    const key = `${init.method} ${url.replace('http://api.test', '')}`
    if (!(key in replies)) throw new Error(`Beklenmeyen istek: ${key}`)
    const reply = replies[key]
    const body = init.body ? JSON.parse(init.body as string) : undefined
    const data = typeof reply === 'function' ? reply(body) : reply
    if (data instanceof HttpError) {
      const error = { code: data.code, message: data.code, details: data.details }
      return new Response(JSON.stringify({ error }), { status: data.status })
    }
    return new Response(JSON.stringify(data), { status: 200 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export const SESSION = {
  session_id: 'abc',
  session_token: 'gizli',
  category: { slug: 'software', name: 'Yazılım' },
  total_questions: 2,
  seconds_per_question: 5,
  expires_at: '2026-12-16T10:10:00Z',
}

export function question(index: number, remaining_ms = 5000) {
  return {
    index,
    total: 2,
    question: { id: index, text: `Soru ${index}?` },
    options: [1, 2, 3, 4].map((n) => ({ id: index * 10 + n, text: `Seçenek ${n}` })),
    time_limit_ms: 5000,
    remaining_ms,
    served_at: '2026-12-16T10:00:00Z',
  }
}

export const SUMMARY = {
  score: 132,
  correct_count: 1,
  total_time_ms: 3680,
  average_time_ms: 1840,
}

export function answerResult(index: number, changes = {}) {
  return {
    index,
    result: 'correct',
    correct_option_id: index * 10 + 1,
    time_ms: 1840,
    points: 132,
    score: 132,
    is_last: index === 1,
    summary: index === 1 ? SUMMARY : null,
    ...changes,
  }
}

export function sessionState(changes = {}) {
  return {
    session_id: 'abc',
    status: 'in_progress',
    category: SESSION.category,
    total_questions: 2,
    seconds_per_question: 5,
    current_index: 1,
    score: 132,
    expires_at: SESSION.expires_at,
    summary: null,
    ...changes,
  }
}
