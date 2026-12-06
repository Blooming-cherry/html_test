<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  // 已选中的食材/步骤，每项带 sourceIndex 用于保持和 ECharts 一致的颜色
  items: {
    type: Array,
    default: () => []
  },
  reducedMotion: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['ready', 'webgl-error'])

const canvasHost = ref(null)
const loading = ref(true)
const failed = ref(false)

const PALETTE_VARS = [
  '--aqua-600',
  '--aqua-400',
  '--aqua-300',
  '--clay-500',
  '--clay-400',
  '--clay-300'
]

const AXIS_MIN = -2
const AXIS_MAX = 2
const AXIS_SPAN = AXIS_MAX - AXIS_MIN
const FLOOR_Y = AXIS_MIN

let THREE = null
let renderer = null
let scene = null
let camera = null
let contentGroup = null
let sceneColors = null
let resizeObserver = null
let frameId = 0
let disposed = false
let startTime = 0
let orbitRadius = 7
let orbitHeight = 3.6
let baseAngle = 0

function cssColor(name, fallback) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim()
  return value || fallback
}

function toCoord(value) {
  const ratio = Math.min(100, Math.max(0, Number(value) || 0)) / 100
  return AXIS_MIN + ratio * AXIS_SPAN
}

function disposeObject(root) {
  root.traverse((object) => {
    if (object.geometry) object.geometry.dispose()
    const materials = Array.isArray(object.material)
      ? object.material
      : object.material
        ? [object.material]
        : []
    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value && value.isTexture) value.dispose()
      })
      material.dispose()
    })
  })
}

function hasWebGL() {
  try {
    const probe = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (probe.getContext('webgl2') || probe.getContext('webgl'))
    )
  } catch (error) {
    return false
  }
}

function fail(message) {
  if (disposed) return
  failed.value = true
  loading.value = false
  emit('webgl-error', message)
}

function addAxes(group, colors) {
  const pushLine = (from, to, color) => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(from.x, from.y, from.z),
      new THREE.Vector3(to.x, to.y, to.z)
    ])
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.55
    })
    group.add(new THREE.Line(geometry, material))
  }

  pushLine({ x: AXIS_MIN, y: FLOOR_Y, z: 0 }, { x: AXIS_MAX, y: FLOOR_Y, z: 0 }, colors.aqua)
  pushLine({ x: 0, y: FLOOR_Y, z: 0 }, { x: 0, y: AXIS_MAX, z: 0 }, colors.aqua)
  pushLine({ x: 0, y: FLOOR_Y, z: AXIS_MIN }, { x: 0, y: FLOOR_Y, z: AXIS_MAX }, colors.clay)

  const grid = new THREE.GridHelper(AXIS_SPAN, 8, colors.aquaSoft, colors.aquaSoft)
  grid.position.y = FLOOR_Y
  grid.material.transparent = true
  grid.material.opacity = 0.28
  group.add(grid)
}

function addIntegral(group, item, color) {
  const point = new THREE.Vector3(
    toCoord(item.values?.[0]),
    toCoord(item.values?.[1]),
    toCoord(item.values?.[2])
  )

  // 从原点到该食材的坐标画一条略有弧度的曲线，曲线到地面的竖直帘面就是虚构的积分面积
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, FLOOR_Y + 0.02, 0),
    new THREE.Vector3(point.x * 0.32, point.y * 0.32 + 0.28, point.z * 0.32),
    new THREE.Vector3(point.x * 0.7, point.y * 0.7 + 0.45, point.z * 0.7),
    point
  ])

  const linePoints = curve.getPoints(96)
  const lineGeometry = new THREE.BufferGeometry().setFromPoints(linePoints)
  const lineMaterial = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.92
  })
  group.add(new THREE.Line(lineGeometry, lineMaterial))

  const segments = 64
  const positions = []
  const indices = []
  for (let i = 0; i <= segments; i += 1) {
    const p = curve.getPoint(i / segments)
    positions.push(p.x, p.y, p.z)
    positions.push(p.x, FLOOR_Y, p.z)
    if (i < segments) {
      const a = i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const areaGeometry = new THREE.BufferGeometry()
  areaGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  areaGeometry.setIndex(indices)
  areaGeometry.computeVertexNormals()
  const areaMaterial = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false
  })
  group.add(new THREE.Mesh(areaGeometry, areaMaterial))

  const markerGeometry = new THREE.SphereGeometry(0.055, 16, 16)
  const markerMaterial = new THREE.MeshBasicMaterial({ color })
  const marker = new THREE.Mesh(markerGeometry, markerMaterial)
  marker.position.copy(point)
  group.add(marker)
}

