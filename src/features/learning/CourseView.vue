<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { notify } from '@/app/toast'
import { courseById, courses, learningPaths, levelMeta, topologyById } from '@/content'
import { topologyToPersonalCanvas } from '@/domain/canvas'
import {
  resolveCourseProgressState,
  resolveVisitedStepIds,
  selectChallengeReviewSteps,
} from '@/domain/learning'
import type { Challenge, LocalProgress } from '@/domain/types'
import { getProgress, markCourseRead, markCourseStep, saveCanvas } from '@/storage/localStore'
import ChallengeCard from './ChallengeCard.vue'
import LabGuidePanel from './LabGuide.vue'
import NetworkCanvas from '@/features/canvas/NetworkCanvas.vue'

const props = defineProps<{ courseId: string }>()
const router = useRouter()

const course = computed(() => courseById.get(props.courseId))
const level = computed(() => (course.value ? levelMeta[course.value.level] : levelMeta.L1))
const topology = computed(() => (course.value ? topologyById.get(course.value.topologyId) : undefined))
const narrowViewport = ref(
  typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches,
)

const currentStepIndex = ref(0)
const currentStep = computed(() => course.value?.steps[currentStepIndex.value])
const stepCount = computed(() => course.value?.steps.length ?? 0)
const isFirstStep = computed(() => currentStepIndex.value <= 0)
const isLastStep = computed(() => currentStepIndex.value >= stepCount.value - 1)

const activeNodeIds = computed(() => currentStep.value?.focusNodeIds ?? [])
const activeEdgeIds = computed(() => currentStep.value?.focusEdgeIds ?? [])

const selectedNodeId = ref<string | null>(null)
const selectedEdgeId = ref<string | null>(null)

const selectedNode = computed(() => {
  if (!topology.value || !selectedNodeId.value) return undefined
  return topology.value.nodes.find((node) => node.id === selectedNodeId.value)
})

const selectedEdge = computed(() => {
  if (!topology.value || !selectedEdgeId.value) return undefined
  return topology.value.edges.find((edge) => edge.id === selectedEdgeId.value)
})

const nodeRelation = computed<'active' | 'context'>(() => {
  if (!selectedNode.value) return 'context'
  return activeNodeIds.value.includes(selectedNode.value.id) ? 'active' : 'context'
})
const nodeRelationLabel = computed(() => (nodeRelation.value === 'active' ? '当前步骤关键节点' : '本步未强调'))
const nodeRelationNote = computed(() =>
  nodeRelation.value === 'active'
    ? '当前步骤把这个节点当作关键节点，拓扑高亮与讲解同步。'
    : '这个节点在本步没有被强调，仍可作为理解路径的背景节点。',
)

const edgeRelation = computed<'active' | 'context'>(() => {
  if (!selectedEdge.value) return 'context'
  return activeEdgeIds.value.includes(selectedEdge.value.id) ? 'active' : 'context'
})
const edgeRelationLabel = computed(() => (edgeRelation.value === 'active' ? '当前步骤关键链路' : '本步未强调'))
const edgeRelationNote = computed(() =>
  edgeRelation.value === 'active'
    ? '当前步骤把这条链路当作关键链路，拓扑高亮与讲解同步。'
    : '这条链路在本步没有被强调，仍可作为理解整体路径的背景。',
)

const progressEntry = ref<LocalProgress | null>(null)
const storageIssue = ref('')

const prerequisiteTitles = computed(() =>
  (course.value?.prerequisites ?? []).map((id) => courseById.get(id)?.title ?? id),
)

const labMeta = computed(() => {
  const status = course.value?.lab.status
  if (status === 'verified') return { label: '已实机验证', tone: 'ok' }
  if (status === 'partial') return { label: '部分支持', tone: 'accent' }
  return { label: '文档指导，尚未实机', tone: 'warn' }
})

const progressMeta = computed(() => {
  if (!progressEntry.value) return { label: '未开始', tone: '' }
  const browse = `已浏览 ${visitedStepCount.value}/${stepCount.value}`
  if (progressState.value === 'completed') return { label: `已完成 · ${browse}`, tone: 'ok' }
  if (progressState.value === 'reached-end') return { label: `已到末步 · ${browse}`, tone: 'warn' }
  return { label: browse, tone: 'accent' }
})

const progressState = computed(() =>
  resolveCourseProgressState(progressEntry.value, course.value?.steps ?? []),
)
const visitedStepIds = computed(() =>
  resolveVisitedStepIds(progressEntry.value, course.value?.steps ?? []),
)
const visitedStepCount = computed(() => visitedStepIds.value.length)
const firstUnvisitedIndex = computed(() => {
  const visited = new Set(visitedStepIds.value)
  const index = (course.value?.steps ?? []).findIndex((step) => !visited.has(step.id))
  return index >= 0 ? index : 0
})

const tabs = [
  { id: 'plain', label: '通俗讲解' },
  { id: 'theory', label: '专业理论' },
  { id: 'lab', label: '外部实验' },
  { id: 'challenge', label: '挑战' },
  { id: 'summary', label: '总结与误区' },
] as const

type DetailTab = (typeof tabs)[number]['id']
const activeTab = ref<DetailTab>('plain')
const mobilePane = ref<'topology' | 'explain'>('topology')

