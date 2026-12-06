<script setup>
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch
} from 'vue'
import * as echarts from 'echarts/core'
import { RadarChart } from 'echarts/charts'
import { LegendComponent, RadarComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import SvgCollapse from './SvgCollapse.vue'
import PolarIntegralSummary from './PolarIntegralSummary.vue'

// Three.js 只在第一次进入三维视图时下载，首屏仍然只有 ECharts
const ThreeIntegralScene = defineAsyncComponent(() => import('./ThreeIntegralScene.vue'))

echarts.use([RadarChart, RadarComponent, LegendComponent, TooltipComponent, CanvasRenderer])

const props = defineProps({
  // 每项：{ name: 材料/步骤名, values: [荒诞指数, 仪式感, 难吃程度], note: 荒诞注解 }
  items: {
    type: Array,
    default: () => []
  }
})

const DIMENSIONS = ['荒诞指数', '仪式感', '难吃程度']
const PALETTE_VARS = [
  '--aqua-600',
  '--aqua-400',
  '--aqua-300',
  '--clay-500',
  '--clay-400',
  '--clay-300'
]

const chartEl = ref(null)
const chart = shallowRef(null)
const selectedIndices = ref([])
const reducedMotion = ref(false)
const sceneFailed = ref(false)
const webglMessage = ref('')

const hasItems = computed(() => props.items.length > 0)
const selectedCount = computed(() => selectedIndices.value.length)
const phase = computed(() => {
  if (selectedCount.value === 0) return 'idle'
  if (hasItems.value && selectedCount.value >= props.items.length) return 'collapsing'
  return 'integrating'
})

const selectedItems = computed(() =>
  selectedIndices.value
    .map((sourceIndex) => {
      const item = props.items[sourceIndex]
      return item ? { ...item, sourceIndex } : null
    })
    .filter(Boolean)
)

const integralEntries = computed(() =>
  selectedItems.value.map((item) => ({
    ...item,
    color: `var(${PALETTE_VARS[item.sourceIndex % PALETTE_VARS.length]})`,
    score: Math.round(
      (item.values?.[0] ?? 0) * 0.5 +
        (item.values?.[1] ?? 0) * 0.3 +
        (item.values?.[2] ?? 0) * 0.2
    )
  }))
)

const caption = computed(() => {
  if (!hasItems.value) return '没有食材，也没有结论。'
  if (phase.value === 'collapsing') {
    return '六项全部选中：难吃程度积分收束成图标，并完成了一次回弹。点“重新开始”可以再来一遍。'
  }
  if (phase.value === 'integrating') {
    const names = selectedItems.value.map((item) => item.name).join('、')
    return `已选中 ${selectedCount.value} / ${props.items.length} 项：${names}。继续点选，曲线和积分面积会继续生长。`
  }
  return '点击任意材料、步骤或图表节点，进入三维难吃程度积分；六项全选后会收束成图标。'
})

let resizeObserver = null
let motionQuery = null

function readPalette() {
  const styles = getComputedStyle(document.documentElement)
  return PALETTE_VARS.map((name) => styles.getPropertyValue(name).trim() || '#2A778C')
}

function buildOption() {
  const palette = readPalette()
  const prefersReducedMotion =
    motionQuery?.matches ??
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const hasSelection = selectedIndices.value.length > 0
  const selectedSet = new Set(selectedIndices.value)
  const narrow = window.innerWidth < 480

  return {
    animation: !prefersReducedMotion,
    animationDuration: 600,
    animationDurationUpdate: 240,
    color: palette,
    textStyle: {
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      color: '#466366'
    },
    tooltip: {
      trigger: 'item',
      backgroundColor: '#FFFFFF',
      borderColor: '#B9DFE8',
      textStyle: { color: '#182A2C' },
      formatter: (params) => {
        const item = props.items[params.dataIndex]
        if (!item) return ''
        const lines = DIMENSIONS.map(
          (label, index) => `${label}：${item.values[index]} 分`
        )
        return `<strong>${item.name}</strong><br>${lines.join('<br>')}<br><em>${item.note}</em>`
      }
    },
    legend: {
      bottom: 0,
      type: 'scroll',
      icon: 'roundRect',
      itemWidth: 12,
      itemHeight: 8,
      itemGap: narrow ? 8 : 10,
      textStyle: { color: '#466366', fontSize: narrow ? 11 : 12 }
    },
    radar: {
      center: ['50%', narrow ? '43%' : '46%'],
      radius: narrow ? '52%' : '62%',
      splitNumber: 4,
      indicator: DIMENSIONS.map((name) => ({ name, max: 100 })),
      axisName: {
        color: '#334E51',
        fontSize: narrow ? 11 : 12
      },
      splitLine: { lineStyle: { color: '#E3EBEB' } },
      splitArea: {
        areaStyle: { color: ['#FBFAF7', '#F0F8FA'] }
      },
      axisLine: { lineStyle: { color: '#C9D7D8' } }
    },
    series: [
      {
        name: '本菜谱的科学性',
        type: 'radar',
        symbol: 'circle',
        emphasis: {
          focus: 'series',
          lineStyle: { width: 3 }
        },
        data: props.items.map((item, index) => {
          const emphasized = !hasSelection || selectedSet.has(index)
          const color = palette[index % palette.length]
          return {
            name: item.name,
            value: item.values,
            itemStyle: {
              color,
              opacity: emphasized ? 1 : 0.25
            },
            lineStyle: {
              color,
              width: emphasized && hasSelection ? 3 : 2,
              opacity: emphasized ? 1 : 0.22
            },
            areaStyle: {
              color,
              opacity: emphasized ? (hasSelection ? 0.22 : 0.1) : 0.02
            },
            symbolSize: emphasized && hasSelection ? 6 : 4
          }
        })
      }
    ]
  }
}

function applyOption() {
  if (!chart.value) return
  chart.value.setOption(buildOption(), { notMerge: false })
}

function isSelected(index) {
  return selectedIndices.value.includes(index)
}

function toggleSelection(index) {
  if (index < 0 || index >= props.items.length) return
  const next = new Set(selectedIndices.value)
  if (next.has(index)) {
    next.delete(index)
  } else {
    next.add(index)
  }
  selectedIndices.value = Array.from(next).sort((a, b) => a - b)
}

function handleChartClick(params) {
  if (params?.seriesType !== 'radar') return
  if (typeof params.dataIndex !== 'number') return
  toggleSelection(params.dataIndex)
}

function resetSelections() {
  selectedIndices.value = []
  sceneFailed.value = false
  webglMessage.value = ''
  nextTick(() => {
    applyOption()
    chart.value?.resize()
  })
}

function handleWebglError(message) {
  sceneFailed.value = true
  webglMessage.value = message || '当前环境无法启动 WebGL。'
}

function handleResize() {
  if (!chart.value) return
  if (!chartEl.value || chartEl.value.clientWidth === 0) return
  chart.value.resize()
}

function handleMotionChange(event) {
  reducedMotion.value = event.matches
  applyOption()
}

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion.value = motionQuery.matches
  motionQuery.addEventListener?.('change', handleMotionChange)

  if (!hasItems.value || !chartEl.value) return

  chart.value = echarts.init(chartEl.value)
  chart.value.setOption(buildOption())
  chart.value.on('click', handleChartClick)

  resizeObserver = new ResizeObserver(handleResize)
  resizeObserver.observe(chartEl.value)
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  window.removeEventListener('resize', handleResize)
  motionQuery?.removeEventListener?.('change', handleMotionChange)
  motionQuery = null
  chart.value?.off('click', handleChartClick)
  chart.value?.dispose()
  chart.value = null
})

