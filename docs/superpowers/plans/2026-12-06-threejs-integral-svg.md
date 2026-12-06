# Three.js 难吃程度积分动效实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有 ECharts 入口后加入按需加载的 Three.js 三维积分视图，并在六项数据全选后用现有 SVG 完成弹动收束。

**Architecture:** `AbsurdityChart.vue` 继续负责六项选择和状态编排；新增 `ThreeIntegralScene.vue` 封装 Three.js 场景生命周期与绘制；新增 `SvgCollapse.vue` 负责 SVG 收束动画。Three.js 只在首次进入 integrating 状态时动态导入，避免首页初始包继续膨胀。

**Tech Stack:** Vue 3、Vite、ECharts、Three.js、原生 CSS。

**Spec:** `docs/superpowers/specs/2026-12-06-threejs-integral-svg-design.md`

## Global Constraints

- 保留 ECharts 作为入口，点击数据项后再按需加载 Three.js。
- 三维场景展示三条轴：荒诞指数、仪式感、难吃程度；用曲线和曲线下方的半透明填充表现“积分面积”。
- 六项全部选中后自动进入收束阶段，复用现有 `/icon.svg`。
- `prefers-reduced-motion` 下不进行持续旋转和弹跳，只保留静态三维首帧或二维替代说明。
- 不新增后端、数据库或复杂状态管理。

## Review Focus

- 首次打开不能加载 Three.js：由任务 1 的构建入口检查覆盖。
- 进入/退出/重复进入场景不能泄漏 renderer、动画帧或 ResizeObserver：由任务 2 的生命周期检查覆盖。
- 六项选中顺序任意且可取消：由任务 3 的状态检查覆盖。
- WebGL 不可用或 reduced-motion 时仍可读：由任务 2/4 的降级检查覆盖。
- 320/360px 窄屏不能横向溢出，SVG 收束不能遮住重置入口：由任务 4 的浏览器检查覆盖。

### Task 1: Dependency and interaction state

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `src/components/AbsurdityChart.vue`

**Interfaces:**
- `AbsurdityChart.vue` maintains `selectedIndices: Set<number>` and exposes three visual states: `idle`, `integrating`, `collapsing`.
- Emits/consumes `selectedItems` as the ordered subset of `props.items`.

- [ ] **Step 1: Add Three.js dependency**

  Add the pinned Three.js package compatible with the current Vite setup and refresh the lockfile.

- [ ] **Step 2: Add selection state transitions**

  Change chip/chart selection from single selection to toggle selection; the first selection enters `integrating`, every selected item remains visible, and six selected items enters `collapsing`.

- [ ] **Step 3: Add reset and reduced-motion state handling**

  Provide a visible reset action and ensure cancellation during collapsing returns to `integrating` without stale selection state.

- [ ] **Step 4: Build-check the state-only change**

  Run: `npm run build`
  Expected: PASS; Three.js is not imported by the initial module synchronously.

### Task 2: Three.js integral scene

**Files:**
- Create: `src/components/ThreeIntegralScene.vue`
- Modify: `src/style.css`

**Interfaces:**
- Props: `items: Array<{ name: string, values: number[], note: string }>`, `reducedMotion: boolean`.
- Emits: `ready`, `webgl-error`.
- Public behavior: render a canvas with axes, grid, one curve and translucent integral surface per item; resize and dispose safely.

- [ ] **Step 1: Implement lazy scene initialization**

  Dynamically import Three.js on mount, create renderer/camera/scene, and emit `webgl-error` if canvas or WebGL initialization fails.

- [ ] **Step 2: Implement curve and integral surface geometry**

  Map the three values to x/y/z coordinates, use a smooth curve, and create a filled strip/area beneath it. Use existing CSS token colors, with warm clay reserved for the “难吃程度” emphasis.

- [ ] **Step 3: Implement axis labels and restrained motion**

  Add readable HTML labels for the three axes and a slow camera/scene rotation only when motion is allowed; reduced motion renders a stable scene.

- [ ] **Step 4: Implement resize and cleanup**

  Use `ResizeObserver`, cancel the animation frame, dispose geometries/materials/renderer, and remove listeners on unmount.

### Task 3: SVG collapse sequence

**Files:**
- Create: `src/components/SvgCollapse.vue`
- Modify: `src/components/AbsurdityChart.vue`
- Modify: `src/style.css`

**Interfaces:**
- Props: `active: boolean`, `reducedMotion: boolean`.
- Emits: `complete`, `reset`.
- Uses `/icon.svg` as the only SVG source and exposes reset control throughout the animation.

- [ ] **Step 1: Add the collapse overlay**

  Render the existing SVG only during collapsing, with an accessible label and no copied/recreated SVG path data.

- [ ] **Step 2: Add spring-like keyframe motion**

  Animate opacity, rotation and scale with one short overshoot; reduced motion uses an immediate opacity/scale transition without bounce.

- [ ] **Step 3: Connect completion and reset**

  Emit `complete` after the animation duration and `reset` from the visible button; reset clears all selected items and restores the ECharts idle view.

### Task 4: Integrate, verify, and deploy

**Files:**
- Modify: `src/components/AbsurdityChart.vue`
- Modify: `src/style.css`
- Modify: deployment-relevant files only if required

**Interfaces:**
- Final chart component composes ECharts idle state, `ThreeIntegralScene`, and `SvgCollapse` without changing the existing recipe data or links.

- [ ] **Step 1: Compose the three states**

  Render ECharts in idle, Three.js scene in integrating, and SVG overlay in collapsing; show selected count and reset action in integrating/collapsing.

- [ ] **Step 2: Add fallback copy**

  If WebGL initialization fails, show a readable two-dimensional summary of the selected items and retain reset behavior.

- [ ] **Step 3: Build and inspect the production artifact**

  Run: `npm run build` and `git diff --check`
  Expected: PASS; no whitespace errors; Three.js appears in a lazy chunk rather than the initial entry where Vite permits.

- [ ] **Step 4: Browser-verify the interaction**

  Check desktop and 320/360px viewports: idle → first click → multiple selections → six selections → SVG bounce → reset; confirm no console errors or horizontal overflow.

- [ ] **Step 5: Commit, push, and verify the real URL**

  Commit with `feat: add three-dimensional disgust integral animation`, push to the configured deployment branch, then confirm the public URL serves the new assets and interaction.
