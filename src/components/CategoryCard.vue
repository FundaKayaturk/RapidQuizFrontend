<script setup lang="ts">
import type { Category } from '@/api/client'

import CategoryIcon from './CategoryIcon.vue'

defineProps<{ category: Category }>()
</script>

<template>
  <RouterLink
    class="card"
    :to="{ name: 'prepare', params: { category: category.slug } }"
    :style="{ '--category-color': category.color }"
  >
    <span class="icon"><CategoryIcon :name="category.icon" :size="28" /></span>
    <span class="text">
      <span class="name">{{ category.name }}</span>
      <span class="description">{{ category.description }}</span>
    </span>
  </RouterLink>
</template>

<style scoped>
.card {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 100%;
  padding: var(--space-2);
  border-radius: var(--radius-card);
  background: color-mix(in srgb, var(--category-color) 18%, white);
  box-shadow: 0 4px 0 color-mix(in srgb, var(--category-color) 55%, white);
  color: var(--color-text);
  text-decoration: none;
  transition:
    transform 150ms,
    box-shadow 150ms;
}

.card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 0 color-mix(in srgb, var(--category-color) 70%, white);
}

.card:active {
  transform: translateY(4px);
  box-shadow: none;
}

.icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: var(--radius-button);
  background: var(--color-surface);
  color: color-mix(in srgb, var(--category-color) 80%, var(--color-text));
}

.text {
  display: grid;
  gap: 2px;
}

.name {
  font-family: var(--font-heading);
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
}

.description {
  font-size: 14px;
  line-height: 1.4;
}

@media (min-width: 720px) {
  .card {
    flex-direction: column;
    align-items: flex-start;
    padding: var(--space-3);
  }
}
</style>
