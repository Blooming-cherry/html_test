<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  active: {
    type: Boolean,
    default: false
  },
  reducedMotion: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['complete', 'reset'])

const settled = ref(false)
let completeTimer = 0

function scheduleCompletion() {
  window.clearTimeout(completeTimer)
  settled.value = false
  if (props.reducedMotion) {
    settled.value = true
    emit('complete')
    return
  }
  completeTimer = window.setTimeout(() => {
    settled.value = true
    emit('complete')
  }, 1100)
}

onMounted(() => {
  if (props.active) scheduleCompletion()
})

onBeforeUnmount(() => {
  window.clearTimeout(completeTimer)
})
</script>

<template>
  <div
    v-if="active"
    class="svg-collapse"
    role="group"
    aria-label="难吃程度积分完成，菜谱收束为一枚图标"
  >
    <div class="svg-collapse-card" :class="{ 'is-settled': settled }">
      <img
        src="/icon.svg"
        class="svg-collapse-icon"
        alt="六项荒诞数据积分后收束成的菜谱图标"
        width="240"
        height="240"
      >
      <p class="svg-collapse-copy">
        六项荒诞数据完成积分，收束成这枚图标。
        <span>它依然不能吃。</span>
      </p>
      <button type="button" class="integral-reset svg-collapse-reset" @click="emit('reset')">
        重新开始
      </button>
    </div>
  </div>
</template>
