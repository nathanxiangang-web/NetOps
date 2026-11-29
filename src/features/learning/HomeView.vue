<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import CourseCard from '@/components/CourseCard.vue'
import ProgressRing from '@/components/ProgressRing.vue'
import { contentStats, courseById, courses, learningPaths, levelMeta, publicTopicCoverage } from '@/content'
import type { Course, CourseLevel, LocalProgress } from '@/domain/types'
import { getProgress } from '@/storage/localStore'

const levels: CourseLevel[] = ['L1', 'L2', 'L3', 'L4', 'L5']
const publishedCourses = computed(() => courses.filter((course) => course.publicationStatus === 'published'))

function levelCourses(level: CourseLevel): Course[] {
  return publishedCourses.value.filter((course) => course.level === level)
}

function levelFirst(level: CourseLevel): Course | undefined {
  return levelCourses(level)[0]
}

function pathCourses(courseIds: string[]): Course[] {
  return courseIds
    .map((id) => courseById.get(id))
    .filter((course): course is Course => course !== undefined)
}

function pathLevels(courseIds: string[]): CourseLevel[] {
  const present = new Set(pathCourses(courseIds).map((course) => course.level))
  return levels.filter((level) => present.has(level))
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

function progressPercentFor(course: Course | undefined, entry: LocalProgress | undefined): number {
  if (!course) return 0
  if (entry?.read) return 100
  if (!entry?.lastStepId) return 0
  const index = course.steps.findIndex((step) => step.id === entry.lastStepId)
  if (index < 0) return 0
  return Math.round(((index + 1) / course.steps.length) * 100)
}

const latestPercent = computed(() => progressPercentFor(latestCourse.value, latestProgress.value))

const recommendedCourse = computed(() => courseById.get('l1-ping-path'))
const resumeCourseId = computed(() => latestCourse.value?.id ?? recommendedCourse.value?.id ?? 'l1-ping-path')

const searchQuery = ref('')
const searchResults = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return []
  return publishedCourses.value.filter((course) => {
    return (
      course.title.toLowerCase().includes(query) ||
      course.question.toLowerCase().includes(query) ||
      course.id.toLowerCase().includes(query) ||
      course.topicIds.some((topicId) => topicId.toLowerCase().includes(query))
    )
  })
})

const coveredTopics = computed(
  () => publicTopicCoverage.filter((topic) => topic.courseIds.length > 0).length,
)
</script>

