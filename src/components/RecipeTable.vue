<script setup>
import { computed } from 'vue'

const props = defineProps({
  // 每一列：{ label: 表头文案, href: 表头锚点, cells: 该列向下每一行的内容 }
  items: {
    type: Array,
    default: () => []
  }
})

const rowCount = computed(() =>
  props.items.reduce((max, item) => Math.max(max, item.cells?.length ?? 0), 0)
)
</script>

<template>
  <div class="table-scroll">
    <table>
      <thead>
        <tr>
          <th v-for="(item, index) in items" :key="`head-${index}`" scope="col">
            <a :href="item.href">{{ item.label }}</a>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rowCount" :key="`row-${row}`">
          <td v-for="(item, index) in items" :key="`cell-${row}-${index}`">
            {{ item.cells?.[row - 1] ?? '' }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
