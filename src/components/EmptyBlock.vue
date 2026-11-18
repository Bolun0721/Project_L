<script setup>
defineProps({
  text: { type: String, required: true }
})
</script>

<template>
  <div class="ef-empty-block">
    <p>{{ text }}</p>
    <slot />
  </div>
</template>