const navCollapsed = ref(false)
const explainCollapsed = ref(false)
const courseDetailsRef = ref<HTMLDetailsElement | null>(null)
const detailsOpen = ref(false)


const completionSummary = computed(() => (course.value?.summary ?? []).slice(0, 3))
const showCompletion = computed(
  () => isLastStep.value && progressState.value === 'completed',
)
const showReachedEnd = computed(
  () => isLastStep.value && progressState.value === 'reached-end',
)

function reviewStepsFor(challenge: Challenge) {
  const current = course.value
  if (!current) return []
  return selectChallengeReviewSteps(challenge, current.steps)
}

const currentCourseIndex = computed(() => courses.findIndex((item) => item.id === props.courseId))
const previousCourse = computed(() =>
  currentCourseIndex.value > 0 ? courses[currentCourseIndex.value - 1] : undefined,
)
const nextCourse = computed(() => {
  const current = course.value
  if (!current) return undefined
  const path = learningPaths.find((item) => item.courseIds.includes(current.id))
  if (path) {
    const pathIndex = path.courseIds.indexOf(current.id)
    const nextId = path.courseIds[pathIndex + 1]
    if (nextId && nextId !== current.id) {
      const candidate = courseById.get(nextId)
      if (candidate) return candidate
    }
  }
  const index = courses.findIndex((item) => item.id === current.id)
  if (index >= 0 && index < courses.length - 1) return courses[index + 1]
  return undefined
})

const canvasRef = ref<InstanceType<typeof NetworkCanvas> | null>(null)
const lightboxCanvasRef = ref<InstanceType<typeof NetworkCanvas> | null>(null)
const fullscreenButtonRef = ref<HTMLButtonElement | null>(null)
const closeLightboxButtonRef = ref<HTMLButtonElement | null>(null)
const lightboxOpen = ref(false)
let previousBodyOverflow = ''
let compactViewportQuery: MediaQueryList | null = null
let narrowViewportQuery: MediaQueryList | null = null

function stepNumber(index: number): string {
  return String(index + 1).padStart(2, '0')
}

function nodeLabel(nodeId: string): string {
  return topology.value?.nodes.find((node) => node.id === nodeId)?.label ?? nodeId
}

function edgeKindLabel(kind: string): string {
  if (kind === 'physical') return '物理链路'
  if (kind === 'logical') return '逻辑链路'
  if (kind === 'annotation') return '标注'
  if (kind === 'mirror') return '镜像'
  return kind
}

function edgeDirectionLabel(direction: string | undefined): string {
  if (direction === 'forward') return '正向'
  if (direction === 'backward') return '反向'
  return '无向'
}

function loadStoredProgress() {
  const currentCourse = course.value
  if (!currentCourse) return
  try {
    const entry = getProgress().find((item) => item.courseId === currentCourse.id)
    progressEntry.value = entry ?? null
    if (entry?.lastStepId) {
      const index = currentCourse.steps.findIndex((step) => step.id === entry.lastStepId)
      if (index >= 0) currentStepIndex.value = index
    }
  } catch {
    progressEntry.value = null
    storageIssue.value = '本机存储不可用，学习记录不会保存。'
  }
}

function recordStep() {
  const currentCourse = course.value
  const step = currentStep.value
  if (!currentCourse || !step) return
  try {
    let entry = markCourseStep(currentCourse.id, step.id)
    if (currentStepIndex.value === currentCourse.steps.length - 1) {
      entry = markCourseRead(currentCourse.id)
    }
    progressEntry.value = entry
  } catch {
    storageIssue.value = '本机存储不可用，学习记录不会保存。'
  }
}

function refreshProgress() {
  const currentCourse = course.value
  if (!currentCourse) return
  try {
    progressEntry.value = getProgress().find((item) => item.courseId === currentCourse.id) ?? null
  } catch {
    storageIssue.value = '本机存储不可用，学习记录不会保存。'
  }
}


function initCourse() {
  currentStepIndex.value = 0
  selectedNodeId.value = null
  selectedEdgeId.value = null
  activeTab.value = 'plain'
  mobilePane.value = 'topology'
  navCollapsed.value = false
  explainCollapsed.value = false
  storageIssue.value = ''
  detailsOpen.value = false
  if (courseDetailsRef.value) courseDetailsRef.value.open = false
  loadStoredProgress()
  void nextTick(() => recordStep())
}

function changeStep(delta: number) {
  const nextIndex = currentStepIndex.value + delta
  if (nextIndex < 0 || nextIndex >= stepCount.value) return
  currentStepIndex.value = nextIndex
}

function goStep(index: number) {
  if (index < 0 || index >= stepCount.value) return
  currentStepIndex.value = index
  activeTab.value = 'plain'
  mobilePane.value = 'explain'
}

function handleReviewStep(stepId: string) {
  const index = course.value?.steps.findIndex((step) => step.id === stepId) ?? -1
  if (index < 0) return
  currentStepIndex.value = index
  activeTab.value = 'plain'
  if (compactViewportQuery?.matches) mobilePane.value = 'explain'
}

function selectTab(tab: DetailTab) {
  activeTab.value = tab
}