watch(selectedIndices, applyOption)

watch(
  () => props.items,
  () => {
    const valid = selectedIndices.value.filter((index) => index < props.items.length)
    if (valid.length !== selectedIndices.value.length) {
      selectedIndices.value = valid
    }
    applyOption()
  },
  { deep: true }
)
</script>

<template>
  <section class="absurdity" aria-labelledby="absurdity-title">
    <h2 id="absurdity-title">本菜谱的科学性（未经科学验证）</h2>
    <p class="absurdity-hint">
      三个荒诞维度 × 一堆来路不明的食材。先看雷达图，再点任意一项，进入三维难吃程度积分。
    </p>

    <template v-if="hasItems">
      <div class="chart-controls" role="group" aria-label="选择要积分的荒诞食材">
        <button
          v-for="(item, index) in items"
          :key="item.name"
          type="button"
          class="chart-chip"
          :aria-pressed="isSelected(index)"
          @click="toggleSelection(index)"
        >
          {{ item.name }}
        </button>
      </div>

      <div class="absurdity-status">
        <span class="absurdity-count" aria-live="polite">
          已选 {{ selectedCount }} / {{ items.length }}
          <template v-if="phase === 'collapsing'">· 积分收束</template>
        </span>
        <button
          v-if="phase !== 'idle'"
          type="button"
          class="integral-reset integral-reset--inline"
          @click="resetSelections"
        >
          重置
        </button>
      </div>

      <div class="integral-stage" :class="`integral-stage--${phase}`">
        <div
          v-show="phase === 'idle'"
          ref="chartEl"
          class="chart-canvas"
          role="img"
          aria-label="雷达图：按荒诞指数、仪式感、难吃程度三个维度比较菜谱中的材料与步骤，全部数据均为虚构。"
        ></div>

        <template v-if="phase !== 'idle'">
          <ThreeIntegralScene
            v-if="!sceneFailed"
            :items="selectedItems"
            :reduced-motion="reducedMotion"
            @webgl-error="handleWebglError"
          />

          <div v-else class="integral-fallback" role="status">
            <p class="integral-fallback-title">三维场景没有点亮，但积分依然成立。</p>
            <p class="integral-fallback-copy">
              {{ webglMessage }} 下面是同一组虚构积分的二维摘要，选择与重置仍然可用。
            </p>
          </div>

          <SvgCollapse
            v-if="phase === 'collapsing'"
            :active="true"
            :reduced-motion="reducedMotion"
            @reset="resetSelections"
          />
        </template>
      </div>

      <PolarIntegralSummary :items="selectedItems" />

      <ul v-if="phase !== 'idle'" class="integral-panel" aria-label="已选项目的虚构难吃程度积分">
        <li
          v-for="entry in integralEntries"
          :key="entry.name"
          class="integral-entry"
          :style="{ '--item-color': entry.color }"
        >
          <span class="integral-swatch" aria-hidden="true"></span>
          <span class="integral-name">{{ entry.name }}</span>
          <span class="integral-score">加权 {{ entry.score }}</span>
          <span class="integral-note">{{ entry.note }}</span>
        </li>
      </ul>

      <p class="chart-caption" aria-live="polite">{{ caption }}</p>
    </template>

    <p v-else class="chart-fallback">暂无荒诞食材，图表保持沉默。</p>
  </section>
</template>