<template>
  <div>
    <section class="home-hero hero-shell">
      <div class="container home-hero-inner">
        <div class="home-hero-copy hero-copy">
          <div class="eyebrow">NETOPS · 拓扑学习工作台</div>
          <h1 class="home-hero-title hero-title">
            以拓扑学网络，<br />
            <span>从一次 Ping 读懂路径。</span>
          </h1>
          <p class="home-hero-lede hero-lede">
            {{ contentStats.courseCount }} 门课程从 L1 排到 L5：先明确从哪里开始、上次停在哪，再沿一张合成拓扑看设备职责、转发路径与排障证据。
          </p>
          <div class="home-hero-actions hero-actions">
            <RouterLink class="btn" :to="{ name: 'course', params: { courseId: resumeCourseId } }">
              {{ latestCourse ? '继续学习' : '开始学习' }}
            </RouterLink>
            <RouterLink class="btn secondary" to="/courses">浏览全部课程</RouterLink>
          </div>
          <ul class="hero-meta hero-meta-compact">
            <li class="hero-meta-item">无协议模拟</li>
            <li class="hero-meta-item">本机保存</li>
            <li class="hero-meta-item">不连接真实设备</li>
          </ul>
        </div>

        <aside class="resume-panel" :class="{ 'is-empty': !latestCourse }">
          <template v-if="latestCourse && latestProgress && latestStep">
            <div class="resume-label">
              <span class="resume-dot"></span>
              继续学习
            </div>
            <h2 class="resume-title">{{ latestCourse.title }}</h2>
            <p class="resume-step">
              上次停在第 {{ latestStepIndex + 1 }} 步「{{ latestStep.title }}」
            </p>
            <div class="resume-meter-row">
              <ProgressRing
                :value="latestPercent"
                :size="84"
                :caption="latestProgress.read ? '已读完' : '本机进度'"
              />
              <div class="resume-meter-copy">
                <strong>{{ latestCourse.level }} · {{ levelMeta[latestCourse.level].short }}</strong>
                <span>{{ latestProgress.read ? '本机已完成阅读' : `已完成 ${latestPercent}%` }}</span>
                <span class="resume-hint">进度仅来自本机记录，不代表认证。</span>
              </div>
            </div>
            <div class="resume-actions">
              <RouterLink
                class="btn"
                :to="{ name: 'course', params: { courseId: latestCourse.id } }"
              >
                继续这一步
              </RouterLink>
              <RouterLink class="btn ghost small" to="/notes">查看记录</RouterLink>
            </div>
          </template>

          <template v-else>
            <div class="resume-label">
              <span class="resume-dot"></span>
              {{ progressUnavailable ? '本机存储不可用' : '尚未开始' }}
            </div>
            <h2 class="resume-title">
              从「{{ recommendedCourse?.title ?? 'L1 入门' }}」开始
            </h2>
            <p class="resume-step">
              当前浏览器还没有学习记录。先把一次 Ping 拆成网关、ARP 与转发路径，再决定下一级。
            </p>
            <div class="resume-start-meta">
              <span>{{ recommendedCourse?.level ?? 'L1' }}</span>
              <span>{{ recommendedCourse?.steps.length ?? 0 }} 步</span>
              <span>{{ recommendedCourse?.minutes ?? 0 }} 分钟</span>
              <span>开放进入</span>
            </div>
            <div class="resume-actions">
              <RouterLink
                class="btn"
                :to="{ name: 'course', params: { courseId: 'l1-ping-path' } }"
              >
                从第一课开始
              </RouterLink>
              <RouterLink class="btn ghost small" to="/courses">浏览全部课程</RouterLink>
            </div>
            <p v-if="progressUnavailable" class="fineprint">
              当前浏览器本地存储不可用，阅读记录无法保存。
            </p>
            <p v-else class="fineprint">进度只写入本机 localStorage，不会上传到服务器。</p>
          </template>
        </aside>
      </div>
    </section>

    <div class="container">
      <p class="thin-meta">
        <span>{{ contentStats.courseCount }} 门课程</span>
        <span class="thin-sep" aria-hidden="true">/</span>
        <span>{{ contentStats.stepCount }} 步</span>
        <span class="thin-sep" aria-hidden="true">/</span>
        <span>{{ levels.length }} 级</span>
        <span class="thin-sep" aria-hidden="true">/</span>
        <span>
          {{ contentStats.verifiedLabCount }} 实机验证 + {{ contentStats.guideOnlyLabCount }} 指导
        </span>
      </p>
    </div>

    <section class="container home-section track-section">
      <div class="section-head compact-head">
        <div>
          <div class="eyebrow">OPEN LADDER</div>
          <h2 class="section-title compact-title">学习主线</h2>
          <p class="section-lede">从 L1 到 L5 的开放阶梯，不设解锁门槛，任选一级进入。</p>
        </div>
        <RouterLink class="btn ghost small" to="/courses">全部 {{ publishedCourses.length }} 门</RouterLink>
      </div>

      <ol class="stage-track">
        <li
          v-for="(level, index) in levels"
          :key="level"
          class="stage-item"
          :style="{ '--level-accent': levelMeta[level].accent }"
        >
          <RouterLink
            class="stage-link"
            :to="{ name: 'courses', query: { level } }"
            :aria-label="`${level} ${levelMeta[level].short}，${levelCourses(level).length} 门课程`"
          >
            <div class="stage-top">
              <span class="stage-level">{{ level }}</span>
              <span class="stage-index">0{{ index + 1 }}</span>
            </div>
            <strong class="stage-theme">{{ levelMeta[level].short }}</strong>
            <span class="stage-count">{{ levelCourses(level).length }} 门课程 · 开放进入</span>
            <p v-if="levelFirst(level)" class="stage-first">{{ levelFirst(level)?.question }}</p>
            <p v-else class="stage-first stage-empty">这一级暂无已发布课程</p>
            <small v-if="levelFirst(level)" class="stage-course">{{ levelFirst(level)?.title }}</small>
          </RouterLink>
        </li>
      </ol>
    </section>

    <section class="container home-section map-section">
      <div class="map-head">
        <div class="map-head-copy">
          <div class="eyebrow">COURSE MAP</div>
          <h2 class="section-title compact-title">课程地图</h2>
          <p class="section-lede">{{ contentStats.courseCount }} 门课程按 L1–L5 排列；卡片进度读取本机记录，未开始就如实显示。</p>
        </div>
        <div class="map-tools">
          <label class="map-search">
            <span class="sr-only">搜索课程</span>
            <input
              v-model="searchQuery"
              class="input"
              type="search"
              placeholder="搜索标题 / 问题 / topicId"
              autocomplete="off"
            />
          </label>
          <span class="map-count"><strong>{{ publishedCourses.length }}</strong> 门</span>
        </div>
      </div>

      <div v-if="searchQuery.trim()" class="map-results">
        <p class="map-results-count">匹配 {{ searchResults.length }} 门课程，结果直接进入课程页。</p>
        <ul v-if="searchResults.length > 0" class="map-results-list">
          <li v-for="course in searchResults" :key="course.id">
            <RouterLink :to="{ name: 'course', params: { courseId: course.id } }">
              <span class="result-level">{{ course.level }}</span>
              <span class="result-title">{{ course.title }}</span>
              <span class="result-question">{{ course.question }}</span>
              <span class="result-arrow">→</span>
            </RouterLink>
          </li>
        </ul>
        <p v-else class="map-results-empty">没有匹配的课程，换一个更短的关键词试试。</p>
      </div>

      <div class="level-list compact-levels">
        <section
          v-for="level in levels"
          :key="level"
          class="level-block compact-level"
          :style="{ '--level-accent': levelMeta[level].accent }"
        >
          <div class="level-head compact-level-head">
            <span class="level-badge"><i class="level-dot"></i>{{ level }}</span>
            <h3>{{ levelMeta[level].short }}</h3>
            <span class="level-count">{{ levelCourses(level).length }} 门课程</span>
            <RouterLink class="level-filter-link" :to="{ name: 'courses', query: { level } }">
              只看 {{ level }} →
            </RouterLink>
          </div>
          <p class="level-desc">{{ levelMeta[level].description }}</p>
          <div v-if="levelCourses(level).length > 0" class="level-grid">
            <CourseCard
              v-for="course in levelCourses(level)"
              :key="course.id"
              :course="course"
              :progress="progressById.get(course.id)"
            />
          </div>
          <p v-else class="empty-inline">这一级暂无已发布课程。</p>
        </section>
      </div>
    </section>

    <section class="container home-section fold-section">
      <details class="fold">
        <summary>
          <span class="fold-heading">
            <strong>推荐路径</strong>
            <small>{{ learningPaths.length }} 条 · 按先修顺序，可选而不锁关</small>
          </span>
        </summary>
        <div class="path-list">
          <article v-for="path in learningPaths" :key="path.id" class="path-row">
            <div class="path-row-head">
              <h3>{{ path.title }}</h3>
              <span class="path-row-meta">
                {{ path.courseIds.length }} 门 · {{ pathLevels(path.courseIds).join(' / ') }}
              </span>
            </div>
            <p>{{ path.description }}</p>
            <ul class="path-links">
              <li v-for="(course, index) in pathCourses(path.courseIds)" :key="course.id">
                <RouterLink :to="{ name: 'course', params: { courseId: course.id } }">
                  <span class="path-order">{{ index + 1 }}</span>
                  <span class="path-course-title">{{ course.title }}</span>
                  <span class="path-course-level">{{ course.level }}</span>
                </RouterLink>
              </li>
            </ul>
          </article>
        </div>
      </details>

      <details class="fold fold-topics">
        <summary>
          <span class="fold-heading">
            <strong>公共主题覆盖</strong>
            <small>{{ coveredTopics }} / {{ publicTopicCoverage.length }} 已覆盖，缺口如实标记</small>
          </span>
        </summary>
        <div class="topic-grid">
          <template v-for="topic in publicTopicCoverage" :key="topic.id">
            <RouterLink
              v-if="topic.courseIds.length > 0"
              class="topic-chip"
              :to="{ name: 'course', params: { courseId: topic.courseIds[0] } }"
            >
              {{ topic.label }}
              <small>{{ topic.courseIds.length }} 门</small>
            </RouterLink>
            <span v-else class="topic-chip topic-chip-pending">
              {{ topic.label }}
              <small>后续扩展</small>
            </span>
          </template>
        </div>
      </details>
    </section>

    <footer class="end-strip">
      <div class="container end-strip-inner">
        <ul class="end-points">
          <li>无协议模拟</li>
          <li>本机保存</li>
          <li>不连接真实设备</li>
          <li>不发送报文</li>
        </ul>
        <p class="end-note">
          合成拓扑与静态教学；学习记录、个人画布仅保存在本机 localStorage；不伪造实验验证与能力认证。
        </p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.hero-shell {
  padding: 44px 0 30px;
}

