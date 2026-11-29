import { describe, expect, it } from 'vitest'
import { courseById, topologyById } from '@/content'
import type { Course } from '@/domain/types'

function getHaCourse(): Course {
  const course = courseById.get('l4-ha-security')
  expect(course, '缺少 l4-ha-security').toBeDefined()
  return course as Course
}

function labText(course: Course): string {
  return JSON.stringify(course.lab)
}

describe('HA 双机热备 P1 定向修正', () => {
  it('保留课程 ID、6 个 stepId、双挑战与 L4/guide-only', () => {
    const course = getHaCourse()
    expect(course.level).toBe('L4')
    expect(course.steps.map((step) => step.id)).toEqual([
      'ha-step-vrrp',
      'ha-step-preempt',
      'ha-step-session',
      'ha-step-zone',
      'ha-step-neighbor',
      'ha-step-boundary',
    ])
    expect(course.challenges.map((challenge) => challenge.id)).toEqual([
      'ha-choice-tcp',
      'ha-open-single-point',
    ])
    expect(course.lab.status).toBe('guide-only')
    expect(course.topologyId).toBe('topo-l4-ha')
  })

  it('lab 覆盖 ext-pc 跨网段、app .20、同网段对照与 A/B 分离', () => {
    const course = getHaCourse()
    const text = labText(course)
    expect(text).toContain('203.0.113.3/29')
    expect(text).toContain('192.0.2.20/24')
    expect(text).toContain('同网段对照')
    expect(text).toContain('故障 A')
    expect(text).toContain('故障 B')
    expect(text).toContain('G0/0/0')
    expect(text).toContain('G0/0/1')
    expect(text).toContain('shutdown')
    expect(text).toContain('undo shutdown')
    expect(text).toContain('track')
    expect(text).toContain('preempt delay 30')
  })

  it('lab 明确上游 .1/.2 手工回程与共享 L2、upstream .6', () => {
    const course = getHaCourse()
    const text = labText(course)
    expect(text).toContain('203.0.113.6/29')
    expect(text).toContain('203.0.113.1')
    expect(text).toContain('203.0.113.2')
    expect(text).toContain('preference 70')
    expect(text).toContain('undo ip route-static')
    expect(text).toContain('共享 L2')
    expect(text).toContain('不是 fw-a 与 fw-b 之间的直连')
    expect(text).toContain('VIP 不是物理设备')
    expect(text).toContain('非对称')
  })

  it('不保留旧“同网段经 VIP”错误结论，也不宣称 AR 同步 TCP', () => {
    const course = getHaCourse()
    const courseText = JSON.stringify(course)
    expect(courseText).not.toContain('同网段经 .254')
    expect(courseText).not.toContain('通过 192.0.2.254 访问内网')
    expect(courseText).not.toContain('同网段经 192.0.2.254 访问')
    expect(courseText).not.toContain('AR 同步 TCP')
    expect(courseText).toContain('AR 路由器不提供 HRP 或状态化会话同步')
    expect(courseText).toContain('纯 AR 不能证明会话同步')
  })

  it('挑战正确答案强调旧连接路径、新连接与会话，第二题为开放题', () => {
    const course = getHaCourse()
    const choice = course.challenges.find((challenge) => challenge.id === 'ha-choice-tcp')
    expect(choice?.kind).toBe('choice')
    const correct = choice?.options?.filter((option) => option.correct) ?? []
    expect(correct).toHaveLength(1)
    expect(correct[0].label).toContain('路径')
    expect(correct[0].label).toContain('新连接')
    expect(correct[0].label).toContain('会话')
    expect(choice?.explanation).toContain('纯 AR')

    const open = course.challenges.find((challenge) => challenge.id === 'ha-open-single-point')
    expect(open?.kind).toBe('open')
    expect(open?.prompt).toContain('同网段对照')
    expect(open?.prompt).toContain('跨网段')
    expect(open?.prompt).toContain('状态化')
  })

  it('拓扑包含 9 节点与 ha-inet-ext，VIP 相关边为逻辑关联', () => {
    const topology = topologyById.get('topo-l4-ha')
    expect(topology).toBeDefined()
    expect(topology?.nodes).toHaveLength(9)
    expect(topology?.nodes.some((node) => node.id === 'ext-pc' && node.ip === '203.0.113.3/29')).toBe(true)
    expect(topology?.edges.some((edge) => edge.id === 'ha-inet-ext')).toBe(true)
    ;['ha-fwa-vrrp', 'ha-fwb-vrrp', 'ha-vrrp-core'].forEach((edgeId) => {
      expect(topology?.edges.find((edge) => edge.id === edgeId)?.kind).toBe('logical')
    })
  })

  it('statusNote 记录 2026-11-29 P1 修正且仍 guide-only', () => {
    const course = getHaCourse()
    expect(course.lab.statusNote).toContain('2026-11-29')
    expect(course.lab.statusNote).toContain('P1')
    expect(course.lab.statusNote).toContain('guide-only')
    expect(course.lab.statusNote).toContain('尚未')
  })
})