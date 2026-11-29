<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { notify } from '@/app/toast'
import type { Challenge } from '@/domain/types'
import { getProgress, markCourseChallenge } from '@/storage/localStore'

interface ReviewStep {
  id: string
  title: string
  number?: number
}

const props = withDefaults(
  defineProps<{ challenge: Challenge; courseId: string; steps?: ReviewStep[] }>(),
  {
    steps: () => [],
  },
)
const emit = defineEmits<{ attempted: []; 'review-step': [id: string] }>()

const selectedOptionId = ref('')
const submitted = ref(false)
const attempted = ref(false)
const openText = ref('')
const showExplanation = ref(false)
const storageIssue = ref('')

const selectedOption = computed(() =>
  props.challenge.options?.find((option) => option.id === selectedOptionId.value),
)
const isCorrect = computed(() => selectedOption.value?.correct === true)
const wrongOption = computed(() => (submitted.value && !isCorrect.value ? selectedOption.value : undefined))
const showReview = computed(
  () => props.steps.length > 0 && (submitted.value || showExplanation.value || attempted.value),
)

onMounted(() => {
  try {
    const entry = getProgress().find((item) => item.courseId === props.courseId)
    if (entry?.challengeAttempted) attempted.value = true
  } catch {
    storageIssue.value = '本地存储不可用'
  }
})

function markAttempt() {
  attempted.value = true
  try {
    markCourseChallenge(props.courseId)
    emit('attempted')
  } catch {
    storageIssue.value = '本机记录未保存'
  }
}

function submitChoice() {
  if (!selectedOptionId.value) return
  submitted.value = true
  markAttempt()
}

function retryChoice() {
  selectedOptionId.value = ''
  submitted.value = false
}

function showOpenOutline() {
  showExplanation.value = true
  markAttempt()
}

function saveOpenAttempt() {
  markAttempt()
  notify('已把挑战尝试记录到本机（只记录尝试标记，不保存文本内容）。')
}

function optionClass(optionId: string, correct: boolean | undefined) {
  return {
    selected: !submitted.value && selectedOptionId.value === optionId,
    correct: submitted.value && correct === true,
    wrong: submitted.value && selectedOptionId.value === optionId && correct !== true,
  }
}

function reviewStep(stepId: string) {
  emit('review-step', stepId)
}

function stepLabel(index: number, step: ReviewStep): string {
  return String(step.number ?? index + 1).padStart(2, '0')
}
</script>

<template>
  <article class="challenge-card">
    <div class="challenge-head">
      <span class="challenge-kind">
        {{ challenge.kind === 'choice' ? '选择题' : '开放题' }}
      </span>
      <span v-if="attempted" class="challenge-attempted">已尝试 · 本机记录</span>
    </div>

    <p class="challenge-prompt">{{ challenge.prompt }}</p>
    <p v-if="challenge.hint" class="challenge-hint">提示：{{ challenge.hint }}</p>

    <template v-if="challenge.kind === 'choice'">
      <div class="challenge-options" role="group" aria-label="挑战选项">
        <button
          v-for="(option, index) in challenge.options"
          :key="option.id"
          type="button"
          class="challenge-option"
          :class="optionClass(option.id, option.correct)"
          :disabled="submitted"
          :aria-pressed="selectedOptionId === option.id"
          @click="selectedOptionId = option.id"
        >
          <span class="challenge-option-marker">{{ String.fromCharCode(65 + index) }}</span>
          <span>{{ option.label }}</span>
        </button>
      </div>

      <div v-if="submitted" class="challenge-result" :class="isCorrect ? 'ok' : 'bad'">
        {{ isCorrect ? '回答正确。可以重试，但本机会保留“已尝试”标记。' : '回答不正确。先看所选选项的原因，再回看相关步骤。' }}
      </div>

      <div class="challenge-actions">
        <button
          v-if="!submitted"
          type="button"
          class="btn small"
          :disabled="!selectedOptionId"
          @click="submitChoice"
        >
          提交答案
        </button>
        <button v-else type="button" class="btn secondary small" @click="retryChoice">
          重试
        </button>
      </div>

      <template v-if="submitted">
        <p v-if="wrongOption" class="challenge-wrong-reason">
          <b>为什么这个选项不对</b>
          {{ wrongOption.label }}：{{ wrongOption.explanation }}
        </p>
        <p class="challenge-explanation">{{ challenge.explanation }}</p>
        <ul class="challenge-explanations">
          <li v-for="option in challenge.options" :key="option.id">
            <b>{{ option.label }}</b>：{{ option.explanation }}
          </li>
        </ul>
      </template>
    </template>

    <template v-else>
      <label class="challenge-open field">
        <span>本地临时输入（不会自动上传）</span>
        <textarea
          v-model="openText"
          class="textarea"
          placeholder="先写下你的判断依据，再查看思路"
        ></textarea>
      </label>

      <div class="challenge-actions">
        <button type="button" class="btn secondary small" @click="showOpenOutline">
          查看思路
        </button>
        <button type="button" class="btn ghost small" @click="saveOpenAttempt">
          保存到本机
        </button>
      </div>

      <div v-if="showExplanation" class="challenge-outline">
        <p class="challenge-explanation">{{ challenge.explanation }}</p>
        <p class="challenge-hint">
          “保存到本机”只写入该课程的挑战尝试标记，不保存上面输入的文本。
        </p>
      </div>
    </template>

    <div v-if="showReview" class="challenge-review">
      <p class="challenge-review-title">回看步骤</p>
      <div class="challenge-review-list">
        <button
          v-for="(step, index) in steps"
          :key="step.id"
          type="button"
          class="challenge-review-step"
          :aria-label="`回看第 ${stepLabel(index, step)} 步：${step.title}`"
          @click="reviewStep(step.id)"
        >
          <span class="challenge-review-index">{{ stepLabel(index, step) }}</span>
          <span class="challenge-review-text">{{ step.title }}</span>
        </button>
      </div>
    </div>

    <p v-if="storageIssue" class="challenge-hint">{{ storageIssue }}：本机记录可能不会保留。</p>
  </article>
</template>

<style scoped>
.challenge-wrong-reason {
  margin: 0;
  padding: 9px 11px;
  border-left: 2px solid var(--danger);
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
  background: var(--danger-wash);
  color: var(--muted-strong);
  font-size: 11px;
  line-height: 1.75;
}

.challenge-wrong-reason b {
  display: block;
  margin-bottom: 2px;
  color: var(--danger);
  font-size: 10px;
  letter-spacing: 0.04em;
}

.challenge-review {
  display: grid;
  gap: 6px;
  padding-top: 8px;
  border-top: 1px dashed var(--border);
}

.challenge-review-title {
  margin: 0;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.08em;
}

.challenge-review-list {
  display: grid;
  gap: 4px;
}

.challenge-review-step {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 5px 7px;
  border: 1px solid transparent;
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--muted-strong);
  font-size: 11px;
  text-align: left;
  cursor: pointer;
}

.challenge-review-step:hover,
.challenge-review-step:focus-visible {
  border-color: var(--accent-line);
  background: var(--accent-wash);
  color: var(--accent);
}

.challenge-review-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex: 0 0 20px;
  border: 1px solid var(--border);
  border-radius: 50%;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 9px;
}

.challenge-review-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>