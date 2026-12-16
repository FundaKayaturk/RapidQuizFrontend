import type { Page, Route } from '@playwright/test'

export const usesRealApi = !!process.env.E2E_REAL_API

const API = 'http://localhost:8000/api/v1'
const TOTAL = 20

const CATEGORIES = [
  ['software', 'Yazılım', 'code', '#7C3AED'],
  ['artificial-intelligence', 'Yapay Zeka', 'brain', '#0EA5E9'],
  ['computer-engineering', 'Bilgisayar Mühendisliği', 'cpu', '#FF5C8A'],
  ['principles', 'İlkeler', 'compass', '#10B981'],
  ['physics', 'Fizik', 'atom', '#F59E0B'],
].map(([slug, name, icon, color]) => ({
  slug,
  name,
  icon,
  color,
  description: 'Örnek konular, kısa bir açıklama',
  questions_per_quiz: TOTAL,
  seconds_per_question: 5,
}))

/**
 * Backend'in davranışını taklit eder: ilk seçenek her zaman doğrudur, süre gerçek saatle işler.
 * Kuralların kendisi backend testlerindedir; burada yalnızca ekranların akışı sınanır.
 */
export async function useFakeApi(page: Page) {
  if (usesRealApi) return
  const category = { slug: 'software', name: 'Yazılım' }
  let index = 0
  let score = 0
  let correct = 0
  let servedAt = 0
  const saved: Record<string, unknown>[] = []

  const summary = () =>
    index === TOTAL
      ? { score, correct_count: correct, total_time_ms: 36_800, average_time_ms: 1840 }
      : null

  const reply = (route: Route, json: unknown, status = 200) => {
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    return route.fulfill({ status, json, headers })
  }
  const fail = (route: Route, status: number, code: string, details = {}) =>
    reply(route, { error: { code, message: code, details } }, status)

  await page.route(`${API}/**`, async (route) => {
    const request = route.request()
    const path = request.url().replace(API, '')
    if (request.method() === 'OPTIONS') {
      const headers = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers':
          'authorization, content-type, x-client-platform, x-client-version',
      }
      return route.fulfill({ status: 204, headers })
    }
    if (path === '/categories/') return reply(route, CATEGORIES)
    if (path.startsWith('/leaderboard/')) {
      const entries = saved.map((entry, i) => ({ rank: i + 1, ...entry }))
      return reply(route, { category, entries })
    }
    if (path === '/sessions/') {
      index = score = correct = servedAt = 0
      const expires_at = '2099-01-01T00:00:00Z'
      const session = { session_id: 'e2e', session_token: 'e2e', category, expires_at }
      return reply(route, { ...session, total_questions: TOTAL, seconds_per_question: 5 }, 201)
    }
    if (path === '/sessions/e2e/') {
      return reply(route, {
        session_id: 'e2e',
        status: index === TOTAL ? 'completed' : 'in_progress',
        category,
        total_questions: TOTAL,
        seconds_per_question: 5,
        current_index: index,
        score,
        expires_at: '2099-01-01T00:00:00Z',
        summary: summary(),
      })
    }
    if (path === '/sessions/e2e/question/') {
      servedAt ||= Date.now()
      return reply(route, {
        index,
        total: TOTAL,
        question: { id: index, text: `${index + 1}. örnek soru: hangisi doğrudur?` },
        options: [1, 2, 3, 4].map((n) => ({ id: index * 10 + n, text: `Seçenek ${n}` })),
        time_limit_ms: 5000,
        remaining_ms: Math.max(0, 5000 - (Date.now() - servedAt)),
        served_at: new Date(servedAt).toISOString(),
      })
    }
    if (path === '/sessions/e2e/answers/') {
      const { option_id } = request.postDataJSON()
      const isCorrect = option_id === index * 10 + 1
      const result = option_id === null ? 'timeout' : isCorrect ? 'correct' : 'wrong'
      const answered = index
      if (isCorrect) {
        score += 132
        correct += 1
      }
      index += 1
      servedAt = 0
      return reply(route, {
        index: answered,
        result,
        correct_option_id: answered * 10 + 1,
        time_ms: 1840,
        points: isCorrect ? 132 : 0,
        score,
        is_last: index === TOTAL,
        summary: summary(),
      })
    }
    if (path === '/sessions/e2e/score/') {
      const { player_name } = request.postDataJSON()
      if (player_name.length < 2) {
        const player_name = ['İsim 2-20 karakter olmalı.']
        return fail(route, 400, 'validation_error', { player_name })
      }
      const created_at = '2026-12-16T10:00:00Z'
      const { score, correct_count, total_time_ms } = summary()!
      const entry = { id: 1, player_name, score, correct_count, total_time_ms, created_at }
      saved.push(entry)
      return reply(route, { rank: 1, in_top_10: true, entry }, 201)
    }
    return fail(route, 404, 'not_found')
  })
}