.home-hero-inner {
  grid-template-columns: minmax(0, 1.05fr) minmax(360px, 0.95fr);
  align-items: center;
  gap: clamp(24px, 3.6vw, 56px);
}

.hero-copy {
  padding: 0;
}

.hero-title {
  margin-bottom: 16px;
  font-size: clamp(30px, 3.6vw, 48px);
  line-height: 1.12;
}

.hero-lede {
  max-width: 560px;
  margin-bottom: 18px;
  font-size: clamp(13px, 1.1vw, 15px);
  line-height: 1.75;
}

.hero-actions {
  margin-bottom: 18px;
}

.hero-actions .btn {
  min-height: 42px;
  padding: 0 18px;
}

.hero-meta-compact {
  gap: 6px;
}

.resume-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 316px;
  padding: 24px 26px;
  border: 1px solid var(--accent-line);
  border-radius: var(--radius-lg);
  background:
    radial-gradient(circle at 88% 10%, rgba(56, 212, 255, 0.16), transparent 46%),
    linear-gradient(155deg, rgba(56, 212, 255, 0.05), transparent 56%),
    var(--panel);
  box-shadow: var(--shadow-soft);
}

.resume-panel.is-empty {
  border-color: var(--border);
  background:
    radial-gradient(circle at 90% 8%, rgba(56, 212, 255, 0.09), transparent 46%),
    var(--panel);
}

