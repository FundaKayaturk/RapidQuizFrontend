<script setup lang="ts">
import { onMounted } from 'vue'

import AppHeader from '@/components/AppHeader.vue'
import CategoryCard from '@/components/CategoryCard.vue'
import ErrorPanel from '@/components/ErrorPanel.vue'
import TimerRing from '@/components/TimerRing.vue'
import { useCategoriesStore } from '@/stores/categories'

const categories = useCategoriesStore()

onMounted(categories.load)
</script>

<template>
  <div class="page">
    <AppHeader />
    <main>
      <section class="hero">
        <div>
          <h1>20 soru.<br />Her birine 5 saniye.</h1>
          <p>Doğru bil, hızlı bil, ilk 10'a adını yazdır.</p>
        </div>
        <TimerRing class="hero-ring" :remaining-ms="5000" :limit-ms="5000" />
      </section>

      <h2 id="categories">Kategorini seç, başla</h2>
      <ErrorPanel
        v-if="categories.error"
        :message="categories.error.message"
        @action="categories.load"
      />
      <p v-else-if="categories.isLoading" role="status">Kategoriler geliyor...</p>
      <p v-else-if="!categories.items.length">Şu an oynanabilir kategori yok. Yakında dön!</p>
      <ul v-else class="cards" aria-labelledby="categories">
        <li v-for="category in categories.items" :key="category.slug">
          <CategoryCard :category="category" />
        </li>
      </ul>
    </main>
  </div>
</template>

<style scoped>
.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-card);
  background: var(--gradient-hero);
  color: #fff;
}

h1 {
  font-size: clamp(28px, 7vw, 52px);
  font-weight: 800;
}

.hero p {
  margin-top: var(--space-1);
  font-size: 16px;
}

.hero-ring {
  flex: none;
  --ring-size: 84px;
}

h2 {
  margin: var(--space-4) 0 var(--space-2);
  font-size: 24px;
}

.cards {
  display: grid;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 720px) {
  .hero {
    padding: var(--space-6);
  }

  .hero p {
    font-size: 20px;
  }

  .hero-ring {
    --ring-size: 176px;
  }

  .cards {
    grid-template-columns: repeat(6, 1fr);
  }

  .cards li {
    grid-column: span 2;
  }

  /* 5 kart: üstte üç, altta iki geniş */
  .cards li:nth-child(n + 4):nth-last-child(-n + 2) {
    grid-column: span 3;
  }
}
</style>
