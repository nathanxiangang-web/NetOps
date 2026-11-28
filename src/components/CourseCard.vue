<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { courseById, levelMeta } from '@/content'
import { resolveCourseProgressState, resolveVisitedStepIds } from '@/domain/learning'
import type { CourseProgressState } from '@/domain/learning'
import type { Course, LocalProgress } from '@/domain/types'

const props = withDefaults(
  defineProps<{
    course: Course
    progress?: LocalProgress
    showPathHint?: boolean
  }>(),
  {
    progress: undefined,
    showPathHint: true,
  },
)

const meta = computed(() => levelMeta[props.course.level])
const prerequisiteTitles = computed(() =>
  props.course.prerequisites.map((id) => courseById.get(id)?.title ?? id),
)
const labStatus = computed(() => {
  if (props.course.lab.status === 'verified') {
    return { label: '已实机验证', tone: 'ok' }
  }
  if (props.course.lab.status === 'partial') {
    return { label: '部分支持', tone: 'accent' }
  }
  return { label: '文档指导', tone: 'warn' }
})

const storedVisitedStepIds = computed(() =>
  resolveVisitedStepIds(props.progress, props.course.steps),
)

const readStepCount = computed(() => storedVisitedStepIds.value.length)

const progressState = computed<CourseProgressState>(() =>
  resolveCourseProgressState(props.progress, props.course.steps),
)

const progressLabel = computed(() => {
  if (progressState.value === 'completed') return '已完成'
  if (progressState.value === 'reached-end') {
    return `已到末步 · ${readStepCount.value}/${props.course.steps.length}`
  }
  if (progressState.value === 'reading') return `已浏览 ${readStepCount.value}/${props.course.steps.length}`
  if (progressState.value === 'attempted') return '已尝试挑战'
  return '未开始'
})

const progressPercent = computed(() => {
  if (progressState.value === 'completed') return 100
  if (progressState.value === 'reading' || progressState.value === 'reached-end') {
    return Math.round((readStepCount.value / props.course.steps.length) * 100)
  }
  return 0
})

const showPercent = computed(
  () => progressState.value === 'completed' || progressState.value === 'reading' || progressState.value === 'reached-end',
)
</script>

<template>
  <RouterLink
    class="course-card"
    :to="{ name: 'course', params: { courseId: course.id } }"
    :style="{ '--level-accent': meta.accent }"
    :data-progress-state="progressState"
  >
    <div class="course-card-top">
      <span class="course-level">{{ course.level }} · {{ meta.short }}</span>
      <span class="course-card-meta">{{ course.minutes }} 分钟 · {{ course.steps.length }} 步</span>
    </div>
    <h3>{{ course.title }}</h3>
    <p class="course-question">{{ course.question }}</p>

    <div class="course-progress" :aria-label="`本机进度：${progressLabel}`">
      <div class="course-progress-head">
        <span class="course-progress-label">{{ progressLabel }}</span>
        <span v-if="showPercent" class="course-progress-percent">{{ progressPercent }}%</span>
      </div>
      <span class="course-progress-bar" aria-hidden="true">
        <i :style="{ width: `${progressPercent}%` }"></i>
      </span>
    </div>

    <div class="course-card-facts">
      <span v-if="showPathHint" class="course-fact">
        <b>先修</b>
        {{ prerequisiteTitles.length > 0 ? prerequisiteTitles.join('、') : '无' }}
      </span>
    </div>
    <div class="course-card-foot">
      <span class="badge" :class="labStatus.tone">{{ labStatus.label }}</span>
      <span class="course-cta">进入课程 →</span>
    </div>
  </RouterLink>
</template>

<style scoped>
.course-card {
  min-height: 0;
  padding: 17px 18px;
  gap: 8px;
}

.course-card h3 {
  font-size: 16px;
}

.course-question {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.course-progress {
  display: grid;
  gap: 6px;
  margin-top: 2px;
}

.course-progress-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.course-progress-label {
  color: var(--muted-strong);
  font-size: 11px;
  font-weight: 700;
}

.course-progress-percent {
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 10px;
}

.course-progress-bar {
  display: block;
  height: 4px;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--muted) 20%, transparent);
}

.course-progress-bar i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--muted);
  transition: width 0.3s var(--ease);
}

.course-card[data-progress-state='completed'] .course-progress-label {
  color: var(--ok);
}

.course-card[data-progress-state='completed'] .course-progress-bar i {
  background: var(--ok);
}

.course-card[data-progress-state='reading'] .course-progress-label {
  color: var(--accent);
}

.course-card[data-progress-state='reading'] .course-progress-bar i {
  background: linear-gradient(90deg, var(--accent-deep), var(--accent));
}

.course-card[data-progress-state='reached-end'] .course-progress-label {
  color: var(--warn);
}

.course-card[data-progress-state='reached-end'] .course-progress-bar i {
  background: var(--warn);
}

.course-card[data-progress-state='attempted'] .course-progress-label {
  color: var(--warn);
}

.course-card[data-progress-state='attempted'] .course-progress-bar i {
  background: var(--warn);
}

.course-card-facts {
  margin-top: auto;
  padding-top: 8px;
}

.course-card-foot {
  padding-top: 2px;
}
</style>