function toggleCourseDetails() {
  const element = courseDetailsRef.value
  if (!element) return
  element.open = !element.open
  detailsOpen.value = element.open
}

function handleDetailsToggle(event: Event) {
  const element = event.target
  if (element instanceof HTMLDetailsElement) detailsOpen.value = element.open
}

function handleNodeSelect(payload: unknown) {
  const id =
    typeof payload === 'string'
      ? payload
      : payload && typeof payload === 'object' && 'id' in payload
        ? String((payload as { id: unknown }).id)
        : ''
  if (!id) return
  selectedNodeId.value = id
  selectedEdgeId.value = null
}

function handleEdgeSelect(payload: unknown) {
  const id =
    typeof payload === 'string'
      ? payload
      : payload && typeof payload === 'object' && 'id' in payload
        ? String((payload as { id: unknown }).id)
        : ''
  if (!id) return
  selectedEdgeId.value = id
  selectedNodeId.value = null
}

function handlePaneClick() {
  selectedNodeId.value = null
  selectedEdgeId.value = null
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName.toLowerCase()
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable
}

function openLightbox() {
  if (!topology.value || lightboxOpen.value) return
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  lightboxOpen.value = true
  void nextTick(() => closeLightboxButtonRef.value?.focus())
}

function closeLightbox() {
  if (!lightboxOpen.value) return
  lightboxOpen.value = false
  document.body.style.overflow = previousBodyOverflow
  previousBodyOverflow = ''
  void nextTick(() => fullscreenButtonRef.value?.focus())
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && lightboxOpen.value) {
    event.preventDefault()
    closeLightbox()
    return
  }
  if (event.defaultPrevented) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  if (isEditableTarget(event.target)) return
  if (event.metaKey || event.ctrlKey || event.altKey) return
  event.preventDefault()
  changeStep(event.key === 'ArrowLeft' ? -1 : 1)
}

function zoomIn() {
  canvasRef.value?.zoomIn()
}

function zoomOut() {
  canvasRef.value?.zoomOut()
}

function fitView() {
  canvasRef.value?.fitView()
}

function focusCurrentStep() {
  const ids = activeNodeIds.value
  if (ids.length === 0) {
    void canvasRef.value?.fitView()
    return
  }
  void canvasRef.value?.fitToNodes(ids)
}

function focusActiveNodesSoon() {
  if (!narrowViewport.value) return
  void nextTick(() => {
    window.requestAnimationFrame(() => {
      const ids = activeNodeIds.value
      if (ids.length === 0) {
        void canvasRef.value?.fitView()
        return
      }
      void canvasRef.value?.fitToNodes(ids)
    })
  })
}

function handleCanvasReady() {
  if (narrowViewport.value) focusActiveNodesSoon()
}

function refitCanvasSoon() {
  void nextTick(() => {
    window.requestAnimationFrame(() => {
      if (narrowViewport.value) {
        const ids = activeNodeIds.value
        if (ids.length > 0) {
          void canvasRef.value?.fitToNodes(ids)
          return
        }
      }
      void canvasRef.value?.fitView()
    })
  })
}

function toggleNav() {
  navCollapsed.value = !navCollapsed.value
  refitCanvasSoon()
}

function toggleExplain() {
  explainCollapsed.value = !explainCollapsed.value
  refitCanvasSoon()
}

function syncCollapseForCompact() {
  if (!compactViewportQuery?.matches) return
  navCollapsed.value = false
  explainCollapsed.value = false
}

function syncNarrowViewport(event?: MediaQueryListEvent) {
  narrowViewport.value = event ? event.matches : Boolean(narrowViewportQuery?.matches)
  if (narrowViewport.value) {
    focusActiveNodesSoon()
    return
  }
  refitCanvasSoon()
}

function backToSteps() {
  navCollapsed.value = false
  goStep(firstUnvisitedIndex.value)
}

function copyAsCanvas() {
  const currentCourse = course.value
  const currentTopology = topology.value
  if (!currentCourse || !currentTopology) {
    notify('当前课程缺少可复制的拓扑数据。', 'error')
    return
  }
  try {
    const canvas = topologyToPersonalCanvas(currentTopology, {
      title: `${currentCourse.title} 学习副本`,
      courseId: currentCourse.id,
    })
    const saved = saveCanvas(canvas)
    notify('已复制为我的画布，可在自由画布中继续编辑。')
    void router.push(`/canvas/${saved.id}`)
  } catch (error) {
    notify(error instanceof Error ? error.message : '复制画布失败。', 'error')
  }
}

function goCourse(courseId: string | undefined) {
  if (!courseId) return
  void router.push(`/learn/${courseId}`)
}

function restartCourse() {
  currentStepIndex.value = 0
  activeTab.value = 'plain'
  mobilePane.value = 'explain'
}

watch(currentStepIndex, () => {
  activeTab.value = 'plain'
  recordStep()
  focusActiveNodesSoon()
})

watch(
  () => props.courseId,
  () => {
    initCourse()
  },
)

