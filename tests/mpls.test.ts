import { describe, expect, it } from 'vitest'
import { courseById, topologyById } from '@/content'
import type { Course, Topology } from '@/domain/types'

function getCourse(): Course {
  const course = courseById.get('l4-mpls-vpn')
  expect(course, '缺少 MPLS 课程').toBeDefined()
  return course as Course
}

function getTopology(): Topology {
  const topology = topologyById.get('topo-l4-mpls')
  expect(topology, '缺少 MPLS 拓扑').toBeDefined()
  return topology as Topology
}

function labText(course: Course): string {
  return [
    ...course.lab.addressing,
    ...course.lab.commands.map((command) => command.code),
    ...course.lab.tasks.flatMap((task) => [task.title, ...task.steps, task.observe]),
    ...course.lab.verification,
    ...course.lab.expected,
    ...course.lab.faults,
    ...course.lab.recovery,
  ].join('\n')
}

describe('MPLS L3VPN P1 审查回归', () => {
  it('保持 6 步、2 挑战、reviewStepIds 1-2 与 guide-only', () => {
    const course = getCourse()
    expect(course.steps).toHaveLength(6)
    expect(course.challenges).toHaveLength(2)
    expect(course.lab.status).toBe('guide-only')
    expect(course.lab.statusNote).toContain('2026-11-29')
    expect(course.lab.statusNote).toContain('尚未')
    course.challenges.forEach((challenge) => {
      const reviewStepIds = challenge.reviewStepIds ?? []
      expect(reviewStepIds.length).toBeGreaterThanOrEqual(1)
      expect(reviewStepIds.length).toBeLessThanOrEqual(2)
    })
  })

  it('正例与反例都使用明确源地址，反例使用不重叠的 .200 前缀', () => {
    const text = labText(getCourse())
    expect(text).toContain('ping -a 192.0.2.10 198.51.100.10')
    expect(text).toContain('ping -a 192.0.2.10 198.51.100.200')
    expect(text).toContain('198.51.100.0/25')
    expect(text).toContain('198.51.100.200/32')
    expect(text).not.toContain('CE-A ping CE-C 的 192.0.2.20')
    expect(text).not.toContain('192.0.2.20 不通')
  })

  it('同前缀隔离证据来自 PE-2 两个 VRF 表与 VPNv4 RD/RT/下一跳', () => {
    const course = getCourse()
    const text = labText(course)
    expect(text).toContain('PE-2 · 隔离证据')
    expect(text).toContain('VPN-A 的 192.0.2.0/24 来自 PE-1')
    expect(text).toContain('VPN-B 的 192.0.2.0/24 来自 CE-C')
    expect(text).toContain('下一跳 203.0.113.1')
    expect(text).toContain('203.0.113.33')
    expect(text).toContain('RD 65000:1 / RT 65000:1')
    expect(text).toContain('RD 65000:2 / RT 65000:2')

    const step2 = course.steps.find((step) => step.id === 'mpls-step-vrf')
    const step3 = course.steps.find((step) => step.id === 'mpls-step-rd-rt')
    const step6 = course.steps.find((step) => step.id === 'mpls-step-troubleshoot')
    expect(step2?.plainText).toContain('CE-A 的 192.0.2.0/24 是直连')
    expect(step2?.plainText).toContain('ping 192.0.2.20')
    expect(step2?.plainText).toContain('不能证明 VRF 隔离')
    expect(step3?.plainText).toContain('PE-1 没有 VPN-B VRF')
    expect(step3?.plainText).toContain('import RT 65000:2')
    expect(step6?.plainText).toContain('不要用 CE-A ping 192.0.2.20 作隔离证据')
  })

  it('RT 缺失与误导入区分导入资格和最终 RIB 安装', () => {
    const text = labText(getCourse())
    expect(text).toContain('移除 import RT 65000:1')
    expect(text).toContain('65000:99')
    expect(text).toContain('BGP VPNv4 表仍可能保留 198.51.100.0/25')
    expect(text).toContain('VPN-A RIB 不再出现')
    expect(text).toContain('import RT 65000:2')
    expect(text).toContain('198.51.100.200/32 进入 PE-1 VPN-A RIB')
    expect(text).toContain('不需要本地 VPN-B VRF')
    expect(text).toContain('最终安装')
    expect(text).not.toContain('不能导入 RT 65000:2')

    const challenge = getCourse().challenges[1]
    expect(challenge.kind).toBe('open')
    expect(challenge.options === undefined || challenge.options.length === 0).toBe(true)
    expect(challenge.prompt).toContain('198.51.100.200/32')
    expect(challenge.prompt).toContain('import RT 65000:2')
    expect(challenge.explanation).toContain('198.51.100.200/32')
    expect(challenge.explanation).toContain('不需要本地 VPN-B VRF')
    expect(challenge.explanation).toContain('移除 RT 65000:2')
    expect(challenge.explanation).toContain('不要承诺端到端 ping')
    expect(challenge.explanation).not.toContain('不会进入')
  })

  it('LDP 故障只断 PE-1 G0/0/1 并给出恢复与等待条件', () => {
    const course = getCourse()
    const text = labText(course)
    expect(text).toContain('PE-1 G0/0/1')
    expect(text).toContain('undo mpls ldp')
    expect(text).toContain('不碰 G0/0/0')
    expect(text).toContain('PE-2 LoopBack0')
    expect(text).toContain('等待会话 Operational')
    const ldpCommand = course.lab.commands.find((command) => command.title.includes('LDP 故障'))
    expect(ldpCommand?.code).toContain('interface GigabitEthernet0/0/1')
    expect(ldpCommand?.code).not.toContain('interface GigabitEthernet0/0/0')
  })

  it('挑战 1 正确选项覆盖 PE 两个 VRF 与 VPNv4 属性', () => {
    const challenge = getCourse().challenges[0]
    const correct = challenge.options?.find((option) => option.correct)
    expect(correct?.label).toContain('PE-2 两个 VRF')
    expect(correct?.label).toContain('VPN-A')
    expect(correct?.label).toContain('VPN-B')
    expect(correct?.label).toContain('RD/RT/下一跳')
    expect(challenge.reviewStepIds).toHaveLength(2)
  })

  it('实验前置条件要求独立终端/交换机与物理/协议 Up', () => {
    const requirements = getCourse().lab.requirements.join('\n')
    expect(requirements).toContain('独立终端或交换机')
    expect(requirements).toContain('物理/协议 Up')
  })

  it('拓扑同步 CE-B /25、CE-C .200/32 与 P-1 接 PE-1 G0/0/1', () => {
    const topology = getTopology()
    const byId = new Map(topology.nodes.map((node) => [node.id, node]))
    expect(byId.get('ce-b')?.ip).toBe('198.51.100.10/25')
    expect(byId.get('ce-b')?.note).toContain('198.51.100.0/25')
    expect(byId.get('ce-c')?.note).toContain('Loopback0 198.51.100.200/32')
    expect(byId.get('p-1')?.note).toContain('接 PE-1 G0/0/1')
    expect(byId.get('pe-2')?.note).toContain('两 VRF 各有一条 192.0.2.0/24')
    expect(topology.assumptions.join('\n')).toContain('不能以 ping 192.0.2.20 证明隔离')
  })
})