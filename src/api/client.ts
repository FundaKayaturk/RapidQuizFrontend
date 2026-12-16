import type { components } from './schema'

type Schemas = components['schemas']

export type Category = Schemas['Category']
export type CategoryRef = Schemas['CategoryRef']
export type SessionCreated = Schemas['SessionCreated']
export type SessionState = Schemas['SessionState']
export type Question = Schemas['CurrentQuestion']
export type AnswerResult = Schemas['AnswerResult']
export type Summary = Schemas['Summary']
export type ScoreSubmitted = Schemas['ScoreSubmitted']
export type Leaderboard = Schemas['Leaderboard']
export type RankedEntry = Schemas['RankedEntry']

/** `code` sunucuyla sözleşmedir; `network_error` ise istemcinin kendi kodudur. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details: Record<string, unknown> = {},
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export interface SessionCredentials {
  sessionId: string
  sessionToken: string
}

interface RequestOptions {
  token?: string
  body?: unknown
  /** Ağ hatasında bir kez daha dene. Yalnızca tekrarı güvenli isteklerde kullanılır. */
  retry?: boolean
}

const REQUEST_TIMEOUT_MS = 8000
const RETRY_DELAY_MS = 300

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let response: Response
  try {
    response = await send(path, options)
  } catch {
    if (!options.retry) throw networkError()
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
    response = await send(path, options).catch(() => {
      throw networkError()
    })
  }

  const data = await response.json().catch(() => null)
  if (response.ok && data !== null) return data as T

  const error = data?.error
  throw new ApiError(
    error?.code ?? 'server_error',
    error?.message ?? 'Bir şeyler ters gitti. Lütfen tekrar dene.',
    error?.details,
  )
}

function send(path: string, { token, body }: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {
    'X-Client-Platform': 'web',
    'X-Client-Version': __APP_VERSION__,
  }
  if (token) headers.Authorization = `Session ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  return fetch(import.meta.env.VITE_API_BASE_URL + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  })
}

function networkError() {
  return new ApiError('network_error', 'Bağlantı koptu. İnternetini kontrol edip tekrar dene.')
}

export const api = {
  categories: () => request<Category[]>('/categories/', { retry: true }),

  startSession: (category: string) => request<SessionCreated>('/sessions/', { body: { category } }),

  sessionState: ({ sessionId, sessionToken }: SessionCredentials) =>
    request<SessionState>(`/sessions/${sessionId}/`, { token: sessionToken, retry: true }),

  question: ({ sessionId, sessionToken }: SessionCredentials) =>
    request<Question>(`/sessions/${sessionId}/question/`, { token: sessionToken, retry: true }),

  // Sunucu aynı cevabın ve aynı ismin tekrarında kayıtlı sonucu döndürür, tekrar güvenlidir.
  submitAnswer: (
    { sessionId, sessionToken }: SessionCredentials,
    index: number,
    optionId: number | null,
  ) =>
    request<AnswerResult>(`/sessions/${sessionId}/answers/`, {
      token: sessionToken,
      body: { index, option_id: optionId },
      retry: true,
    }),

  submitScore: ({ sessionId, sessionToken }: SessionCredentials, playerName: string) =>
    request<ScoreSubmitted>(`/sessions/${sessionId}/score/`, {
      token: sessionToken,
      body: { player_name: playerName },
      retry: true,
    }),

  leaderboard: (category: string) =>
    request<Leaderboard>(`/leaderboard/${encodeURIComponent(category)}/`, { retry: true }),
}
