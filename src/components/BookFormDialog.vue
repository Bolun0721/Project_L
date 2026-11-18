<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useBookStore } from '@/stores/book'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  book: { type: Object, default: null },
  categories: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:modelValue', 'saved'])

const bookStore = useBookStore()
const formRef = ref(null)
const busy = ref(false)

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

const isEdit = computed(() => Boolean(props.book?.id))

const blank = () => ({
  title: '',
  author: '',
  isbn: '',
  publisher: '',
  publishDate: '',
  categoryId: null,
  price: 0,
  total: 1,
  description: ''
})

const form = reactive(blank())

const rules = {
  title: [{ required: true, message: '请填写书名', trigger: 'blur' }],
  author: [{ required: true, message: '请填写作者', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择分类', trigger: 'change' }],
  total: [{ required: true, message: '馆藏至少 1 册', trigger: 'blur' }]
}

watch(visible, (open) => {
  if (!open) return
  Object.assign(form, blank())
  if (props.book) {
    Object.assign(form, {
      title: props.book.title,
      author: props.book.author,
      isbn: props.book.isbn,
      publisher: props.book.publisher,
      publishDate: props.book.publishDate,
      categoryId: props.book.categoryId,
      price: props.book.price,
      total: props.book.total,
      description: props.book.description
    })
  }
  formRef.value?.clearValidate()
})

async function submit() {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  busy.value = true
  try {
    if (isEdit.value) {
      await bookStore.update(props.book.id, { ...form })
      ElMessage.success('图书信息已更新')
    } else {
      await bookStore.create({ ...form })
      ElMessage.success('图书已入库')
    }
    visible.value = false
    emit('saved')
  } catch {
    /* 错误提示由拦截器统一给出 */
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="isEdit ? '编辑图书' : '新增图书'"
    width="560px"
    append-to-body
    :close-on-click-modal="false"
  >
    <p class="ef-eyebrow slash dlg-eyebrow">{{ isEdit ? 'Edit Book' : 'New Book' }}</p>
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" @submit.prevent>
      <el-form-item label="书名" prop="title">
        <el-input v-model="form.title" maxlength="60" placeholder="例如：Vue.js 设计与实现" />
      </el-form-item>
      <div class="form-row">
        <el-form-item label="作者" prop="author">
          <el-input v-model="form.author" maxlength="40" />
        </el-form-item>
        <el-form-item label="ISBN">
          <el-input v-model="form.isbn" maxlength="20" placeholder="13 位数字" />
        </el-form-item>
      </div>
      <div class="form-row">
        <el-form-item label="分类" prop="categoryId">
          <el-select v-model="form.categoryId" placeholder="选择分类" style="width: 100%">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="馆藏册数" prop="total">
          <el-input-number v-model="form.total" :min="1" :max="99" style="width: 100%" />
        </el-form-item>
      </div>
      <div class="form-row">
        <el-form-item label="出版社">
          <el-input v-model="form.publisher" maxlength="40" />
        </el-form-item>
        <el-form-item label="出版日期">
          <el-date-picker
            v-model="form.publishDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="选择日期"
            style="width: 100%"
          />
        </el-form-item>
      </div>
      <div class="form-row">
        <el-form-item label="定价（元）">
          <el-input-number v-model="form.price" :min="0" :precision="2" :step="5" style="width: 100%" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="form.description" maxlength="80" />
        </el-form-item>
      </div>
    </el-form>

    <template #footer>
      <button class="ef-btn" type="button" @click="visible = false">取消</button>
      <button class="ef-btn go" type="button" :aria-busy="busy" :disabled="busy" @click="submit">
        {{ busy ? '保存中' : '保存' }}
      </button>
    </template>
  </el-dialog>
</template>

<style scoped>
.dlg-eyebrow {
  margin: 0 0 0.35rem;
}
.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 1rem;
}
@media (max-width: 520px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