.resume-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 10px;
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.resume-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 10px rgba(56, 212, 255, 0.75);
}

.resume-title {
  margin: 0 0 8px;
  color: var(--text-strong);
  font-size: 21px;
  letter-spacing: -0.035em;
  line-height: 1.35;
}

.resume-step {
  margin: 0 0 14px;
  color: var(--muted-strong);
  font-size: 13px;
  line-height: 1.65;
}

.resume-meter-row {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 16px;
}

.resume-meter-copy {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.resume-meter-copy strong {
  color: var(--text);
  font-size: 13px;
}

.resume-meter-copy span {
  color: var(--muted);
  font-size: 12px;
}

.resume-meter-copy .resume-hint {
  font-family: var(--font-mono);
  font-size: 10px;
}

.resume-start-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}

.resume-start-meta span {
  padding: 4px 9px;
  border: 1px solid var(--border);
  border-radius: var(--radius-pill);
  background: var(--panel-soft);
  color: var(--muted-strong);
  font-family: var(--font-mono);
  font-size: 10px;
}

.resume-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.resume-panel .fineprint {
  margin: 10px 0 0;
}

.thin-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 0;
  margin: 0;
  padding: 11px 0;
  border-bottom: 1px solid var(--border);
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.02em;
}

.thin-meta span {
  display: inline-flex;
  align-items: center;
}

