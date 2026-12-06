<script setup>
defineProps({
  // 制作步骤：纯文本列表
  items: {
    type: Array,
    default: () => []
  }
})
</script>

<template>
  <ul class="steps">
    <li v-for="(item, index) in items" :key="`step-${index}`">{{ item }}</li>
  </ul>
</template>
