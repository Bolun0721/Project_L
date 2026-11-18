<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getBooks } from '@/api/book'
import { getReaders } from '@/api/reader'
import { useBorrowStore } from '@/stores/borrow'

const props = defineProps({
  modelValue: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue', 'saved'])

const borrowStore = useBorrowStore()
const formRef = ref(null)
const busy = ref(false)
const loading = ref(false)
const readers = ref([])
const books = ref([])

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

const form = reactive({ readerId: null, bookId: null })

const selectedReader = computed(() => readers.value.find((r) => r.id === form.readerId))
const selectedBook = computed(() => books.value.find((b) => b.id === form.bookId))

const rules = {
  readerId: [{ required: true, message: '请选择读者', trigger: 'change' }],
  bookId: [{ required: true, message: '请选择图书', trigger: 'change' }]
}

const bookLabel = (b) => `《${b.title}》${b.author} · 可借 ${b.available}/${b.total}`

async function loadOptions() {
  loading.value = true
  try {
    const [r, b] = await Promise.all([
      getReaders({ status: 1 }),
      getBooks({ status: 1, pageSize: 200 })
    ])
    readers.value = r
    books.value = b.list.filter((x) => x.available > 0)
  } finally {
    loading.value = false
  }
}

watch(visible, (open) => {
  if (!open) return
  form.readerId = null
  form.bookId = null
  formRef.value?.clearValidate()
  loadOptions()
})

async function submit() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  busy.value = true
  try {
    await borrowStore.borrow({ ...form })
    ElMessage.success('已登记借出，借期 30 天')
    visible.value = false
    emit('saved')
  } catch {
    /* 规则类错误（额度、库存）由拦截器提示 */
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <el-dialog v-model="visible" title="办理借书" width="480px" append-to-body :close-on-click-modal="false">
    <p class="ef-eyebrow slash dlg-eyebrow">Lend Book</p>
    <el-form ref="formRef" v-loading="loading" :model="form" :rules="rules" label-position="top">
      <el-form-item label="读者" prop="readerId">
        <el-select v-model="form.readerId" filterable placeholder="按姓名或账号查找" style="width: 100%">
          <el-option
            v-for="r in readers"
            :key="r.id"
            :label="`${r.realName}（${r.username}）`"
            :value="r.id"
          >
            <span class="opt-line">
              <span>{{ r.realName }}</span>
              <span class="ef-field">{{ r.holding }} / {{ r.maxBorrow }}</span>
            </span>
          </el-option>
        </el-select>
      </el-form-item>

      <el-form-item label="图书" prop="bookId">
        <el-select v-model="form.bookId" filterable placeholder="按书名查找" style="width: 100%">
          <el-option v-for="b in books" :key="b.id" :label="bookLabel(b)" :value="b.id">
            <span class="opt-line">
              <span>{{ b.title }}</span>
              <span class="ef-field">{{ b.available }} / {{ b.total }}</span>
            </span>
          </el-option>
        </el-select>
      </el-form-item>

      <ul v-if="selectedReader || selectedBook" class="ef-ledger preview">
        <li v-if="selectedReader">
          <span>读者在借</span>
          <span class="ef-field">{{ selectedReader.holding }} / {{ selectedReader.maxBorrow }} 册</span>
        </li>
        <li v-if="selectedBook">
          <span>可借册数</span>
          <span class="ef-field" :class="{ warn: selectedBook.available === 0 }">
            {{ selectedBook.available }} / {{ selectedBook.total }}
          </span>
        </li>
        <li>
          <span>借期</span>
          <span class="ef-field">30 天，可续借 1 次</span>
        </li>
      </ul>
      <p v-if="!books.length && !loading" class="ef-notice" data-flag="注意">
        当前没有可借图书，先归还或入库新书。
      </p>
    </el-form>

    <template #footer>
      <button class="ef-btn" type="button" @click="visible = false">取消</button>
      <button class="ef-btn go" type="button" :aria-busy="busy" :disabled="busy" @click="submit">
        {{ busy ? '登记中' : '确认借出' }}
      </button>
    </template>
  </el-dialog>
</template>

<style scoped>
.dlg-eyebrow {
  margin: 0 0 0.35rem;
}
.preview {
  margin-top: 0.4rem;
}
.opt-line {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}
</style>