onMounted(() => {
  initCourse()
  compactViewportQuery = window.matchMedia('(max-width: 1100px)')
  compactViewportQuery.addEventListener('change', syncCollapseForCompact)
  narrowViewportQuery = window.matchMedia('(max-width: 640px)')
  narrowViewportQuery.addEventListener('change', syncNarrowViewport)
  syncNarrowViewport()
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  compactViewportQuery?.removeEventListener('change', syncCollapseForCompact)
  narrowViewportQuery?.removeEventListener('change', syncNarrowViewport)
  window.removeEventListener('keydown', handleKeydown)
  if (lightboxOpen.value) {
    document.body.style.overflow = previousBodyOverflow
    previousBodyOverflow = ''
  }
})
</script>

<template>
  <div v-if="!course" class="course-page">
    <div class="container course-missing">
      <div class="eyebrow">COURSE NOT FOUND</div>
      <h1>没有找到这门课程</h1>
      <p>课程 ID：<code class="mono">{{ courseId }}</code>。链接可能已失效，或内容尚未发布。</p>
      <div class="notfound-actions">
        <RouterLink class="btn" to="/courses">返回课程目录</RouterLink>
        <RouterLink class="btn ghost" to="/">回到首页</RouterLink>
      </div>
    </div>
  </div>

  <div v-else class="course-page" :style="{ '--level-accent': level.accent }">
    <div class="container">
      <nav class="breadcrumb" aria-label="面包屑">
        <RouterLink to="/">首页</RouterLink>
        <span>/</span>
        <RouterLink to="/courses">课程目录</RouterLink>
        <span>/</span>
        <span>{{ course.title }}</span>
      </nav>

      <header class="course-header compact-header">
        <div class="course-header-main">
          <div class="course-kicker">
            <span class="badge accent">{{ course.level }}</span>
            <span>{{ level.short }}</span>
          </div>
          <h1 class="course-title">{{ course.question }}</h1>
          <div class="course-meta-row">
            <span class="meta-item"><b>时长</b>{{ course.minutes }} 分钟</span>
            <span class="meta-item"><b>步骤</b>{{ course.steps.length }} 步</span>
            <span class="meta-item">
              <b>先修</b>
              <template v-if="prerequisiteTitles.length > 0">{{ prerequisiteTitles.join('、') }}</template>
              <template v-else>无</template>
            </span>
            <span class="meta-item">
              <b>实验</b>
              <span class="badge" :class="labMeta.tone">{{ labMeta.label }}</span>
            </span>
            <span class="meta-item">
              <b>本机进度</b>
              <span class="badge" :class="progressMeta.tone">{{ progressMeta.label }}</span>
            </span>
          </div>
        </div>
        <div class="course-header-actions">
          <button type="button" class="btn small" @click="copyAsCanvas">复制为我的画布</button>
          <button
            type="button"
            class="btn ghost small"
            :aria-expanded="detailsOpen"
            aria-controls="course-details"
            @click="toggleCourseDetails"
          >
            {{ detailsOpen ? '收起课程详情' : '课程详情' }}
          </button>
        </div>
      </header>

      <details
        id="course-details"
        ref="courseDetailsRef"
        class="course-details"
        @toggle="handleDetailsToggle"
      >
        <summary>课程详情 · 学习目标 / 为什么学 / 主题 / 来源</summary>
        <div class="course-details-body">
          <section class="details-group">
            <h3>学习目标</h3>
            <ul class="course-goals">
              <li v-for="goal in course.goals" :key="goal">{{ goal }}</li>
            </ul>
          </section>
          <section class="details-group">
            <h3>为什么学这一课</h3>
            <div v-for="section in course.why" :key="section.heading" class="details-why">
              <h4>{{ section.heading }}</h4>
              <p v-if="section.paragraphs[0]">{{ section.paragraphs[0] }}</p>
            </div>
            <div class="course-tags">
              <span v-for="topicId in course.topicIds" :key="topicId" class="tag">{{ topicId }}</span>
            </div>
            <div class="course-sources">
              <a
                v-for="source in course.sources"
                :key="source.url"
                :href="source.url"
                target="_blank"
                rel="noopener noreferrer"
              >
                来源 · {{ source.title }}
              </a>
            </div>
          </section>
        </div>
      </details>

      <p v-if="storageIssue" class="fineprint">{{ storageIssue }}</p>

      <div class="mobile-pane-toggle" role="tablist" aria-label="移动端视图切换">
        <button
          type="button"
          class="pane-tab"
          role="tab"
          :aria-selected="mobilePane === 'topology'"
          :class="{ active: mobilePane === 'topology' }"
          @click="mobilePane = 'topology'"
        >
          拓扑
        </button>
        <button
          type="button"
          class="pane-tab"
          role="tab"
          :aria-selected="mobilePane === 'explain'"
          :class="{ active: mobilePane === 'explain' }"
          @click="mobilePane = 'explain'"
        >
          讲解
        </button>
      </div>

      <div
        id="course-workbench"
        class="workbench"
        :class="{
          'mobile-topology': mobilePane === 'topology',
          'mobile-explain': mobilePane === 'explain',
          'nav-collapsed': navCollapsed,
          'explain-collapsed': explainCollapsed,
        }"
      >
        <aside v-if="!navCollapsed" class="workbench-nav" aria-label="课程步骤导航">
          <p class="nav-title">步骤 {{ currentStepIndex + 1 }} / {{ stepCount }}</p>
          <button
            v-for="(step, index) in course.steps"
            :key="step.id"
            type="button"
            class="nav-button"
            :class="{ active: index === currentStepIndex }"
            :aria-current="index === currentStepIndex ? 'step' : undefined"
            :title="step.title"
            @click="goStep(index)"
          >
            <span class="nav-step-index">{{ stepNumber(index) }}</span>
            <span class="nav-step-label">{{ step.title }}</span>
          </button>
        </aside>

        <section id="course-topology" class="workbench-canvas">
          <div class="canvas-toolbar">
            <div class="canvas-tool-group">
              <button type="button" class="canvas-tool" aria-label="放大拓扑" title="放大" @click="zoomIn">＋</button>
              <button type="button" class="canvas-tool" aria-label="缩小拓扑" title="缩小" @click="zoomOut">－</button>
              <button type="button" class="canvas-tool" aria-label="适应画布" title="适应画布" @click="fitView">适应</button>
              <button type="button" class="canvas-tool" aria-label="聚焦当前步骤" title="聚焦本步" @click="focusCurrentStep">聚焦本步</button>
            </div>
            <button
              ref="fullscreenButtonRef"
              type="button"
              class="canvas-tool fullscreen-tool"
              aria-label="全屏看图"
              title="全屏看图"
              @click="openLightbox"
            >
              全屏看图
            </button>
            <button
              type="button"
              class="canvas-tool collapse-tool"
              :aria-label="navCollapsed ? '展开步骤栏' : '收起步骤栏'"
              :title="navCollapsed ? '展开步骤栏' : '收起步骤栏'"
              @click="toggleNav"
            >
              {{ navCollapsed ? '展开步骤' : '收起步骤' }}
            </button>
            <button
              type="button"
              class="canvas-tool collapse-tool"
              :aria-label="explainCollapsed ? '展开讲解栏' : '收起讲解栏'"
              :title="explainCollapsed ? '展开讲解栏' : '收起讲解栏'"
              @click="toggleExplain"
            >
              {{ explainCollapsed ? '展开讲解' : '收起讲解' }}
            </button>
            <span class="canvas-tool-spacer"></span>
            <button type="button" class="canvas-tool primary" @click="copyAsCanvas">复制为我的画布</button>
            <span class="canvas-readonly-note">只读 · 课程模式</span>
          </div>

          <div class="canvas-stage">
            <NetworkCanvas
              v-if="topology && !lightboxOpen"
              :key="course.topologyId"
              ref="canvasRef"
              :topology-id="course.topologyId"
              :nodes="topology.nodes"
              :edges="topology.edges"
              :zones="topology.zones"
              mode="course"
              :fit-view-padding="0.025"
              :show-viewport-controls="false"
              :active-node-ids="activeNodeIds"
              :active-edge-ids="activeEdgeIds"
              :selected-node-id="selectedNodeId"
              :selected-edge-id="selectedEdgeId"
              @node-select="handleNodeSelect"
              @edge-select="handleEdgeSelect"
              @pane-click="handlePaneClick"
              @ready="handleCanvasReady"
            />
            <div v-if="!topology" class="object-empty">当前课程缺少拓扑数据。</div>
          </div>

          <div class="canvas-legend">
            <span class="legend-item"><i class="legend-swatch"></i>当前步骤高亮</span>
            <span class="legend-item"><i class="legend-swatch dim"></i>其他链路</span>
            <span class="legend-item">默认聚焦布局，全屏看图保留分区</span>
            <span class="legend-item">点击节点或连线查看知识卡，不改变网络状态</span>
          </div>
        </section>

        <aside v-if="!explainCollapsed" class="workbench-explain" aria-label="学习讲解">
          <div v-if="selectedNode" class="object-card explain-object" :data-relation="nodeRelation">
            <div class="object-card-head">
              <strong>{{ selectedNode.label }}</strong>
              <span class="relation-state" :class="nodeRelation">{{ nodeRelationLabel }}</span>
            </div>
            <div class="object-kv">
              <span><b>角色</b>{{ selectedNode.role }}</span>
              <span><b>类型</b>网络节点</span>
              <span v-if="selectedNode.ip"><b>IP</b>{{ selectedNode.ip }}</span>
            </div>
            <p v-if="selectedNode.note" class="object-note">{{ selectedNode.note }}</p>
            <p class="relation-note">{{ nodeRelationNote }}</p>
          </div>
          <div v-else-if="selectedEdge" class="object-card explain-object" :data-relation="edgeRelation">
            <div class="object-card-head">
              <strong>{{ selectedEdge.label ?? '未命名连线' }}</strong>
              <span class="relation-state" :class="edgeRelation">{{ edgeRelationLabel }}</span>
            </div>
            <div class="object-kv">
              <span><b>端点</b>{{ nodeLabel(selectedEdge.source) }} → {{ nodeLabel(selectedEdge.target) }}</span>
              <span><b>类型</b>{{ edgeKindLabel(selectedEdge.kind) }}</span>
              <span><b>方向</b>{{ edgeDirectionLabel(selectedEdge.direction) }}</span>
            </div>
            <p v-if="selectedEdge.note" class="object-note">{{ selectedEdge.note }}</p>
            <p class="relation-note">{{ edgeRelationNote }}</p>
          </div>

          <div class="detail-tabs" role="tablist" aria-label="课程学习区">
            <button
              v-for="tab in tabs"
              :key="tab.id"
              type="button"
              class="detail-tab"
              role="tab"
              :aria-selected="activeTab === tab.id"
              :class="{ active: activeTab === tab.id }"
              @click="selectTab(tab.id)"
            >
              {{ tab.label }}
            </button>
          </div>

          <div class="detail-panel">
            <template v-if="activeTab === 'plain'">
              <div v-if="currentStep" class="step-panel plain-step">
                <div class="step-mark">
                  <span>STEP</span>
                  <strong>{{ stepNumber(currentStepIndex) }}</strong>
                  <small>/ {{ stepCount }}</small>
                </div>
                <h2 class="step-title">{{ currentStep.title }}</h2>
                <p class="step-plain">{{ currentStep.plainText }}</p>
                <div v-if="currentStep.evidenceText" class="callout">
                  <span>证据 · 外部实验观察点</span>
                  <p>{{ currentStep.evidenceText }}</p>
                </div>
                <ul v-if="currentStep.directionHints?.length" class="hint-list">
                  <li v-for="hint in currentStep.directionHints" :key="hint">{{ hint }}</li>
                </ul>
                <details class="professional">
                  <summary>展开专业说明</summary>
                  <p>{{ currentStep.professionalText }}</p>
                </details>
                <div class="step-actions">
                  <button type="button" class="btn secondary small" :disabled="isFirstStep" @click="changeStep(-1)">
                    上一步
                  </button>
                  <button type="button" class="btn small" :disabled="isLastStep" @click="changeStep(1)">
                    下一步
                  </button>
                </div>
                <div v-if="showCompletion" class="completion-card">
                  <div class="completion-head">
                    <strong>本课完成 · 本机记录</strong>
                    <span>不代表认证</span>
                  </div>
                  <h4>本课学会了什么</h4>
                  <ul class="completion-list">
                    <li v-for="item in completionSummary" :key="item">{{ item }}</li>
                  </ul>
                  <div v-if="nextCourse" class="completion-next">
                    <span>推荐下一课</span>
                    <RouterLink :to="`/learn/${nextCourse.id}`">{{ nextCourse.title }}</RouterLink>
                  </div>
                  <div v-else class="completion-next">
                    <span>已到当前内容主线最后一课</span>
                    <RouterLink to="/courses">回到课程目录</RouterLink>
                  </div>
                  <div class="completion-actions">
                    <button type="button" class="btn secondary small" :disabled="!previousCourse" @click="goCourse(previousCourse?.id)">
                      上一课
                    </button>
                    <button type="button" class="btn secondary small" @click="restartCourse">复练</button>
                    <button type="button" class="btn small" @click="copyAsCanvas">复制为画布</button>
                  </div>
                  <p class="fineprint">本机阅读记录，不代表认证或能力证明。</p>
                </div>
                <div v-if="showReachedEnd" class="reached-end-card">
                  <div class="completion-head">
                    <strong>已到末步 · 阅读记录不完整</strong>
                    <span>不计为完成</span>
                  </div>
                  <p class="reached-end-text">
                    已浏览 {{ visitedStepCount }}/{{ stepCount }} 步，还有未浏览的步骤。补齐步骤后再查看本课完成记录。
                  </p>
                  <div class="completion-actions">
                    <button type="button" class="btn secondary small" @click="backToSteps">回到步骤导航</button>
                    <button v-if="nextCourse" type="button" class="btn ghost small" @click="goCourse(nextCourse.id)">
                      先看下一课
                    </button>
                    <button type="button" class="btn ghost small" @click="copyAsCanvas">复制为画布</button>
                  </div>
                  <div v-if="nextCourse" class="completion-next">
                    <span>推荐下一课（仅作参考）</span>
                    <RouterLink :to="`/learn/${nextCourse.id}`">{{ nextCourse.title }}</RouterLink>
                  </div>
                  <p class="fineprint">阅读记录不完整，不代表本课已完成。</p>
                </div>
                <p class="fineprint">
                  左右方向键可切步骤；本机阅读记录只写入当前浏览器，不代表认证或能力证明。
                </p>
              </div>
            </template>

            <template v-else-if="activeTab === 'theory'">
              <h3>专业理论</h3>
              <div class="theory-grid">
                <section v-for="section in course.proTheory" :key="section.heading" class="theory-section">
                  <h4>{{ section.heading }}</h4>
                  <p v-for="paragraph in section.paragraphs" :key="paragraph">{{ paragraph }}</p>
                  <ul v-if="section.bullets?.length">
                    <li v-for="bullet in section.bullets" :key="bullet">{{ bullet }}</li>
                  </ul>
                </section>
              </div>
            </template>

            <template v-else-if="activeTab === 'lab'">
              <LabGuidePanel :guide="course.lab" />
            </template>

            <template v-else-if="activeTab === 'challenge'">
              <h3>挑战</h3>
              <div class="challenge-list">
                <ChallengeCard
                  v-for="challenge in course.challenges"
                  :key="challenge.id"
                  :challenge="challenge"
                  :course-id="course.id"
                  :steps="reviewStepsFor(challenge)"
                  @attempted="refreshProgress"
                  @review-step="handleReviewStep"
                />
              </div>
            </template>

            <template v-else>
              <h3>总结与误区</h3>
              <div class="summary-columns">
                <div>
                  <h4>关键结论</h4>
                  <ul class="summary-list">
                    <li v-for="item in course.summary" :key="item">{{ item }}</li>
                  </ul>
                </div>
                <div>
                  <h4>常见误区</h4>
                  <div class="misconception-list">
                    <div v-for="item in course.misconceptions" :key="item.wrong" class="misconception">
                      <span><b>误区</b> {{ item.wrong }}</span>
                      <span><b>纠正</b> {{ item.right }}</span>
                    </div>
                  </div>
                </div>
              </div>
              <h4>来源</h4>
              <ul class="source-list">
                <li v-for="source in course.sources" :key="source.url">
                  <a :href="source.url" target="_blank" rel="noopener noreferrer">{{ source.title }}</a>
                  <template v-if="source.note">：{{ source.note }}</template>
                </li>
              </ul>
            </template>
          </div>
        </aside>
      </div>
    </div>

    <Teleport to="body">
      <div
        v-if="lightboxOpen && topology && currentStep"
        class="course-lightbox"
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-lightbox-title"
        @click.self="closeLightbox"
      >
        <div class="course-lightbox-panel">
          <div class="course-lightbox-canvas">
            <NetworkCanvas
              :key="course.topologyId"
              ref="lightboxCanvasRef"
              :topology-id="course.topologyId"
              :nodes="topology.nodes"
              :edges="topology.edges"
              :zones="topology.zones"
              mode="course"
              :fit-view-padding="0.025"
              :show-viewport-controls="true"
              :active-node-ids="activeNodeIds"
              :active-edge-ids="activeEdgeIds"
              :selected-node-id="selectedNodeId"
              :selected-edge-id="selectedEdgeId"
              @node-select="handleNodeSelect"
              @edge-select="handleEdgeSelect"
              @pane-click="handlePaneClick"
            />
          </div>

          <header class="course-lightbox-head">
            <div class="course-lightbox-titles">
              <p class="course-lightbox-eyebrow">全屏看图 · 只读 · 课程模式</p>
              <h2 id="course-lightbox-title" class="course-lightbox-title">{{ course.title }}</h2>
              <p class="course-lightbox-step">
                STEP {{ stepNumber(currentStepIndex) }} / {{ stepCount }} · {{ currentStep.title }}
              </p>
            </div>
            <button
              ref="closeLightboxButtonRef"
              type="button"
              class="course-lightbox-close"
              aria-label="关闭全屏看图"
              @click="closeLightbox"
            >
              关闭 ✕
            </button>
          </header>

          <footer class="course-lightbox-foot">
            <div class="course-lightbox-steps">
              <button type="button" class="btn secondary small" :disabled="isFirstStep" @click="changeStep(-1)">
                上一步
              </button>
              <span class="course-lightbox-stepcount">{{ currentStepIndex + 1 }} / {{ stepCount }}</span>
              <button type="button" class="btn small" :disabled="isLastStep" @click="changeStep(1)">
                下一步
              </button>
            </div>
            <div class="course-lightbox-object">
              <template v-if="selectedNode">
                <strong>{{ selectedNode.label }}</strong>
                <span>
                  当前对象 · 节点 · {{ selectedNode.role }}
                  <template v-if="selectedNode.ip"> · {{ selectedNode.ip }}</template>
                </span>
              </template>
              <template v-else-if="selectedEdge">
                <strong>{{ selectedEdge.label ?? '未命名连线' }}</strong>
                <span>
                  当前对象 · 连线 · {{ nodeLabel(selectedEdge.source) }} → {{ nodeLabel(selectedEdge.target) }}
                </span>
              </template>
              <template v-else>
                <strong>当前对象：未选择</strong>
                <span>点击拓扑中的节点或连线，知识卡会显示在这里。</span>
              </template>
            </div>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.course-page {
  padding: 8px 0 44px;
}

