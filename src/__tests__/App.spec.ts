import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { expect, it } from 'vitest'

import App from '@/App.vue'
import router from '@/router'

import { mockApi } from './mockApi'

it('ana sayfada kategorileri listeler', async () => {
  mockApi({
    'GET /categories/': [
      { slug: 'software', name: 'Yazılım', description: 'Git', icon: 'code', color: '#7C3AED' },
      {
        slug: 'physics',
        name: 'Fizik',
        description: 'Optik',
        icon: 'bilinmeyen',
        color: '#F59E0B',
      },
    ],
  })
  await router.push('/')
  const wrapper = mount(App, { global: { plugins: [router, createPinia()] } })
  await flushPromises()
  const links = wrapper.findAll('main a')
  expect(links.map((link) => link.attributes('href'))).toEqual(['/play/software', '/play/physics'])
})