function animate() {
  if (disposed || !renderer || !camera) return
  frameId = requestAnimationFrame(animate)
  if (props.reducedMotion) {
    renderer.render(scene, camera)
    return
  }
  const elapsed = (performance.now() - startTime) / 1000
  const angle = baseAngle + elapsed * 0.1
  camera.position.x = Math.sin(angle) * orbitRadius
  camera.position.z = Math.cos(angle) * orbitRadius
  camera.position.y = orbitHeight
  camera.lookAt(0, -0.15, 0)
  renderer.render(scene, camera)
}

function renderOnce() {
  if (!renderer || !camera) return
  renderer.render(scene, camera)
}

function buildContent() {
  if (!contentGroup || !THREE || !sceneColors) return
  contentGroup.children.slice().forEach((child) => {
    contentGroup.remove(child)
    disposeObject(child)
  })
  addAxes(contentGroup, sceneColors)
  props.items.forEach((item, index) => {
    const color = cssColor(
      PALETTE_VARS[(item.sourceIndex ?? index) % PALETTE_VARS.length],
      sceneColors.aqua
    )
    addIntegral(contentGroup, item, color)
  })
  renderOnce()
}

function init() {
  const host = canvasHost.value
  if (!host || disposed) return

  if (!hasWebGL()) {
    fail('当前环境无法启动 WebGL。')
    return
  }

  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    })
  } catch (error) {
    fail(error?.message || 'WebGL 初始化失败')
    return
  }

  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.className = 'integral-canvas'
    renderer.domElement.setAttribute('aria-hidden', 'true')
    host.appendChild(renderer.domElement)

    scene = new THREE.Scene()
    camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)

    const width = Math.max(1, host.clientWidth)
    const height = Math.max(1, host.clientHeight)
    renderer.setSize(width, height, false)
    camera.aspect = width / height

    sceneColors = {
      aqua: cssColor('--aqua-600', '#2A778C'),
      aquaSoft: cssColor('--aqua-200', '#B9DFE8'),
      clay: cssColor('--clay-500', '#BC633E')
    }

    contentGroup = new THREE.Group()
    scene.add(contentGroup)
    buildContent()

    orbitRadius = 7.2
    orbitHeight = 3.6
    baseAngle = Math.atan2(4.8, 5.4)
    camera.position.set(
      Math.sin(baseAngle) * orbitRadius,
      orbitHeight,
      Math.cos(baseAngle) * orbitRadius
    )
    camera.lookAt(0, -0.15, 0)

    startTime = performance.now()
    loading.value = false
    renderOnce()
    resizeObserver = new ResizeObserver(handleResize)
    resizeObserver.observe(host)
    window.addEventListener('resize', handleResize)
    if (!props.reducedMotion) {
      frameId = requestAnimationFrame(animate)
    }
    emit('ready')
  } catch (error) {
    fail(error?.message || '三维场景创建失败')
  }
}

function handleResize() {
  const host = canvasHost.value
  if (!renderer || !camera || !host) return
  const width = host.clientWidth
  const height = host.clientHeight
  if (!width || !height) return
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderOnce()
}

watch(
  () => props.items,
  () => {
    buildContent()
  },
  { deep: true }
)

watch(
  () => props.reducedMotion,
  (isReduced) => {
    if (!renderer) return
    if (isReduced) {
      cancelAnimationFrame(frameId)
      frameId = 0
      renderOnce()
      return
    }
    if (!frameId) {
      startTime = performance.now()
      frameId = requestAnimationFrame(animate)
    }
  }
)

onMounted(async () => {
  try {
    THREE = await import('three')
  } catch (error) {
    fail(error?.message || 'Three.js 加载失败')
    return
  }
  if (disposed) return
  init()
})

onBeforeUnmount(() => {
  disposed = true
  cancelAnimationFrame(frameId)
  frameId = 0
  resizeObserver?.disconnect()
  resizeObserver = null
  window.removeEventListener('resize', handleResize)
  if (scene) {
    disposeObject(scene)
    scene = null
  }
  contentGroup = null
  sceneColors = null
  if (renderer) {
    renderer.dispose()
    renderer.forceContextLoss?.()
    renderer.domElement?.remove()
    renderer = null
  }
  camera = null
  THREE = null
})
</script>

<template>
  <div
    class="integral-scene"
    :class="{ 'is-failed': failed }"
    role="img"
    aria-label="三维难吃程度积分场景：三轴为荒诞指数、仪式感和难吃程度，每条曲线下方的半透明面是虚构的积分面积。"
  >
    <div ref="canvasHost" class="integral-canvas-host">
    </div>

    <div v-if="!failed" class="integral-axis-labels" aria-hidden="true">
      <span class="axis-label axis-label--absurdity">荒诞指数</span>
      <span class="axis-label axis-label--ritual">仪式感</span>
      <span class="axis-label axis-label--disgust">难吃程度</span>
    </div>

    <p v-if="loading" class="integral-loading" role="status">正在加载三维积分场景…</p>
  </div>
</template>
