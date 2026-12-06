# 极坐标定积分求和实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 Three.js 场景下方为每个选中食材显示一个极坐标定积分，并在顶部用 Sigma 实时求和。

**Architecture:** 新增独立的 `PolarIntegralSummary.vue` 组件，接收当前已选项目并计算每项积分与总和；`AbsurdityChart.vue` 只负责把同一批 selected items 传入公式组件。公式使用原生 HTML/CSS 排版，不引入数学渲染库。

**Tech Stack:** Vue 3、原生 JavaScript 数值计算、原生 CSS。

**Spec:** `docs/superpowers/specs/2026-12-06-polar-integral-summation-design.md`

## Global Constraints

- 每个已选项目显示一个 `Aᵢ = 1/2 ∫₀^(π/2) rᵢ(θ)² dθ`。
- 顶部显示 `S = Σᵢ Aᵢ` 并实时求和。
- 只使用定积分，不出现不定积分、微分或额外数学推导。
- `aᵢ`、`bᵢ` 从现有虚构数据稳定映射，数值只用于视觉叙事。
- 不新增 MathJax/KaTeX 依赖，窄屏不得造成页面横向溢出。

## Review Focus

- 首次无选择：显示提示而不是空积分卡片，由任务 1 覆盖。
- 选择/取消顺序任意：每项公式和 Sigma 总值必须同步，由任务 1 覆盖。
- 数值稳定：同一项目重复选择不重复计入，由任务 1 覆盖。
- 全选收束：SVG 动画前公式仍可见，不抢走重置入口，由任务 2 覆盖。
- 窄屏公式：单条公式可局部滚动但页面不横向溢出，由任务 3 覆盖。

### Task 1: Polar integral summary component

**Files:**
- Create: `src/components/PolarIntegralSummary.vue`
- Modify: `src/components/AbsurdityChart.vue`

**Interfaces:**
- Props: `items: Array<{ name: string, values: number[], note: string, sourceIndex?: number }>`。
- Emits: none。
- Internal functions: `coefficients(item) -> { a: number, b: number }`; `integralValue(item) -> number` using the closed-form definite result for `1/2 ∫₀^(π/2) (a + b sin θ)² dθ`.

- [ ] **Step 1: Add the failing content check**

  Verify the component contract requires `Σ`, `∫`, `π/2`, one `Aᵢ` per selected item, and an empty-selection message.

- [ ] **Step 2: Implement stable coefficient mapping and definite integral calculation**

  Map existing 0–100 values to bounded display coefficients; calculate only the definite integral over `[0, π/2]`, round the displayed result consistently, and sum each unique selected item once.

- [ ] **Step 3: Render the formula hierarchy**

  Render the Sigma total first, then one formula row/card per item with `rᵢ(θ) = aᵢ + bᵢ sin(θ)` and `Aᵢ = 1/2 ∫₀^(π/2) rᵢ(θ)² dθ = ...`.

- [ ] **Step 4: Mount below the Three.js scene**

  Pass the same selected item array used by `ThreeIntegralScene` so curves and formulas cannot drift apart.

### Task 2: Collapse-state continuity

**Files:**
- Modify: `src/components/AbsurdityChart.vue`
- Modify: `src/components/SvgCollapse.vue` only if layout needs a safe stacking wrapper

**Interfaces:**
- The formula component remains mounted during `integrating` and `collapsing`; `items` stays fixed until reset.

- [ ] **Step 1: Preserve the formula during SVG collapse**

  Keep the Sigma result and individual integrals visible beneath/behind the collapse overlay until the collapse completes or reset is clicked.

- [ ] **Step 2: Verify reset behavior**

  Reset clears selected items, returns to the ECharts idle state, and removes all integral rows and the Sigma total.

### Task 3: Responsive styling and deployment verification

**Files:**
- Modify: `src/style.css`

- [ ] **Step 1: Style the formula block in the existing visual language**

  Use the current aqua/clay tokens, restrained borders, and a slightly typeset formula face; do not introduce a generic math dashboard style.

- [ ] **Step 2: Add narrow-screen overflow handling**

  Keep the page width stable; allow only the formula line itself to scroll if required at 320px.

- [ ] **Step 3: Build and inspect**

  Run: `npm run build` and `git diff --check`
  Expected: both succeed; no new dependency beyond existing packages.

- [ ] **Step 4: Browser-check the full interaction**

  Verify 0 → 1 → multiple → cancel → 6 selected states, Sigma update, per-item formulas, SVG collapse continuity, reset, and 320/360px layout.

- [ ] **Step 5: Commit, push, and verify online**

  Commit: `feat: add polar integral summation to disgust scene`; push to `main`; verify the public page serves the formula and updated assets.
