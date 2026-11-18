import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getBorrows, borrowBook, returnBook, renewBook } from '@/api/borrow'

/** 借阅记录状态 + 借 / 还 / 续借动作 */
export const useBorrowStore = defineStore('borrow', () => {
  const list = ref([])
  const total = ref(0)
  const loading = ref(false)
  const summary = ref({ borrowing: 0, overdue: 0, returned: 0, all: 0 })

  async function fetchList(query) {
    loading.value = true
    try {
      const data = await getBorrows(query)
      list.value = data.list
      total.value = data.total
      summary.value = data.summary
    } finally {
      loading.value = false
    }
  }

  const borrow = (payload) => borrowBook(payload)
  const giveBack = (id) => returnBook(id)
  const renew = (id) => renewBook(id)

  return { list, total, loading, summary, fetchList, borrow, giveBack, renew }
})
