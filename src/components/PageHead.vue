<script setup>
defineProps({
  zh: { type: String, required: true },
  en: { type: String, default: '' },
  desc: { type: String, default: '' }
})
</script>

<template>
  <div class="page-head">
    <header class="ef-head">
      <h1>
        {{ zh }}
        <small v-if="en">{{ en }}</small>
      </h1>
      <p v-if="desc">{{ desc }}</p>
    </header>
    <div v-if="$slots.default" class="page-head-actions">
      <slot />
    </div>
  </div>
</template>
