<script setup>
import { computed } from 'vue'

const props = defineProps({
  // 已选中的食材/步骤：{ name, values: [荒诞指数, 仪式感, 难吃程度], note, sourceIndex }
  items: {
    type: Array,
    default: () => []
  }
})

const PALETTE_VARS = [
  '--aqua-600',
  '--aqua-400',
  '--aqua-300',
  '--clay-500',
  '--clay-400',
  '--clay-300'
]

const PI = Math.PI

function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

function round(value, digits = 2) {
  const factor = 10 ** digits
  return Math.round((value + Number.EPSILON) * factor) / factor
}

// 稳定映射：荒诞指数与仪式感决定基准半径 aᵢ，难吃程度决定振幅 bᵢ
// 数值只服务于视觉叙事，不代表真实食品指标
function coefficients(item) {
  const values = Array.isArray(item?.values) ? item.values : []
  const absurd = clamp(Number(values[0]) || 0, 0, 100)
  const ritual = clamp(Number(values[1]) || 0, 0, 100)
  const disgust = clamp(Number(values[2]) || 0, 0, 100)
  const base = (absurd + ritual) / 2
  return {
    a: round(0.4 + (base / 100) * 1.6, 2),
    b: round(0.2 + (disgust / 100) * 1.8, 2)
  }
}

// 只计算定积分：1/2 ∫₀^(π/2) (a + b sinθ)² dθ = πa²/4 + ab + πb²/8
function integralValue({ a, b }) {
  return (PI / 4) * a * a + a * b + (PI / 8) * b * b
}

function format(value) {
  return round(value, 2).toFixed(2)
}

const entries = computed(() =>
  props.items.map((item, index) => {
    const sourceIndex = item?.sourceIndex ?? index
    const { a, b } = coefficients(item)
    // 先按展示精度取整，再求和，保证 S 与逐项可见结果相加一致
    const value = round(integralValue({ a, b }), 2)
    return {
      key: `${sourceIndex}-${item?.name ?? index}`,
      name: item?.name ?? '未命名食材',
      color: `var(${PALETTE_VARS[sourceIndex % PALETTE_VARS.length]})`,
      a: format(a),
      b: format(b),
      value: value.toFixed(2),
      rawValue: value
    }
  })
)

const count = computed(() => entries.value.length)

const total = computed(() =>
  format(entries.value.reduce((sum, entry) => sum + entry.rawValue, 0))
)
</script>

<template>
  <section class="polar-integral" aria-labelledby="polar-integral-title">
    <h3 id="polar-integral-title" class="polar-integral-title">极坐标定积分 · 难吃程度</h3>

    <p v-if="count === 0" class="polar-integral-empty">
      选中任意材料或步骤，这里会为它写下一个极坐标定积分。
    </p>

    <template v-else>
      <div class="polar-integral-total" role="status" aria-live="polite">
        <span class="polar-integral-sigma">S = Σ<sub>i</sub> A<sub>i</sub></span>
        <span class="polar-integral-total-value">
          = <strong>{{ total }}</strong>
        </span>
        <span class="polar-integral-count">已选 {{ count }} 项</span>
      </div>

      <p class="polar-integral-rule">
        A<sub>i</sub> = 1/2 ∫<sub>0</sub><sup>π/2</sup> r<sub>i</sub>(θ)² dθ
      </p>

      <ul class="polar-integral-list">
        <li
          v-for="entry in entries"
          :key="entry.key"
          class="polar-integral-item"
          :style="{ '--item-color': entry.color }"
        >
          <div class="polar-integral-head">
            <span class="polar-integral-swatch" aria-hidden="true"></span>
            <span class="polar-integral-name">{{ entry.name }}</span>
          </div>
          <p class="polar-integral-formula">
            r<sub>i</sub>(θ) = a<sub>i</sub> + b<sub>i</sub> sin(θ) = {{ entry.a }} + {{ entry.b }} sin(θ)
          </p>
          <p class="polar-integral-formula">
            A<sub>i</sub> = 1/2 ∫<sub>0</sub><sup>π/2</sup> ({{ entry.a }} + {{ entry.b }} sin θ)² dθ = {{ entry.value }}
          </p>
        </li>
      </ul>
    </template>
  </section>
</template>
