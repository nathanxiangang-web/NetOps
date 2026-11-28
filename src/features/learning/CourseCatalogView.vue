<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CourseCard from '@/components/CourseCard.vue'
import { courseById, courses, levelMeta } from '@/content'
import type { CourseLevel, LabStatus, LocalProgress } from '@/domain/types'
import { getProgress } from '@/storage/localStore'

const LEVELS: CourseLevel[] = ['L1', 'L2', 'L3', 'L4', 'L5']
const labStatusOrder: LabStatus[] = ['verified', 'guide-only', 'partial']

const route = useRoute()
const router = useRouter()

function normalizeLevel(value: unknown): CourseLevel | 'all' {
  const candidate = Array.isArray(value) ? value[0] : value
  return LEVELS.find((level) => level === candidate) ?? 'all'
}

const publishedCourses = computed(() => courses.filter((course) => course.publicationStatus === 'published'))

const levelFilter = ref<CourseLevel | 'all'>(normalizeLevel(route.query.level))
const labFilter = ref<LabStatus | 'all'>('all')
const query = ref('')

watch(
  () => route.query.level,
  (value) => {
    levelFilter.value = normalizeLevel(value)
  },
)

function setLevelFilter(level: CourseLevel | 'all') {
  levelFilter.value = level
  const nextQuery = { ...route.query }
  if (level === 'all') {
    delete nextQuery.level
  } else {
    nextQuery.level = level
  }
  void router.replace({ name: 'courses', query: nextQuery })
}

const levelCounts = computed(() => {
  const counts: Record<CourseLevel, number> = { L1: 0, L2: 0, L3: 0, L4: 0, L5: 0 }
  publishedCourses.value.forEach((course) => {
    counts[course.level] += 1
  })
  return counts
})

const availableLabStatuses = computed(() => {
  const present = new Set(publishedCourses.value.map((course) => course.lab.status))
  return labStatusOrder.filter((status) => present.has(status))
})

function labLabel(status: LabStatus): string {
  if (status === 'verified') return '已实机验证'
  if (status === 'partial') return '部分支持'
  return '文档指导'
}

const filteredCourses = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  return publishedCourses.value.filter((course) => {
    if (levelFilter.value !== 'all' && course.level !== levelFilter.value) return false
    if (labFilter.value !== 'all' && course.lab.status !== labFilter.value) return false
    if (!keyword) return true
    return (
      course.title.toLowerCase().includes(keyword) ||
      course.question.toLowerCase().includes(keyword) ||
      course.id.toLowerCase().includes(keyword) ||
      course.topicIds.some((topicId) => topicId.toLowerCase().includes(keyword))
    )
  })
})

function resetFilters() {
  labFilter.value = 'all'
  query.value = ''
  setLevelFilter('all')
}

const progress = ref<LocalProgress[]>([])
const progressUnavailable = ref(false)

onMounted(() => {
  try {
    progress.value = getProgress()
  } catch {
    progressUnavailable.value = true
  }
})

const progressById = computed(() => new Map(progress.value.map((entry) => [entry.courseId, entry])))

const latestProgress = computed(() =>
  [...progress.value]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .find((entry) => courseById.has(entry.courseId)),
)

const latestCourse = computed(() => {
  const entry = latestProgress.value
  return entry ? courseById.get(entry.courseId) : undefined
})

const latestStepIndex = computed(() => {
  const entry = latestProgress.value
  const course = latestCourse.value
  if (!entry || !course) return 0
  const index = course.steps.findIndex((step) => step.id === entry.lastStepId)
  return index >= 0 ? index : 0
})

const latestStep = computed(() => latestCourse.value?.steps[latestStepIndex.value])

const latestPercent = computed(() => {
  const course = latestCourse.value
  const entry = latestProgress.value
  if (!course) return 0
  if (entry?.read) return 100
  if (!entry?.lastStepId) return 0
  const index = course.steps.findIndex((step) => step.id === entry.lastStepId)
  if (index < 0) return 0
  return Math.round(((index + 1) / course.steps.length) * 100)
})

const resumeCourseId = computed(() => latestCourse.value?.id ?? 'l1-ping-path')
</script>

