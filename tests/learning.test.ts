import { describe, expect, it } from 'vitest'
import {
  resolveCourseProgressState,
  resolveVisitedStepIds,
  selectChallengeReviewSteps,
} from '@/domain/learning'
import type { Challenge, LocalProgress, Step } from '@/domain/types'

function makeSteps(): Step[] {
  return [
    {
      id: 's1',
      title: '先判断同网段还是跨网段',
      plainText: '源终端先用自己的掩码算出目标属于哪个网段，再和本机网段比较。',
      professionalText: '主机比较目的网络前缀与本地网络地址。',
      focusNodeIds: ['pc-a'],
      focusEdgeIds: ['edge-pc-sw'],
    },
    {
      id: 's2',
      title: 'ARP 找的是网关，不是远端主机',
      plainText: '跨网段时源端需要知道网关的 MAC，才能在本地链路把帧交给网关。',
      professionalText: 'ARP 请求广播，网关单播应答，源端写入 ARP 缓存。',
      focusNodeIds: ['pc-a', 'r-edge'],
      focusEdgeIds: ['edge-pc-sw'],
    },
    {
      id: 's3',
      title: '交换机只按 MAC 学习和转发',
      plainText: '接入交换机记录源 MAC 和进入端口，再按目的 MAC 查表转发。',
      professionalText: '未知单播和广播在同一 VLAN 内泛洪。',
      focusNodeIds: ['sw-access'],
      focusEdgeIds: ['edge-sw-router'],
    },
    {
      id: 's4',
      title: 'FIB 按最长前缀选择出口并递减 TTL',
      plainText: '路由器把目的 IP 放进 FIB 查找，选前缀最长的表项转发。',
      professionalText: '转发平面按最长前缀匹配选择出接口与下一跳。',
      focusNodeIds: ['r-edge'],
      focusEdgeIds: ['edge-router-core'],
    },
    {
      id: 's5',
      title: '回程是另一段独立的路',
      plainText: '请求到达目标只能证明去程通了，回包要按目标侧路由表走另一条路。',
      professionalText: '去程与回程分别由两端路由表决定。',
      focusNodeIds: ['srv-b'],
      focusEdgeIds: ['edge-core-server'],
    },
    {
      id: 's6',
      title: '按层取证，而不是靠猜',
      plainText: '先看接口状态，再看 MAC 与 ARP，再看路由与回程。',
      professionalText: '自下而上排查物理、二层、三层、策略与主机过滤。',
      focusNodeIds: ['pc-a'],
      focusEdgeIds: ['edge-router-wan'],
    },
  ]
}

function makeEntry(overrides: Partial<LocalProgress>): LocalProgress {
  return {
    courseId: 'course-a',
    read: false,
    challengeAttempted: false,
    updatedAt: new Date().toISOString(),
    ...overrides,
  }
}

describe('resolveVisitedStepIds', () => {
  it('缺失 visitedStepIds 的旧记录只把 lastStepId 视为已浏览', () => {
    const steps = makeSteps()
    expect(resolveVisitedStepIds(makeEntry({ lastStepId: 's2' }), steps)).toEqual(['s2'])
    expect(resolveVisitedStepIds(null, steps)).toEqual([])
  })

  it('过滤未知步骤、去重并补上 lastStepId', () => {
    const steps = makeSteps()
    const entry = makeEntry({
      visitedStepIds: ['s2', 's2', 'missing-step', 's1'],
      lastStepId: 's3',
    })
    expect(resolveVisitedStepIds(entry, steps)).toEqual(['s2', 's1', 's3'])
  })
})

describe('resolveCourseProgressState', () => {
  const steps = makeSteps()

  it('无进度为 new，仅有挑战为 attempted', () => {
    expect(resolveCourseProgressState(undefined, steps)).toBe('new')
    expect(resolveCourseProgressState(makeEntry({ challengeAttempted: true }), steps)).toBe('attempted')
  })

  it('浏览部分步骤为 reading', () => {
    expect(resolveCourseProgressState(makeEntry({ lastStepId: 's1' }), steps)).toBe('reading')
  })

  it('read 且浏览全部步骤才为 completed', () => {
    const visitedStepIds = steps.map((step) => step.id)
    expect(resolveCourseProgressState(makeEntry({ read: true, visitedStepIds }), steps)).toBe('completed')
  })

  it('read 但未浏览全部步骤为 reached-end', () => {
    const entry = makeEntry({ read: true, lastStepId: 's6', visitedStepIds: ['s1', 's6'] })
    expect(resolveCourseProgressState(entry, steps)).toBe('reached-end')
  })

  it('旧记录 read 且只记末步为 reached-end', () => {
    expect(resolveCourseProgressState(makeEntry({ read: true, lastStepId: 's6' }), steps)).toBe('reached-end')
  })
})

describe('selectChallengeReviewSteps', () => {
  const steps = makeSteps()

  function makeChallenge(overrides: Partial<Challenge>): Challenge {
    return {
      id: 'challenge-a',
      kind: 'choice',
      prompt: 'ARP 请求询问的是谁的 MAC？',
      hint: '先判断两者是否在同一网段。',
      options: [
        { id: 'a', label: '默认网关', correct: true, explanation: '跨网段时源端解析的是网关 MAC。' },
      ],
      explanation: '跨网段时源端解析网关 MAC，目标 MAC 由最后一跳解析。',
      ...overrides,
    }
  }

  it('显式 reviewStepIds 时只返回对应步骤子集', () => {
    const selected = selectChallengeReviewSteps(
      makeChallenge({ reviewStepIds: ['s2', 's3'] }),
      steps,
    )
    expect(selected.map((step) => step.id)).toEqual(['s2', 's3'])
    expect(selected.map((step) => step.number)).toEqual([2, 3])
  })

  it('只给一个 reviewStepIds 时只显示一个按钮', () => {
    const selected = selectChallengeReviewSteps(makeChallenge({ reviewStepIds: ['s5'] }), steps)
    expect(selected).toHaveLength(1)
    expect(selected[0].id).toBe('s5')
    expect(selected[0].number).toBe(5)
  })

  it('缺失 reviewStepIds 时按关键词回退到 2-3 步而不是全部', () => {
    const selected = selectChallengeReviewSteps(makeChallenge({}), steps)
    expect(selected.length).toBeGreaterThanOrEqual(2)
    expect(selected.length).toBeLessThanOrEqual(3)
    expect(selected.length).toBeLessThan(steps.length)
    expect(selected.some((step) => step.id === 's2')).toBe(true)
  })

  it('没有关键词匹配时回退第一步', () => {
    const selected = selectChallengeReviewSteps(
      makeChallenge({ prompt: 'zzzz qqqq', hint: '', options: [], explanation: '' }),
      steps,
    )
    expect(selected).toHaveLength(1)
    expect(selected[0].id).toBe('s1')
  })

  it('显式 ID 全部无效时回退到关键词或第一步', () => {
    const selected = selectChallengeReviewSteps(makeChallenge({ reviewStepIds: ['missing'] }), steps)
    expect(selected.length).toBeGreaterThanOrEqual(1)
    expect(selected.length).toBeLessThanOrEqual(3)
  })
})