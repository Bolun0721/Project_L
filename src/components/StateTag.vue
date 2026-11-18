<script setup>
import { computed } from 'vue'

/**
 * 状态框：实线 = 生效中；虚线 = 后台 / 已收回；黄块 = 需要看一眼（逾期）。
 * 红色只留给删除，所以这里不出现红色。
 */
const props = defineProps({
  status: { type: String, required: true },
  labels: { type: Object, default: () => ({}) }
})

const MAP = {
  borrowing: { label: '在借', cls: '' },
  overdue: { label: '逾期', cls: 'is-alert' },
  returned: { label: '已归还', cls: 'is-hidden' },
  available: { label: '可借', cls: '' },
  out: { label: '已借完', cls: 'is-draft' },
  off: { label: '下架', cls: 'is-hidden' },
  active: { label: '启用', cls: '' },
  disabled: { label: '停用', cls: 'is-draft' }
}

const meta = computed(() => {
  const hit = MAP[props.status] || { label: props.status, cls: '' }
  return { label: props.labels[props.status] || hit.label, cls: hit.cls }
})
</script>

<template>
  <span class="ef-state" :class="meta.cls">{{ meta.label }}</span>
</template>
