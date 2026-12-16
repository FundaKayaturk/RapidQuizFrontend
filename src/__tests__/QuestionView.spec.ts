import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import App from '@/App.vue'
import router from '@/router'
import { useQuizStore } from '@/stores/quiz'

import { answerResult, HttpError, mockApi, question, SESSION, SUMMARY } from './mockApi'

let index: number
let sent: unknown[]
let wrapper: ReturnType<typeof mount>

beforeEach(() => {
  index = 0
  sent = []
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
    ],
  })
})

afterEach(() => wrapper.unmount())

async function openQuestion(replies: Parameters<typeof mockApi>[0] = {}) {
  mockApi({
    'GET /categories/': [],
    'POST /sessions/': SESSION,
    'GET /sessions/abc/question/': () => question(index),
    'POST /sessions/abc/answers/': (body: { option_id: number | null }) => {
      sent.push(body)
      const result = body.option_id === null ? { result: 'timeout', points: 0 } : {}
      const reply = answerResult(index, result)
      index += 1
      return reply
    },
    ...replies,
  })
  const pinia = createPinia()
  setActivePinia(pinia)
  await router.push('/leaderboard')
  await useQuizStore().startSession('software')
  await router.push('/play/software/q')
  wrapper = mount(App, { global: { plugins: [router, pinia] }, attachTo: document.body })
  await settle()
}

async function settle() {
  await flushPromises()
  // Ekranlar ihtiyaç olunca yüklenir
  await vi.dynamicImportSettled()
  for (let i = 0; i < 5; i++) await flushPromises()
}

async function pass(ms: number) {
  await vi.advanceTimersByTimeAsync(ms)
  await settle()
}

it('cevaptan sonra seçenekleri kilitler, 0,8 saniye sonra sıradaki soruya geçer', async () => {
  await openQuestion()
  await wrapper.findAll('.option')[0]!.trigger('click')
  await settle()
  expect(wrapper.findAll('.option').every((o) => o.attributes('disabled') === '')).toBe(true)
  expect(wrapper.find('.option.correct').text()).toContain('doğru cevap')
  expect(wrapper.find('.feedback').text()).toContain('+132')

  await pass(700)
  expect(wrapper.find('h1').text()).toBe('Soru 0?')
  await pass(200)
  expect(wrapper.find('h1').text()).toBe('Soru 1?')
  expect(wrapper.find('.option').attributes('disabled')).toBeUndefined()
})

it('süre dolunca boş cevap gönderir', async () => {
  await openQuestion()
  await pass(4900)
  expect(sent).toEqual([])
  await pass(150)
  expect(sent).toEqual([{ index: 0, option_id: null }])
  expect(wrapper.find('.feedback').text()).toBe('Süre doldu!')
})

it('yenilemede süreyi sunucunun bildirdiği yerden başlatır', async () => {
  await openQuestion({ 'GET /sessions/abc/question/': () => question(0, 1200) })
  expect(wrapper.find('.seconds').text()).toBe('2')
  await pass(1250)
  expect(sent).toHaveLength(1)
})

it.each([
  ['3', 3],
  ['b', 2],
])('%s tuşuyla cevap verilir', async (key, optionId) => {
  await openQuestion()
  window.dispatchEvent(new KeyboardEvent('keydown', { key }))
  await settle()
  expect(sent).toEqual([{ index: 0, option_id: optionId }])
})

it('ilgisiz tuşlar ve kısayollar cevap sayılmaz', async () => {
  await openQuestion()
  for (const init of [{ key: '5' }, { key: 'x' }, { key: 'Enter' }, { key: 'c', metaKey: true }]) {
    window.dispatchEvent(new KeyboardEvent('keydown', init))
  }
  await settle()
  expect(sent).toEqual([])
})

it('son sorudan sonra sonucu gösterir ve ismi kaydeder', async () => {
  let reply: unknown = new HttpError(400, 'validation_error', { player_name: ['Çok kısa.'] })
  await openQuestion({
    'POST /sessions/abc/score/': () => reply,
    'GET /leaderboard/software/': {
      category: SESSION.category,
      entries: [{ id: 7, rank: 1, player_name: 'Ece', ...SUMMARY, created_at: '' }],
    },
  })
  index = 1
  await useQuizStore().fetchQuestion()
  await settle()
  await wrapper.findAll('.option')[0]!.trigger('click')
  await settle()
  await pass(900)
  expect(router.currentRoute.value.name).toBe('result')
  expect(wrapper.text()).toContain('1,8 sn')

  await wrapper.find('input').setValue('E')
  await wrapper.find('form').trigger('submit')
  await settle()
  expect(wrapper.find('#name-message').text()).toBe('Çok kısa.')

  reply = { rank: 1, in_top_10: true, entry: { id: 7, player_name: 'Ece', ...SUMMARY } }
  await wrapper.find('form').trigger('submit')
  await settle()
  expect(router.currentRoute.value.path).toBe('/leaderboard/software')
  expect(wrapper.find('.row.mine').text()).toContain('Ece')
})

it('oyundan çıkarken onay ister', async () => {
  await openQuestion()
  const dialog = () => wrapper.find('dialog')
  const [stay, exit] = dialog().findAll('button')

  let navigation = router.push('/')
  await settle()
  expect(dialog().attributes('open')).toBeDefined()
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
  await stay!.trigger('click')
  await navigation
  expect(router.currentRoute.value.name).toBe('question')
  expect(sent).toEqual([])

  navigation = router.push('/')
  await settle()
  await exit!.trigger('click')
  await navigation
  expect(router.currentRoute.value.name).toBe('home')
  expect(useQuizStore().hasSession).toBe(false)
})

it('çıkış penceresi açıkken süre işler ve oyun ilerler', async () => {
  await openQuestion()
  void router.push('/')
  await settle()
  await pass(5100)
  expect(sent).toEqual([{ index: 0, option_id: null }])
  await pass(900)
  expect(wrapper.find('h1').text()).toBe('Soru 1?')
})