.thin-meta .thin-sep {
  margin: 0 10px;
  color: var(--border-strong);
}

.home-section {
  padding-top: 38px;
}

.compact-head {
  margin-bottom: 16px;
}

.compact-title {
  margin-bottom: 4px;
  font-size: clamp(24px, 2.2vw, 30px);
}

.compact-head .section-lede,
.map-head .section-lede {
  font-size: 13px;
}

.stage-track {
  position: relative;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.stage-track::before {
  position: absolute;
  top: 22px;
  right: 16px;
  left: 16px;
  height: 1px;
  background: linear-gradient(90deg, var(--accent-line), var(--border), var(--accent-line));
  content: "";
}

.stage-item {
  position: relative;
  z-index: 1;
}

.stage-link {
  display: grid;
  gap: 5px;
  height: 100%;
  padding: 14px 15px 15px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: linear-gradient(160deg, color-mix(in srgb, var(--level-accent) 9%, transparent), transparent 50%), var(--panel);
  color: var(--text);
  transition: border-color 0.2s, transform 0.2s var(--ease);
}

.stage-link:hover {
  border-color: color-mix(in srgb, var(--level-accent) 50%, transparent);
  color: var(--text);
  transform: translateY(-2px);
}

.stage-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.stage-level {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: var(--level-accent);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 700;
}

.stage-level::before {
  width: 8px;
  height: 8px;
  border: 2px solid var(--level-accent);
  border-radius: 50%;
  background: var(--bg);
  content: "";
}

.stage-index {
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 10px;
}

.stage-theme {
  color: var(--text-strong);
  font-size: 15px;
  letter-spacing: -0.02em;
}

.stage-count {
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 10px;
}

.stage-first {
  display: -webkit-box;
  overflow: hidden;
  margin: 4px 0 0;
  color: var(--muted-strong);
  font-size: 11px;
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.stage-empty {
  color: var(--muted);
}

.stage-course {
  overflow: hidden;
  color: var(--level-accent);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.map-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px 24px;
  margin-bottom: 16px;
}

.map-head-copy {
  max-width: 700px;
}

.map-tools {
  display: flex;
  align-items: center;
  gap: 10px;
}

.map-search {
  display: block;
  width: min(320px, 100%);
}

.map-count {
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 11px;
  white-space: nowrap;
}

.map-count strong {
  color: var(--accent);
  font-size: 15px;
}

.map-results {
  margin-bottom: 16px;
  padding: 12px 14px;
  border: 1px solid var(--accent-line);
  border-radius: var(--radius-sm);
  background: var(--accent-wash);
}

.map-results-count {
  margin: 0 0 8px;
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 11px;
}

.map-results-list {
  display: grid;
  gap: 4px;
  max-height: 240px;
  margin: 0;
  padding: 0;
  overflow: auto;
  list-style: none;
}

.map-results-list a {
  display: grid;
  grid-template-columns: 36px minmax(0, 1.1fr) minmax(0, 1.4fr) auto;
  align-items: center;
  gap: 10px;
  padding: 7px 9px;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  color: var(--text);
}

.map-results-list a:hover {
  border-color: var(--accent-line);
  background: var(--panel-soft);
  color: var(--text-strong);
}

.result-level {
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 10px;
}

.result-title,
.result-question {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.result-title {
  font-size: 12px;
  font-weight: 700;
}

.result-question {
  color: var(--muted);
  font-size: 11px;
}

.result-arrow {
  color: var(--accent);
  font-size: 12px;
}

.map-results-empty {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}

.compact-levels {
  gap: 16px;
}

.compact-level {
  padding-top: 14px;
}

.compact-level-head {
  margin-bottom: 4px;
}

.compact-level-head h3 {
  font-size: 17px;
}

.level-desc {
  display: -webkit-box;
  max-width: 780px;
  overflow: hidden;
  margin: 0 0 10px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
}

.level-filter-link {
  margin-left: auto;
  color: var(--accent);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.level-filter-link:hover {
  color: var(--accent-soft);
}

.level-grid {
  gap: 12px;
}

.fold-section {
  display: grid;
  gap: 10px;
}

.fold {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--panel);
}

.fold > summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  color: var(--text);
  cursor: pointer;
  list-style: none;
}

.fold > summary::-webkit-details-marker {
  display: none;
}

.fold > summary::after {
  flex: 0 0 auto;
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 11px;
  content: "展开";
}

.fold[open] > summary::after {
  content: "收起";
}

.fold-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 12px;
}

.fold-heading strong {
  color: var(--text-strong);
  font-size: 14px;
}

.fold-heading small {
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 10px;
}

.path-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 0 12px 12px;
}

