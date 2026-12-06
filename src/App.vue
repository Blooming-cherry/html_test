<script setup>
import RecipeTable from './components/RecipeTable.vue'
import IngredientList from './components/IngredientList.vue'
import AbsurdityChart from './components/AbsurdityChart.vue'

// 材料表：列头带锚点，向下三行保持原来的重复文案
const materials = [
  {
    label: '你个乐子',
    href: '#lezi',
    cells: ['你个乐子', '你个悲子', '你个非基杯']
  },
  {
    label: '你个悲子',
    href: '#beizi',
    cells: ['你个乐子', '你个悲子', '你个非基杯']
  },
  {
    label: '你个非基杯',
    href: '#feijibei',
    cells: ['你个乐子', '你个悲子', '你个非基杯']
  }
]

const steps = ['蒋介裤的石头', '高市奶苗的枣子', '望京奶的卫龙']

// 图表的全部数据均为虚构，只为把荒诞感画出来
const absurdityItems = [
  {
    name: '你个乐子',
    values: [96, 88, 12],
    note: '名字里自带结论，检测到 0 克实体，笑声分贝替代了营养成分。'
  },
  {
    name: '你个悲子',
    values: [91, 93, 8],
    note: '以悲伤入味，越嚼越像一场没有观众的独角戏。'
  },
  {
    name: '你个非基杯',
    values: [99, 76, 3],
    note: '器具身份不明，既不能盛水，也不承认自己是杯子。'
  },
  {
    name: '蒋介裤的石头',
    values: [94, 97, 0],
    note: '第一步：把石头洗得非常干净，然后继续假装它能吃。'
  },
  {
    name: '高市奶苗的枣子',
    values: [85, 82, 41],
    note: '枣子声称自己来自奶苗，甜度全靠想象力支撑。'
  },
  {
    name: '望京奶的卫龙',
    values: [78, 64, 88],
    note: '全菜谱唯一看起来能吃的东西，因此格外可疑。'
  }
]

const links = [
  {
    label: '姜太公钓鱼',
    href: 'https://www.bilibili.com/video/BV1GJ411x7h7/?spm_id_from=333.337.search-card.all.click&vd_source=22cb6f988ed1c1efea826279a16565d2'
  },
  {
    label: '愿者上钩',
    href: 'https://www.bilibili.com/video/BV1Q9YX6QEF7/?spm_id_from=333.337.search-card.all.click'
  },
  {
    label: '同学你的入党申请书该填了',
    href: 'kmt.html'
  }
]

// 原页面由 demo.js 写入的彩蛋文案，迁移后直接渲染
const out = '芜湖！！'
</script>

<template>
  <main class="page">
    <img src="/icon.svg" alt="图标" width="240" height="240" class="hero-icon">

    <h1>Recipe</h1>
    <h1>高端的食材往往只需要简单的烹饪</h1>

    <h2>所需材料</h2>
    <RecipeTable :items="materials" />

    <AbsurdityChart :items="absurdityItems" />

    <h2>制作步骤</h2>
    <IngredientList :items="steps" />

    <h1>臭乐乐看这里</h1>
    <a class="one-link">
      <h2>还没有走吗？？？</h2>
    </a>

    <ul>
      <li v-for="link in links" :key="link.href">
        <a class="kmt-entry" :href="link.href">{{ link.label }}</a>
      </li>
    </ul>

    <p id="out" class="out">{{ out }}</p>
  </main>
</template>
