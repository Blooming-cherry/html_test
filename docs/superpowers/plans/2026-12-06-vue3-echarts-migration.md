# Vue 3 + ECharts Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 `stupid.adaydream.cn` 的 Recipe 单页迁移到 Vue 3 + Vite，并加入荒诞食材分析图后上线。

**Architecture:** 使用 Vite 提供静态构建入口，Vue 3 单文件组件负责页面编排、表格、列表和图表。ECharts 图表封装在独立组件中，页面数据保持本地常量，不引入后端或状态管理。

**Tech Stack:** Vue 3、Vite、ECharts、原生 CSS、Node.js。

**Spec:** `docs/superpowers/specs/2026-12-06-vue3-echarts-migration-design.md`

## Global Constraints

- 保留现有线上内容、链接和 `icon.svg` 资源。
- 不引入 Nuxt、后端接口、数据库或复杂状态管理。
- 保留水蓝 × 暖陶配色与荒诞文案。
- 图表标题使用“本菜谱的科学性（未经科学验证）”。
- 移动端可用、键盘焦点可见、减少动态效果时尊重 `prefers-reduced-motion`。

## Review Focus

- 首次挂载与窗口尺寸变化：图表必须初始化、调整尺寸并在卸载时释放实例；由任务 3 的组件测试/构建检查覆盖。
- 窄屏布局：内容不能横向溢出，图表不能挤压主内容；由任务 4 的生产构建与浏览器检查覆盖。
- 图表无数据或交互点击：页面仍应可读，点击只更新高亮；由任务 3 覆盖。
- 原有外链和 `icon.svg`：迁移后路径与链接不变；由任务 2 的源码检查覆盖。
- 减少动态效果：`prefers-reduced-motion` 下不依赖动画才能理解页面；由任务 4 的 CSS 检查覆盖。

### Task 1: Create the Vite/Vue foundation

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `index.html`
- Create: `src/main.js`
- Create: `src/style.css`
- Move/retain: `icon.svg`

**Interfaces:**
- Produces a Vite app entry mounting `App.vue` to `#app`.

- [ ] **Step 1: Add package metadata and scripts**

  Define `dev`, `build`, and `preview` scripts with Vue 3, Vite, and ECharts dependencies.

- [ ] **Step 2: Add the Vue entry and global styles**

  Mount the app and migrate the existing design tokens, typography, links, table/list styles, responsive rules, focus styles, and reduced-motion rule.

- [ ] **Step 3: Run the first production build**

  Run: `npm install` then `npm run build`
  Expected: Vite emits `dist/` without errors.

### Task 2: Migrate the existing Recipe content into Vue components

**Files:**
- Create: `src/App.vue`
- Create: `src/components/RecipeTable.vue`
- Create: `src/components/IngredientList.vue`
- Modify: `src/style.css`

**Interfaces:**
- `RecipeTable.vue` accepts `items` with `label`, `href`, and `cells` fields.
- `IngredientList.vue` accepts `items` as strings.
- `App.vue` owns the existing recipe copy, links, and page composition.

- [ ] **Step 1: Create component templates and props**

  Render the existing table, steps, headings, image, and external links from Vue data without changing visible copy.

- [ ] **Step 2: Preserve interaction and accessibility**

  Keep semantic headings, table headers, link targets, alt text, and visible `:focus-visible` states.

- [ ] **Step 3: Verify content parity**

  Run: `rg -n "Recipe|高端的食材|蒋介裤的石头|姜太公钓鱼|icon.svg" src index.html`
  Expected: all original content markers and resource references are present.

### Task 3: Add the ECharts absurdity illustration

**Files:**
- Create: `src/components/AbsurdityChart.vue`
- Modify: `src/App.vue`
- Modify: `src/style.css`

**Interfaces:**
- `AbsurdityChart.vue` accepts `items` and emits no required event; internal click state updates chart emphasis.
- Uses `echarts.init()` on a chart container, `setOption()` with local dimensions, `resize()` on window resize, and `dispose()` on unmount.

- [ ] **Step 1: Add the chart container and empty-safe state**

  Include the exact heading “本菜谱的科学性（未经科学验证）” and a readable fallback label when there are no items.

- [ ] **Step 2: Implement the chart and interaction**

  Use a polar/radar-style chart with the existing recipe items mapped to deliberately fictional dimensions; clicking a data point changes the emphasized item and explanatory caption.

- [ ] **Step 3: Mount the chart between ingredients and steps**

  Keep the chart visually subordinate to the recipe and responsive within the existing content width.

- [ ] **Step 4: Build-check lifecycle safety**

  Run: `npm run build`
  Expected: production build succeeds and contains the chart bundle.

### Task 4: Final responsive review and deployment

**Files:**
- Modify: `.gitignore` if needed
- Modify: deployment configuration only if the repository requires it

**Interfaces:**
- Production artifact is `dist/`; deployment remains the repository’s existing static hosting path.

- [ ] **Step 1: Preview the production artifact**

  Run: `npm run preview -- --host 127.0.0.1`
  Expected: desktop and narrow viewport render the Vue page and chart without horizontal overflow.

- [ ] **Step 2: Inspect the diff and repository state**

  Run: `git status --short` and `git diff --check`
  Expected: only the Vue migration, chart, deployment metadata, and approved design/plan files are changed; no whitespace errors.

- [ ] **Step 3: Commit and push**

  Commit message: `feat: migrate stupid recipe to vue3 with echarts`
  Push to the repository’s configured deployment branch.

- [ ] **Step 4: Verify the real URL**

  Fetch `https://stupid.adaydream.cn/` after deployment and confirm the Vue-built page title/content and the chart heading are present; record deployment status separately from URL verification.
