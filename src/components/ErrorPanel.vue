<script setup lang="ts">
defineProps<{ message: string; actionLabel?: string }>()
defineEmits<{ action: [] }>()
</script>

<template>
  <div class="panel" role="alert">
    <p>{{ message }}</p>
    <div class="actions">
      <button class="button" type="button" @click="$emit('action')">
        {{ actionLabel ?? 'Tekrar dene' }}
      </button>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.panel {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-card);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  font-size: 18px;
  text-align: center;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-1);
}
</style>
