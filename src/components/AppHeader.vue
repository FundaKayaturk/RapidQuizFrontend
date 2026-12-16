<script setup lang="ts">
import { Trophy } from '@lucide/vue'
</script>

<template>
  <header class="header">
    <RouterLink class="logo" :to="{ name: 'home' }">Rapid<span>Quiz</span></RouterLink>
    <RouterLink class="link" :to="{ name: 'leaderboard' }">
      <Trophy :size="20" aria-hidden="true" />
      Scoreboard
    </RouterLink>
  </header>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-2);
}

.logo,
.link {
  display: inline-flex;
  align-items: center;
  min-height: 48px;
  color: var(--color-text);
  font-family: var(--font-heading);
  text-decoration: none;
}

.logo {
  font-size: 24px;
  font-weight: 800;
}

.logo span {
  color: var(--color-primary);
}

.link {
  gap: var(--space-1);
  font-weight: 600;
}

.link:hover {
  color: var(--color-primary);
}
</style>
