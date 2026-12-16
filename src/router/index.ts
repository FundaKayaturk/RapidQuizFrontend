import { createRouter, createWebHistory } from 'vue-router'

import { useQuizStore } from '@/stores/quiz'
import HomeView from '@/views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (_to, _from, savedPosition) => savedPosition ?? { top: 0 },
  routes: [
    { path: '/', name: 'home', component: HomeView },
    {
      path: '/play/:category',
      name: 'prepare',
      component: () => import('@/views/PrepareView.vue'),
      meta: { title: 'Hazır mısın?' },
      props: true,
    },
    {
      path: '/play/:category/q',
      name: 'question',
      component: () => import('@/views/QuestionView.vue'),
      meta: { needsSession: true, title: 'Oyun' },
    },
    {
      path: '/result',
      name: 'result',
      component: () => import('@/views/ResultView.vue'),
      meta: { needsSession: true, title: 'Sonuç' },
    },
    {
      path: '/leaderboard/:category?',
      name: 'leaderboard',
      component: () => import('@/views/LeaderboardView.vue'),
      meta: { title: 'Scoreboard' },
      props: true,
    },
    { path: '/:pathMatch(.*)*', redirect: { name: 'home' } },
  ],
})

router.beforeEach((to) => {
  if (!to.meta.needsSession) return
  const quiz = useQuizStore()
  if (!quiz.hasSession) return { name: 'home' }
  // Elle yazılmış ya da eski bir adres: oturumun gerçek kategorisine yönlendir.
  if (to.name === 'question' && quiz.category && to.params.category !== quiz.category.slug) {
    return { name: 'question', params: { category: quiz.category.slug }, replace: true }
  }
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Rapid Quiz` : 'Rapid Quiz'
})

export default router
