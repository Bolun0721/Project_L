<script setup>
import { computed } from 'vue'

/**
 * 近 7 天借出量柱图：灰柱，最后一根（今天）用"当前位置"色，超过均值的挂黄块。
 * 数值来自借阅记录本身，不编造。
 */
const props = defineProps({
  data: { type: Array, default: () => [] },
  max: { type: Number, default: 1 }
})

const avg = computed(() => {
  if (!props.data.length) return 0
  return props.data.reduce((s, d) => s + d.count, 0) / props.data.length
})

const total = computed(() => props.data.reduce((s, d) => s + d.count, 0))

const bars = computed(() =>
  props.data.map((d, i) => ({
    ...d,
    v: Math.max(0.02, d.count / Math.max(1, props.max)),
    here: i === props.data.length - 1,
    over: d.count > avg.value && d.count > 0
  }))
)
</script>

<template>
  <div class="trend">
    <div class="trend-readout">
      <b>{{ total }}</b>
      <span class="ef-field">7 天借出 · 日均 {{ avg.toFixed(1) }}</span>
    </div>
    <ol class="ef-bars" aria-label="近 7 天每天借出的册数">
      <li
        v-for="bar in bars"
        :key="bar.date"
        :class="{ 'is-here': bar.here, 'is-over': bar.over }"
        :style="{ '--v': bar.v }"
        :title="`${bar.date} · ${bar.count} 册`"
      >
        <span>{{ bar.label }}<br />{{ bar.count }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.ef-bars {
  margin-bottom: 1.4rem;
}
</style>
