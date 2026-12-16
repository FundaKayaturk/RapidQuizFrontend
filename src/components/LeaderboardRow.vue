<script setup lang="ts">
import { Medal } from '@lucide/vue'

import { formatNumber, formatSeconds } from '@/utils/format'

defineProps<{
  rank: number
  entry: { player_name: string; score: number; correct_count: number; total_time_ms: number }
  isMine?: boolean
}>()
</script>

<template>
  <li class="row" :class="[`rank-${rank}`, { mine: isMine }]">
    <span class="rank">
      <span class="sr-only">Sıra</span>
      <Medal v-if="rank <= 3" class="medal" :size="22" aria-hidden="true" />
      {{ rank }}
    </span>
    <span class="player">
      <span class="name">{{ entry.player_name }}<em v-if="isMine">Sen</em></span>
      <span class="detail">
        {{ entry.correct_count }} doğru, {{ formatSeconds(entry.total_time_ms) }}
      </span>
    </span>
    <span class="score">{{ formatNumber(entry.score) }}<span class="sr-only"> puan</span></span>
  </li>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 64px;
  padding: var(--space-1) var(--space-2);
  border: 2px solid transparent;
  border-radius: var(--radius-button);
  background: var(--color-surface);
}

.rank {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 48px;
  font-family: var(--font-heading);
  font-size: 18px;
  font-weight: 700;
}

.rank-1 .medal {
  color: #b7860b;
}

.rank-2 .medal {
  color: #6b7280;
}

.rank-3 .medal {
  color: #a0522d;
}

.player {
  display: grid;
  flex: 1;
  min-width: 0;
}

.name {
  overflow-wrap: anywhere;
  font-weight: 600;
}

.name em {
  margin-left: var(--space-1);
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--color-primary);
  color: #fff;
  font-size: 13px;
  font-style: normal;
}

.detail {
  color: var(--color-text-muted);
  font-size: 14px;
}

.score {
  font-family: var(--font-heading);
  font-size: 22px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.mine {
  border-color: var(--color-primary);
  background: color-mix(in srgb, var(--color-primary) 8%, white);
}
</style>