.path-row {
  padding: 13px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--panel-soft);
}

.path-row-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 10px;
}

.path-row-head h3 {
  margin: 0;
  color: var(--text-strong);
  font-size: 14px;
}

.path-row-meta {
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 10px;
}

.path-row > p {
  margin: 6px 0 8px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
}

.path-links {
  display: grid;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.path-links a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  color: var(--text);
  font-size: 11px;
}

.path-links a:hover {
  color: var(--accent);
}

.path-order {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex: 0 0 18px;
  border: 1px solid var(--border);
  border-radius: 50%;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 9px;
}

.path-course-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.path-course-level {
  color: var(--accent);
  font-family: var(--font-mono);
  font-size: 9px;
}

.fold-topics .topic-grid {
  padding: 0 14px 14px;
}

.end-strip {
  margin-top: 40px;
  border-top: 1px solid var(--border);
  background: var(--bg-deep);
}

.end-strip-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 18px;
  padding-top: 14px;
  padding-bottom: 14px;
}

.end-points {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.end-points li {
  color: var(--muted-strong);
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.03em;
}

.end-points li + li::before {
  margin: 0 8px;
  color: var(--border-strong);
  content: "/";
}

.end-note {
  flex: 1;
  min-width: 240px;
  margin: 0;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.6;
  text-align: right;
}

@media (max-width: 1100px) {
  .home-hero-inner {
    grid-template-columns: minmax(0, 1fr);
  }

  .resume-panel {
    min-height: 0;
    width: min(620px, 100%);
  }
}

@media (max-width: 900px) {
  .stage-track {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 6px;
    scroll-snap-type: x mandatory;
  }

  .stage-track::before {
    display: none;
  }

  .stage-item {
    flex: 0 0 clamp(198px, 58vw, 250px);
    scroll-snap-align: start;
  }

  .path-list {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .hero-shell {
    padding: 26px 0 22px;
  }

  .hero-title {
    font-size: 30px;
  }

  .hero-actions .btn {
    flex: 1 1 100%;
    justify-content: center;
  }

  .resume-panel {
    padding: 20px;
  }

  .resume-meter-row {
    align-items: flex-start;
  }

  .thin-meta {
    font-size: 10px;
  }

  .thin-meta .thin-sep {
    margin: 0 6px;
  }

  .map-head {
    align-items: stretch;
  }

  .map-head-copy {
    max-width: none;
  }

  .map-tools {
    width: 100%;
  }

  .map-search {
    flex: 1;
    width: auto;
  }

  .map-results-list a {
    grid-template-columns: 32px minmax(0, 1fr) auto;
  }

  .result-question {
    display: none;
  }

  .compact-level-head {
    align-items: center;
  }

  .level-desc {
    display: none;
  }

  .end-strip-inner {
    align-items: flex-start;
  }

  .end-note {
    text-align: left;
  }
}
</style>