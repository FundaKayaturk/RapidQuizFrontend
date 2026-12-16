import { defineStore } from 'pinia'
import { ref } from 'vue'

import { api, ApiError, type Category } from '@/api/client'

export const useCategoriesStore = defineStore('categories', () => {
  const items = ref<Category[]>([])
  const error = ref<ApiError | null>(null)
  const isLoading = ref(false)

  async function load() {
    if (items.value.length || isLoading.value) return
    isLoading.value = true
    error.value = null
    try {
      items.value = await api.categories()
    } catch (cause) {
      if (!(cause instanceof ApiError)) throw cause
      error.value = cause
    } finally {
      isLoading.value = false
    }
  }

  return { items, error, isLoading, load }
})
