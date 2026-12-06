<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import * as echarts from 'echarts/core'
import { RadarChart } from 'echarts/charts'
import { LegendComponent, RadarComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([RadarChart, RadarComponent, LegendComponent, TooltipComponent, CanvasRenderer])

const props = defineProps({
  // 每项：{ name: 材料/步骤名, values: [荒诞指数, 仪式感, 可食用性], note: 荒诞注解 }
  items: {
    type: Array,
    default: () => []
  }
})

const DIMENSIONS = ['荒诞指数', '仪式感', '可食用性']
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
const selected = ref(-1)

const hasItems = computed(() => props.items.length > 0)

const selectedItem = computed(() =>
  selected.value >= 0 ? props.items[selected.value] : null
)

const caption = computed(() => {
  if (!hasItems.value) {
    return '没有食材，也没有结论。'
  }
  const item = selectedItem.value
  if (item) {
    return `当前高亮：${item.name} —— ${item.note}`
  }
  return '点击任意材料、步骤或图表节点，看看它到底有多不科学。'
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
  const hasSelection = selected.value >= 0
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
          const emphasized = !hasSelection || selected.value === index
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

function selectByIndex(index) {
  if (index < 0 || index >= props.items.length) return
  selected.value = selected.value === index ? -1 : index
}

function handleChartClick(params) {
  if (params?.seriesType !== 'radar') return
  if (typeof params.dataIndex !== 'number') return
  selectByIndex(params.dataIndex)
}

function handleResize() {
  chart.value?.resize()
}

function handleMotionChange() {
  applyOption()
}

onMounted(() => {
  if (!hasItems.value || !chartEl.value) return

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionQuery.addEventListener?.('change', handleMotionChange)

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

watch(selected, applyOption)

watch(
  () => props.items,
  () => {
    if (selected.value >= props.items.length) {
      selected.value = -1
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
      三个荒诞维度 × 一堆来路不明的食材。纯属视觉叙事，不构成任何统计学主张。
    </p>

    <template v-if="hasItems">
      <div class="chart-controls" role="group" aria-label="高亮某一项荒诞食材">
        <button
          v-for="(item, index) in items"
          :key="item.name"
          type="button"
          class="chart-chip"
          :aria-pressed="selected === index"
          @click="selectByIndex(index)"
        >
          {{ item.name }}
        </button>
      </div>

      <div
        ref="chartEl"
        class="chart-canvas"
        role="img"
        aria-label="雷达图：按荒诞指数、仪式感、可食用性三个维度比较菜谱中的材料与步骤，全部数据均为虚构。"
      ></div>

      <p class="chart-caption" aria-live="polite">{{ caption }}</p>
    </template>

    <p v-else class="chart-fallback">暂无荒诞食材，图表保持沉默。</p>
  </section>
</template>
