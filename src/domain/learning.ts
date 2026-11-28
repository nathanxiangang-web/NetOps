import type { Challenge, LocalProgress, Step } from './types'

export type CourseProgressState = 'completed' | 'reached-end' | 'reading' | 'attempted' | 'new'

export interface ReviewStepRef {
  id: string
  title: string
  number: number
}

const CJK_PAIR_SIZE = 2
const MIN_LATIN_TOKEN_LENGTH = 2
const DEFAULT_REVIEW_LIMIT = 3
const MIN_REVIEW_LIMIT = 2

function tokenize(text: string): Set<string> {
  const tokens = new Set<string>()
  const normalized = text.toLowerCase()
  const latin = normalized.match(/[a-z0-9][a-z0-9./-]*/g) ?? []
  for (const token of latin) {
    if (token.length >= MIN_LATIN_TOKEN_LENGTH) tokens.add(token)
  }
  const cjk = normalized.match(/[\u4e00-\u9fff]/g) ?? []
  for (let index = 0; index + CJK_PAIR_SIZE <= cjk.length; index += 1) {
    tokens.add(cjk.slice(index, index + CJK_PAIR_SIZE).join(''))
  }
  return tokens
}

function overlapScore(challengeTokens: Set<string>, text: string): number {
  let score = 0
  for (const token of tokenize(text)) {
    if (challengeTokens.has(token)) score += 1
  }
  return score
}

export function resolveVisitedStepIds(
  entry: LocalProgress | null | undefined,
  steps: Step[],
): string[] {
  if (!entry) return []
  const known = new Set(steps.map((step) => step.id))
  const visited: string[] = []
  for (const id of entry.visitedStepIds ?? []) {
    if (typeof id === 'string' && known.has(id) && !visited.includes(id)) visited.push(id)
  }
  if (entry.lastStepId && known.has(entry.lastStepId) && !visited.includes(entry.lastStepId)) {
    visited.push(entry.lastStepId)
  }
  return visited
}

export function resolveCourseProgressState(
  entry: LocalProgress | null | undefined,
  steps: Step[],
): CourseProgressState {
  if (!entry) return 'new'
  const visited = resolveVisitedStepIds(entry, steps)
  const visitedAll = steps.length > 0 && visited.length >= steps.length
  if (entry.read) return visitedAll ? 'completed' : 'reached-end'
  if (visited.length > 0) return 'reading'
  if (entry.challengeAttempted) return 'attempted'
  return 'new'
}

export function selectChallengeReviewSteps(
  challenge: Challenge,
  steps: Step[],
  limit = DEFAULT_REVIEW_LIMIT,
): ReviewStepRef[] {
  if (steps.length === 0) return []
  const known = new Map(
    steps.map((step, index) => [step.id, { id: step.id, title: step.title, number: index + 1 }]),
  )

  if (challenge.reviewStepIds && challenge.reviewStepIds.length > 0) {
    const explicit: ReviewStepRef[] = []
    for (const id of challenge.reviewStepIds) {
      const ref = known.get(id)
      if (ref && !explicit.some((item) => item.id === ref.id)) explicit.push(ref)
    }
    if (explicit.length > 0) return explicit
  }

  const challengeText = [
    challenge.prompt,
    challenge.hint ?? '',
    challenge.explanation,
    ...(challenge.options ?? []).map((option) => `${option.label} ${option.explanation}`),
  ].join(' ')
  const challengeTokens = tokenize(challengeText)
  const matched = steps
    .map((step, index) => ({
      ref: { id: step.id, title: step.title, number: index + 1 } satisfies ReviewStepRef,
      score: overlapScore(challengeTokens, `${step.title} ${step.plainText} ${step.professionalText}`),
    }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, Math.max(MIN_REVIEW_LIMIT, limit))
    .map((item) => item.ref)

  if (matched.length > 0) return matched
  return [known.get(steps[0].id)!]
}