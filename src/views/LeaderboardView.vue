<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'

import { api, ApiError, type Leaderboard } from '@/api/client'
import AppHeader from '@/components/AppHeader.vue'
import ErrorPanel from '@/components/ErrorPanel.vue'
import LeaderboardRow from '@/components/LeaderboardRow.vue'
import { useCategoriesStore } from '@/stores/categories'
import { useQuizStore } from '@/stores/quiz'

const props = defineProps<{ category?: string }>()

const categories = useCategoriesStore()
const quiz = useQuizStore()
const board = ref<Leaderboard | null>(null)
const error = ref<ApiError | null>(null)
const tabs = useTemplateRef('tabs')

const slug = computed(() => props.category || categories.items[0]?.slug)

/** Oyuncunun az önce kaydettiği skor, yalnızca kendi kategorisinde gösterilir. */
const mine = computed(() => (quiz.category?.slug === slug.value ? quiz.submitted : null))
const isMineListed = computed(() =>
  board.value?.entries.some((entry) => entry.id === mine.value?.entry.id),
)

onMounted(categories.load)
watch(slug, load, { immediate: true })

// Dar ekranda sekmeler yana kayar; seçili olan görünür kalsın.
watch([slug, tabs], async () => {
  await nextTick()
  const active = tabs.value?.querySelector<HTMLElement>('[aria-current]')
  if (tabs.value && active) tabs.value.scrollLeft = active.offsetLeft - 16
})

async function load() {
  const requested = slug.value
  board.value = null
  error.value = null
  if (!requested) return
  try {
    const response = await api.leaderboard(requested)
    // Sekmeler hızlı değiştirilirse geç gelen eski yanıt yok sayılır.
    if (requested === slug.value) board.value = response
  } catch (cause) {
    if (!(cause instanceof ApiError)) throw cause
    if (requested === slug.value) error.value = cause
  }
}

async function retry() {
  await categories.load()
  await load()
}
</script>

<template>
  <div class="page page--narrow">
    <AppHeader />
    <main>
      <h1>Scoreboard</h1>

      <nav v-if="categories.items.length" ref="tabs" class="tabs" aria-label="Kategoriler">
        <RouterLink
          v-for="item in categories.items"
          :key="item.slug"
          :to="{ name: 'leaderboard', params: { category: item.slug } }"
          :aria-current="item.slug === slug ? 'page' : undefined"
          replace
        >
          {{ item.name }}
        </RouterLink>
      </nav>

      <ErrorPanel
        v-if="error ?? categories.error"
        :message="(error ?? categories.error)!.message"
        @action="retry"
      />
      <p v-else-if="!board" class="note" role="status">Skorlar geliyor...</p>
      <template v-else>
        <p v-if="mine" class="note">
          {{ mine.in_top_10 ? "Süper! İlk 10'dasın." : 'Skorun kaydedildi.' }}
          Sıran: <strong>{{ mine.rank }}</strong>
        </p>
        <ol v-if="board.entries.length">
          <LeaderboardRow
            v-for="entry in board.entries"
            :key="entry.id"
            :rank="entry.rank"
            :entry="entry"
            :is-mine="entry.id === mine?.entry.id"
          />
        </ol>
        <p v-else class="note">Henüz skor yok. İlk sen ol!</p>
        <ol v-if="mine && !isMineListed" class="own" aria-label="Senin sıran">
          <LeaderboardRow :rank="mine.rank" :entry="mine.entry" is-mine />
        </ol>
      </template>

      <RouterLink
        v-if="slug"
        class="button play"
        :to="{ name: 'prepare', params: { category: slug } }"
      >
        {{ mine ? 'Tekrar oyna' : 'Bu kategoride oyna' }}
      </RouterLink>
    </main>
  </div>
</template>

<style scoped>
h1 {
  font-size: 32px;
}

.tabs {
  position: relative;
  display: flex;
  gap: var(--space-1);
  margin: var(--space-2) calc(-1 * var(--space-2));
  padding: 4px var(--space-2);
  overflow-x: auto;
  scrollbar-width: none;
}

.tabs a {
  display: inline-flex;
  flex: none;
  align-items: center;
  min-height: 48px;
  padding: 0 var(--space-2);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text);
  font-weight: 600;
  text-decoration: none;
}

.tabs a[aria-current] {
  background: var(--color-primary);
  color: #fff;
}

@media (min-width: 720px) {
  .tabs {
    flex-wrap: wrap;
  }
}

.note {
  margin-bottom: var(--space-2);
  font-size: 18px;
}

ol {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.own {
  margin-top: var(--space-2);
}

.play {
  width: 100%;
  margin-top: var(--space-3);
}
</style>
