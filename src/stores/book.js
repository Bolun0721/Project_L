import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getBooks, addBook, updateBook, deleteBook } from '@/api/book'
import { getCategories } from '@/api/category'

/**
 * 图书列表状态：检索条件、分页、分类字典。
 * 页面只调用这里的方法，不直接碰 axios。
 */
export const useBookStore = defineStore('book', () => {
  const list = ref([])
  const total = ref(0)
  const loading = ref(false)
  const categories = ref([])
  const lastQuery = ref({})

  async function fetchList(query) {
    loading.value = true
    lastQuery.value = { ...query }
    try {
      const data = await getBooks(query)
      list.value = data.list
      total.value = data.total
    } finally {
      loading.value = false
    }
  }

  async function fetchCategories(force = false) {
    if (categories.value.length && !force) return categories.value
    categories.value = await getCategories()
    return categories.value
  }

  async function create(payload) {
    const row = await addBook(payload)
    return row
  }

  async function update(id, payload) {
    return updateBook(id, payload)
  }

  async function remove(id) {
    return deleteBook(id)
  }

  return { list, total, loading, categories, lastQuery, fetchList, fetchCategories, create, update, remove }
})