<template>
  <div>
    <section class="catalog-hero">
      <div class="container">
        <div class="eyebrow">COURSE CATALOG</div>
        <h1 class="page-title">课程目录</h1>
        <p class="page-lede">
          按层级、实验状态与关键词筛选 {{ publishedCourses.length }} 门已发布课程；不设解锁门槛，进度来自本机记录。
        </p>
      </div>
    </section>

    <div class="container page-shell">
      <div class="catalog-resume" :class="{ 'is-empty': !latestCourse }">
        <div class="catalog-resume-copy">
          <span class="catalog-resume-label">
            {{ latestCourse ? '继续最近课程' : progressUnavailable ? '本机存储不可用' : '从 L1 开始' }}
          </span>
          <template v-if="latestCourse && latestStep">
            <strong>{{ latestCourse.title }}</strong>
            <span>
              第 {{ latestStepIndex + 1 }} 步「{{ latestStep.title }}」 · {{ latestPercent }}%
            </span>
          </template>
          <template v-else>
            <strong>从 L1 打开第一课</strong>
            <span>尚无本机记录，先读一次 Ping 的完整旅程。</span>
          </template>
        </div>
        <div class="catalog-resume-actions">
          <RouterLink
            class="btn small"
            :to="{ name: 'course', params: { courseId: resumeCourseId } }"
          >
            {{ latestCourse ? '继续学习' : '从 L1 开始' }}
          </RouterLink>
          <RouterLink v-if="latestCourse" class="btn ghost small" to="/notes">查看记录</RouterLink>
        </div>
      </div>
      <p v-if="progressUnavailable" class="catalog-storage-note">
        当前浏览器本地存储不可用，学习进度不会保存。
      </p>

      <div class="catalog-filters">
        <div class="filter-row">
          <span class="filter-label">层级</span>
          <div class="chips">
            <button
              type="button"
              class="chip"
              :class="{ active: levelFilter === 'all' }"
              @click="setLevelFilter('all')"
            >
              全部
              <small>{{ publishedCourses.length }}</small>
            </button>
            <button
              v-for="level in LEVELS"
              :key="level"
              type="button"
              class="chip"
              :class="{ active: levelFilter === level }"
              @click="setLevelFilter(level)"
            >
              {{ level }} · {{ levelMeta[level].short }}
              <small>{{ levelCounts[level] }}</small>
            </button>
          </div>
        </div>

        <div v-if="availableLabStatuses.length > 0" class="filter-row">
          <span class="filter-label">实验状态</span>
          <div class="chips">
            <button
              type="button"
              class="chip"
              :class="{ active: labFilter === 'all' }"
              @click="labFilter = 'all'"
            >
              全部实验状态
            </button>
            <button
              v-for="status in availableLabStatuses"
              :key="status"
              type="button"
              class="chip"
              :class="{ active: labFilter === status }"
              @click="labFilter = status"
            >
              {{ labLabel(status) }}
            </button>
          </div>
        </div>

        <div class="filter-row">
          <span class="filter-label">搜索</span>
          <label class="catalog-search">
            <span class="sr-only">关键词搜索</span>
            <input
              v-model="query"
              class="input"
              type="search"
              placeholder="标题、问题式标题或主题 ID"
              autocomplete="off"
            />
          </label>
        </div>
      </div>

      <div class="catalog-summary">
        <span>
          实时匹配 <strong>{{ filteredCourses.length }}</strong> 门 / 共
          {{ publishedCourses.length }} 门已发布课程
        </span>
        <button
          v-if="levelFilter !== 'all' || labFilter !== 'all' || query.trim() !== ''"
          type="button"
          class="chip"
          @click="resetFilters"
        >
          清除筛选
        </button>
      </div>

      <div v-if="filteredCourses.length > 0" class="catalog-grid">
        <CourseCard
          v-for="course in filteredCourses"
          :key="course.id"
          :course="course"
          :progress="progressById.get(course.id)"
        />
      </div>
      <div v-else class="catalog-empty">
        <strong>没有匹配的课程</strong>
        <span>换一个层级、实验状态或更短的关键词再试。</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.catalog-hero {
  padding: 26px 0 18px;
}

.catalog-hero .page-title {
  margin-bottom: 6px;
  font-size: clamp(28px, 3.2vw, 40px);
}

.catalog-hero .page-lede {
  max-width: 780px;
  margin-bottom: 0;
  font-size: 13px;
}

.page-shell {
  padding-top: 18px;
}

.catalog-resume {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  margin-bottom: 16px;
  padding: 13px 16px;
  border: 1px solid var(--accent-line);
  border-radius: var(--radius-md);
  background:
    radial-gradient(circle at 94% 0%, rgba(56, 212, 255, 0.12), transparent 46%),
    var(--panel);
}

.catalog-resume.is-empty {
  border-color: var(--border);
}

.catalog-resume-copy {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 12px;
  min-width: 0;
}

.catalog-resume-label {
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.catalog-resume-copy strong {
  color: var(--text-strong);
  font-size: 14px;
}

.catalog-resume-copy > span:not(.catalog-resume-label) {
  color: var(--muted);
  font-size: 12px;
}

.catalog-resume-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.catalog-storage-note {
  margin: -6px 0 12px;
  color: var(--warn);
  font-family: var(--font-mono);
  font-size: 10px;
}

.catalog-filters {
  gap: 12px;
  margin-bottom: 16px;
  padding: 15px 16px;
}

.filter-row {
  gap: 6px 10px;
}

.filter-label {
  min-width: 58px;
  font-size: 10px;
}

.catalog-search {
  width: min(440px, 100%);
}

.catalog-summary {
  margin-bottom: 12px;
}

.catalog-grid {
  gap: 12px;
  padding-bottom: 44px;
}

@media (max-width: 560px) {
  .catalog-hero {
    padding: 20px 0 14px;
  }

  .catalog-hero .page-title {
    font-size: 30px;
  }

  .catalog-resume {
    align-items: flex-start;
  }

  .catalog-resume-actions {
    width: 100%;
  }

  .filter-row {
    align-items: flex-start;
  }

  .filter-label {
    width: 100%;
    min-width: 0;
  }

  .catalog-search {
    width: 100%;
  }

  .chip {
    min-height: 30px;
    padding: 0 10px;
    font-size: 11px;
  }
}
</style>