.breadcrumb {
  margin-bottom: 6px;
}

.compact-header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px 20px;
  padding: 8px 0 12px;
}

.course-header-main {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.course-kicker {
  margin-bottom: 0;
}

.course-title {
  max-width: 980px;
  margin-bottom: 0;
  font-size: clamp(24px, 2.5vw, 34px);
  line-height: 1.2;
}

.course-meta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 14px;
  color: var(--muted-strong);
  font-size: 12px;
}

.meta-item {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  min-width: 0;
}

.meta-item b {
  flex: 0 0 auto;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 500;
  letter-spacing: 0.05em;
}

.course-header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 1px;
}

.course-details {
  margin: 4px 0 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--panel);
}

.course-details > summary {
  padding: 9px 13px;
  color: var(--muted-strong);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.course-details[open] > summary {
  border-bottom: 1px solid var(--border);
}

.course-details-body {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 16px 22px;
  padding: 13px;
}

.details-group {
  display: grid;
  align-content: start;
  gap: 8px;
  min-width: 0;
}

.details-group h3 {
  margin: 0;
  font-size: 14px;
}

.details-why {
  display: grid;
  gap: 2px;
}

.details-why h4 {
  margin: 0;
  color: var(--text);
  font-size: 12px;
}

.details-why p {
  margin: 0;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.7;
}

.course-details .course-tags {
  padding: 4px 0 0;
  border-bottom: 0;
}

.course-details .course-sources {
  padding: 0;
}

.course-details .course-sources a {
  font-size: 11px;
}

.workbench {
  display: grid;
  grid-template-columns: 208px minmax(0, 1fr) clamp(380px, 30vw, 420px);
  grid-template-rows: minmax(0, 1fr);
  align-items: stretch;
  gap: 14px;
  height: clamp(560px, calc(100vh - var(--header-height) - 190px), 840px);
  padding: 12px 0 0;
}

.workbench.nav-collapsed {
  grid-template-columns: minmax(0, 1fr) clamp(380px, 30vw, 420px);
}

.workbench.explain-collapsed {
  grid-template-columns: 208px minmax(0, 1fr);
}

.workbench.nav-collapsed.explain-collapsed {
  grid-template-columns: minmax(0, 1fr);
}

.workbench-nav {
  position: static;
  align-content: start;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  padding: 12px;
}

.workbench-canvas {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 8px;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.canvas-toolbar {
  min-width: 0;
}

.canvas-stage {
  height: auto;
  min-height: 0;
}

.canvas-legend {
  min-height: 16px;
}

.workbench-explain {
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.explain-object {
  flex: 0 1 auto;
  max-height: 38%;
  overflow-y: auto;
}

.relation-state {
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.04em;
}

.relation-state.active {
  color: var(--accent);
}

.relation-state.context {
  color: var(--muted);
}

.relation-note {
  margin: 0;
  padding-top: 5px;
  border-top: 1px dashed var(--border);
  color: var(--muted);
  font-size: 10px;
  line-height: 1.65;
}

.workbench-explain .detail-tabs {
  flex: 0 0 auto;
  gap: 4px;
  margin-bottom: 0;
  padding-bottom: 7px;
}

.workbench-explain .detail-tab {
  min-height: 29px;
  padding: 0 9px;
  font-size: 11px;
}

.workbench-explain .detail-panel {
  flex: 1 1 auto;
  min-height: 0;
  padding: 13px 15px;
  overflow-y: auto;
  border-radius: var(--radius-sm);
}

.detail-panel > h3 {
  margin-bottom: 10px;
  font-size: 16px;
}

.detail-panel .step-panel {
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
}

.workbench-explain .theory-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
}

.workbench-explain .theory-section {
  padding: 12px 13px;
}

.workbench-explain .summary-columns {
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.completion-card {
  display: grid;
  gap: 8px;
  padding: 12px 13px;
  border: 1px solid rgba(53, 214, 162, 0.32);
  border-radius: var(--radius-sm);
  background: var(--ok-wash);
}

.completion-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.completion-head strong {
  color: var(--ok);
  font-size: 13px;
}

.completion-head span {
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 9px;
}

.completion-card h4 {
  margin: 0;
  font-size: 12px;
}

.completion-list {
  display: grid;
  gap: 3px;
  margin: 0;
  padding-left: 16px;
  color: var(--muted-strong);
  font-size: 11px;
  line-height: 1.65;
}

.completion-next {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
  color: var(--muted);
  font-size: 11px;
}

.completion-next a {
  color: var(--accent);
  font-weight: 700;
}

.completion-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.reached-end-card {
  display: grid;
  gap: 8px;
  padding: 12px 13px;
  border: 1px solid rgba(245, 196, 81, 0.36);
  border-radius: var(--radius-sm);
  background: var(--warn-wash);
}

.reached-end-card .completion-head strong {
  color: var(--warn);
}

.reached-end-text {
  margin: 0;
  color: var(--muted-strong);
  font-size: 11px;
  line-height: 1.65;
}

@media (max-width: 1100px) {
  .workbench,
  .workbench.nav-collapsed,
  .workbench.explain-collapsed,
  .workbench.nav-collapsed.explain-collapsed {
    grid-template-columns: minmax(0, 1fr);
    height: auto;
    padding-top: 8px;
  }

  .workbench-nav {
    height: auto;
    overflow-y: visible;
  }

  .workbench-canvas {
    height: auto;
  }

  .canvas-stage {
    height: clamp(360px, 52vh, 520px);
    min-height: 340px;
  }

  .workbench-explain {
    height: auto;
  }

  .explain-object {
    max-height: none;
  }

  .workbench-explain .detail-panel {
    overflow-y: visible;
  }

  .compact-header {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 900px) {
  .course-details-body {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 720px) {
  .course-lightbox-foot {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding-top: 34px;
  }

  .course-lightbox-object {
    max-width: none;
    text-align: left;
  }
}

@media (max-width: 560px) {
  .course-page {
    padding-bottom: 28px;
  }

  .course-title {
    font-size: 24px;
  }

  .course-header-actions {
    width: 100%;
  }

  .course-header-actions .btn {
    flex: 1;
  }

  .canvas-legend {
    gap: 6px 10px;
  }

  .canvas-stage {
    height: 500px;
  }

  .canvas-toolbar .canvas-tool {
    padding: 0 7px;
  }

  .workbench-explain .detail-tab {
    padding: 0 7px;
  }
}
</style>