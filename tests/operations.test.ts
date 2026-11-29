import { describe, expect, it } from 'vitest'
import { courseById, topologyById } from '@/content'
import type { Course } from '@/domain/types'

function getCourse(courseId: string): Course {
  const course = courseById.get(courseId)
  expect(course, `缺少课程 ${courseId}`).toBeDefined()
  return course as Course
}

function labText(course: Course): string {
  return [
    ...course.lab.requirements,
    ...course.lab.addressing,
    ...course.lab.commands.map((command) => command.code),
    ...course.lab.tasks.flatMap((task) => [task.title, ...task.steps, task.observe]),
    ...course.lab.verification,
    ...course.lab.expected,
    ...course.lab.faults,
    ...course.lab.recovery,
  ].join('\n')
}

function courseText(course: Course): string {
  return JSON.stringify(course)
}

describe('V0.5 运维观测课程回归', () => {
  it('IPv6 与管理课程保留 6 步、2 挑战、reviewStepIds 与 guide-only', () => {
    const cases: Array<{ id: string; stepIds: string[]; challengeIds: string[] }> = [
      {
        id: 'l3-ipv6-dual-stack',
        stepIds: [
          'ipv6-step-dual-stack',
          'ipv6-step-address-types',
          'ipv6-step-ra-slaac',
          'ipv6-step-static-return',
          'ipv6-step-fault',
          'ipv6-step-evidence',
        ],
        challengeIds: ['ipv6-choice-family', 'ipv6-open-evidence'],
      },
      {
        id: 'l4-network-management',
        stepIds: [
          'mgmt-step-planes',
          'mgmt-step-snmp-model',
          'mgmt-step-poll-trap',
          'mgmt-step-counters',
          'mgmt-step-paths',
          'mgmt-step-syslog',
        ],
        challengeIds: ['mgmt-choice-planes', 'mgmt-open-evidence-chain'],
      },
    ]
    cases.forEach(({ id, stepIds, challengeIds }) => {
      const course = getCourse(id)
      expect(course.steps.map((step) => step.id)).toEqual(stepIds)
      expect(course.challenges.map((challenge) => challenge.id)).toEqual(challengeIds)
      expect(course.challenges.map((challenge) => challenge.kind)).toEqual(['choice', 'open'])
      expect(course.lab.status).toBe('guide-only')
      course.challenges.forEach((challenge) => {
        const reviewStepIds = challenge.reviewStepIds ?? []
        expect(reviewStepIds.length).toBeGreaterThanOrEqual(1)
        expect(reviewStepIds.length).toBeLessThanOrEqual(2)
        reviewStepIds.forEach((stepId) => {
          expect(stepIds).toContain(stepId)
        })
      })
    })
  })

  it('IPv6 实验包含双栈、/64、NDP 与独立回程证据', () => {
    const course = getCourse('l3-ipv6-dual-stack')
    const requirements = course.lab.requirements.join('\n')
    expect(requirements).toContain('IPv4 与 IPv6 网关分别配置')
    const text = labText(course)
    expect(text).toContain('2001:db8:10::10/64')
    expect(text).toContain('2001:db8:20::10/64')
    expect(text).toContain('2001:db8:12::1')
    expect(courseText(course)).toContain('2001:db8:10::/64')
    expect(courseText(course)).toContain('2001:db8:20::/64')
    expect(courseText(course)).toContain('2001:db8:12::2')
    expect(text).toContain('display ipv6 neighbors')
    expect(text).toContain('display ipv6 routing-table')
    expect(text).toContain('ping ipv6')
    expect(courseText(course)).toContain('IPv4 与 IPv6 的转发相互独立')
  })

  it('管理实验包含 SNMP/OID、161/162 与失联不等于业务中断', () => {
    const course = getCourse('l4-network-management')
    const text = labText(course)
    expect(text).toContain('1.3.6.1.2.1.1.3.0')
    expect(text).toContain('1.3.6.1.2.1.2.2.1.8')
    expect(text).toContain('UDP 161')
    expect(text).toContain('UDP 162')
    expect(text).toContain('sysUpTime')
    expect(text).toContain('ifOperStatus')
    expect(courseText(course)).toContain('管理面失联只说明监控通道或 agent 不可达')
  })

  it('STP 课程保留 6 步、2 挑战、RSTP 根桥 4096 且命令不关闭 STP', () => {
    const course = getCourse('l2-loop-stp')
    expect(course.steps.map((step) => step.id)).toEqual([
      'l2-loop-stp-s1',
      'l2-loop-stp-s2',
      'l2-loop-stp-s3',
      'l2-loop-stp-s4',
      'l2-loop-stp-s5',
      'l2-loop-stp-s6',
    ])
    expect(course.challenges.map((challenge) => challenge.id)).toEqual([
      'l2-loop-stp-c1',
      'l2-loop-stp-c2',
    ])
    expect(course.lab.status).toBe('guide-only')
    const text = labText(course)
    expect(text).toContain('stp priority 4096')
    expect(text).toContain('display stp brief')
    expect(text).toContain('stp mode rstp')
    expect(text).toContain('不执行 stp disable')
    const commandText = course.lab.commands.map((command) => command.code).join('\n')
    expect(commandText).not.toContain('stp disable')
    expect(commandText).not.toContain('undo stp enable')
    expect(courseText(course)).toContain('MSTP')
  })

  it('旁路观测课程保留 6 步、2 挑战、镜像源与 TLS 不解密边界', () => {
    const course = getCourse('l5-observability')
    expect(course.steps.map((step) => step.id)).toEqual([
      'obs-step-path',
      'obs-step-mirror',
      'obs-step-collector',
      'obs-step-direction',
      'obs-step-loss',
      'obs-step-boundary',
    ])
    expect(course.challenges.map((challenge) => challenge.id)).toEqual([
      'obs-choice-down',
      'obs-open-three-breaks',
    ])
    expect(course.lab.status).toBe('guide-only')
    const text = labText(course)
    expect(text).toContain('observe-port 1 interface GigabitEthernet0/0/23')
    expect(text).toContain('port-mirroring to observe-port 1 both')
    expect(text).toContain('G0/0/1')
    expect(text).toContain('G0/0/23')
    expect(text).toContain('不声称镜像能解密 TLS')
    expect(courseText(course)).toContain('镜像不是解密')
    expect(course.lab.statusNote).toContain('不声称全量捕获或解密 TLS')
  })

  it('P2 HA、WAN 故障与防火墙测试服务边界同步', () => {
    const ha = getCourse('l4-ha-security')
    const haText = courseText(ha)
    expect(haText).toContain('同网段对照')
    expect(haText).toContain('回程可以直接二层送达 .3')
    expect(haText).toContain('upstream .6 不必然出现在回程路径')
    expect(haText).toContain('core-sw 不必然')
    const haTopology = topologyById.get('topo-l4-ha')
    expect(haTopology?.nodes.find((node) => node.id === 'ext-pc')?.note).toContain(
      '回程可直接到 ext-pc .3',
    )

    const wan = getCourse('l4-wan-dual-uplink')
    const failureStep = wan.steps.find((step) => step.id === 'wan-step-failure')
    expect(failureStep?.focusNodeIds).toEqual(['branch-r', 'isp-b', 'hq-r', 'app-srv'])
    expect(failureStep?.focusNodeIds).not.toContain('isp-a')

    const firewall = getCourse('l4-firewall-acl')
    const requirements = firewall.lab.requirements.join('\n')
    expect(requirements).toContain('测试服务准备')
    expect(requirements).toContain('策略变更后的验证必须新建连接')
    expect(firewall.lab.verification.join('\n')).toContain('新连接判据')
  })
})