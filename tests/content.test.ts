import { describe, expect, it } from 'vitest'
import {
  assertContentValid,
  ContentValidationError,
  validateContent,
} from '@/domain/contentValidation'
import {
  contentStats,
  courseById,
  courses,
  learningPaths,
  levelMeta,
  publicTopicCoverage,
  topologies,
  topologyById,
} from '@/content'

function cloneContent() {
  return structuredClone({ topologies, courses, learningPaths })
}

describe('内容聚合与校验', () => {
  it('实际内容通过校验', () => {
    const issues = validateContent(topologies, courses, learningPaths)
    expect(issues).toEqual([])
  })

  it('课程、拓扑与实验数量满足交付要求', () => {
    const published = courses.filter((course) => course.publicationStatus === 'published')
    expect(courses.length).toBe(18)
    expect(published.length).toBe(18)
    expect(topologies.length).toBe(18)
    published.forEach((course) => {
      expect(course.steps.length).toBeGreaterThanOrEqual(6)
    })
    expect(contentStats.guideOnlyLabCount).toBe(17)
    expect(contentStats.verifiedLabCount).toBe(1)
    expect(contentStats.analyzedSourceCount).toBe(27)
    expect(contentStats.courseCount).toBe(courses.length)
    expect(contentStats.labCount).toBe(courses.length)
    expect(contentStats.topologyCount).toBe(topologies.length)
    expect(contentStats.topicCount).toBeGreaterThan(0)
    const stepTotal = courses.reduce((total, course) => total + course.steps.length, 0)
    expect(contentStats.stepCount).toBe(stepTotal)
    const levelTotal = Object.values(contentStats.levelCounts).reduce((total, count) => total + count, 0)
    expect(levelTotal).toBe(courses.length)
  })

  it('已验证实验必须有 checkedAt 且签名课程状态已更新', () => {
    const verified = courses.filter((course) => course.lab.status === 'verified')
    expect(verified.length).toBeGreaterThanOrEqual(1)
    verified.forEach((course) => {
      expect(course.lab.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
    const signature = courseById.get('l5-signature')
    expect(signature).toBeDefined()
    expect(signature?.lab.status).toBe('verified')
    expect(signature?.lab.checkedAt).toBe('2026-11-28')
    expect(signature?.lab.statusNote).toContain('未在 eNSP/EVE-NG 执行')
  })

  it('课程按 L1 到 L5 排序且索引一致', () => {
    const order = ['L1', 'L2', 'L3', 'L4', 'L5']
    const levels = courses.map((course) => course.level)
    const sorted = [...levels].sort((left, right) => order.indexOf(left) - order.indexOf(right))
    expect(levels).toEqual(sorted)
    courses.forEach((course) => {
      expect(courseById.get(course.id)).toBe(course)
    })
    topologies.forEach((topology) => {
      expect(topologyById.get(topology.id)).toBe(topology)
    })
    expect(Object.keys(levelMeta)).toEqual(order)
  })

  it('学习路径引用存在且覆盖全部已发布课程', () => {
    const covered = new Set<string>()
    learningPaths.forEach((path) => {
      path.courseIds.forEach((courseId) => {
        expect(courseById.has(courseId)).toBe(true)
        covered.add(courseId)
      })
    })
    courses
      .filter((course) => course.publicationStatus === 'published')
      .forEach((course) => {
        expect(covered.has(course.id)).toBe(true)
      })
  })

  it('公开主题只引用存在的课程', () => {
    expect(publicTopicCoverage.length).toBeGreaterThanOrEqual(12)
    publicTopicCoverage.forEach((topic) => {
      topic.courseIds.forEach((courseId) => {
        expect(courseById.has(courseId)).toBe(true)
      })
    })
  })

  it('重复 ID 被校验拦截', () => {
    const data = cloneContent()
    data.topologies.push(structuredClone(data.topologies[0]))
    const issues = validateContent(data.topologies, data.courses, data.learningPaths)
    expect(issues.some((issue) => issue.includes('ID 重复'))).toBe(true)
  })

  it('悬空焦点节点被校验拦截', () => {
    const data = cloneContent()
    data.courses[0].steps[0].focusNodeIds = ['missing-node']
    const issues = validateContent(data.topologies, data.courses, data.learningPaths)
    expect(issues.some((issue) => issue.includes('missing-node'))).toBe(true)
  })

  it('私有 IPv4 地址被校验拦截', () => {
    const data = cloneContent()
    data.topologies[0].nodes[0].ip = '10.0.0.1'
    const issues = validateContent(data.topologies, data.courses, data.learningPaths)
    expect(issues.some((issue) => issue.includes('10.0.0.1'))).toBe(true)
  })

  it('敏感词被校验拦截', () => {
    const data = cloneContent()
    data.courses[0].question = `${data.courses[0].question} 贵州`
    const issues = validateContent(data.topologies, data.courses, data.learningPaths)
    expect(issues.some((issue) => issue.includes('贵州'))).toBe(true)
  })

  it('来源主机不在白名单被校验拦截', () => {
    const data = cloneContent()
    data.courses[0].sources = [{ title: '外部来源', url: 'https://example.com/content' }]
    const issues = validateContent(data.topologies, data.courses, data.learningPaths)
    expect(issues.some((issue) => issue.includes('example.com'))).toBe(true)
  })

  it('先修关系成环被校验拦截', () => {
    const data = cloneContent()
    const ping = data.courses.find((course) => course.id === 'l1-ping-path')
    expect(ping).toBeDefined()
    if (ping) {
      ping.prerequisites = ['l3-ospf-convergence']
    }
    const issues = validateContent(data.topologies, data.courses, data.learningPaths)
    expect(issues.some((issue) => issue.includes('环'))).toBe(true)
  })

  it('18 门课程 36 个挑战的 reviewStepIds 完整且引用本课程步骤', () => {
    expect(courses.length).toBe(18)
    let challengeCount = 0
    courses.forEach((course) => {
      const stepIds = new Set(course.steps.map((step) => step.id))
      course.challenges.forEach((challenge) => {
        challengeCount += 1
        const reviewStepIds = challenge.reviewStepIds
        expect(reviewStepIds, `${course.id}/${challenge.id} 缺少 reviewStepIds`).toBeDefined()
        expect(
          reviewStepIds?.length ?? 0,
          `${course.id}/${challenge.id} reviewStepIds 长度应为 1-2`,
        ).toBeGreaterThanOrEqual(1)
        expect(
          reviewStepIds?.length ?? 0,
          `${course.id}/${challenge.id} reviewStepIds 长度应为 1-2`,
        ).toBeLessThanOrEqual(2)
        ;(reviewStepIds ?? []).forEach((stepId) => {
          expect(stepIds.has(stepId), `${course.id}/${challenge.id} 引用了非本课程步骤 ${stepId}`).toBe(true)
        })
      })
    })
    expect(challengeCount).toBe(36)
  })

  it('V0.4 三门企业课程发布、六步、双挑战与 guide-only', () => {
    const newCourseIds = ['l3-bgp-basics', 'l4-wan-dual-uplink', 'l4-firewall-acl']
    newCourseIds.forEach((courseId) => {
      const course = courseById.get(courseId)
      expect(course, `缺少 V0.4 课程 ${courseId}`).toBeDefined()
      expect(course?.publicationStatus).toBe('published')
      expect(course?.steps).toHaveLength(6)
      expect(course?.challenges).toHaveLength(2)
      expect(course?.lab.status).toBe('guide-only')
      course?.challenges.forEach((challenge) => {
        const reviewStepIds = challenge.reviewStepIds ?? []
        expect(reviewStepIds.length).toBeGreaterThanOrEqual(1)
        expect(reviewStepIds.length).toBeLessThanOrEqual(2)
      })
    })
    const enterprisePath = learningPaths.find((path) => path.id === 'path-enterprise')
    expect(enterprisePath?.courseIds).toEqual([
      'l3-static-return',
      'l3-ospf-convergence',
      'l3-bgp-basics',
      'l4-wan-dual-uplink',
      'l4-ha-security',
      'l4-firewall-acl',
    ])
    const bgp = publicTopicCoverage.find((topic) => topic.id === 'bgp')
    expect(bgp?.label).toBe('BGP / 路由策略')
    expect(bgp?.courseIds).toEqual(['l3-bgp-basics', 'l4-wan-dual-uplink'])
    const wan = publicTopicCoverage.find((topic) => topic.id === 'wan-dual-uplink')
    expect(wan?.label).toBe('广域 / 双出口')
    expect(wan?.courseIds).toEqual(['l4-wan-dual-uplink'])
    expect(publicTopicCoverage.length).toBe(20)
  })

  it('V0.5 IPv6 与管理课程发布、六步、双挑战与 guide-only', () => {
    const newCourseIds = ['l3-ipv6-dual-stack', 'l4-network-management']
    newCourseIds.forEach((courseId) => {
      const course = courseById.get(courseId)
      expect(course, `缺少 V0.5 课程 ${courseId}`).toBeDefined()
      expect(course?.publicationStatus).toBe('published')
      expect(course?.steps).toHaveLength(6)
      expect(course?.challenges).toHaveLength(2)
      expect(course?.lab.status).toBe('guide-only')
      course?.challenges.forEach((challenge) => {
        const reviewStepIds = challenge.reviewStepIds ?? []
        expect(reviewStepIds.length).toBeGreaterThanOrEqual(1)
        expect(reviewStepIds.length).toBeLessThanOrEqual(2)
      })
    })
    const ipv6 = courseById.get('l3-ipv6-dual-stack')
    expect(ipv6?.level).toBe('L3')
    expect(ipv6?.topologyId).toBe('topo-l3-ipv6')
    const management = courseById.get('l4-network-management')
    expect(management?.level).toBe('L4')
    expect(management?.topologyId).toBe('topo-l4-management')
  })

  it('V0.5 学习路径覆盖 18 门课程且 IPv6 进入 path-routing', () => {
    expect(learningPaths).toHaveLength(7)
    const routingPath = learningPaths.find((path) => path.id === 'path-routing')
    expect(routingPath?.courseIds).toEqual([
      'l3-static-return',
      'l3-ospf-convergence',
      'l3-ipv6-dual-stack',
    ])
    const operationsPath = learningPaths.find((path) => path.id === 'path-operations')
    expect(operationsPath?.title).toBe('运维观测：可靠二层、管理面与旁路证据')
    expect(operationsPath?.courseIds).toEqual([
      'l2-loop-stp',
      'l4-network-management',
      'l5-observability',
    ])
    const covered = new Set<string>()
    learningPaths.forEach((path) => {
      path.courseIds.forEach((courseId) => {
        covered.add(courseId)
      })
    })
    expect(covered.size).toBe(18)
    courses.forEach((course) => {
      expect(covered.has(course.id), `${course.id} 未被任何学习路径覆盖`).toBe(true)
    })
    expect(
      learningPaths.filter((path) => ['path-foundation', 'path-routing', 'path-transport', 'path-security', 'path-continuity', 'path-enterprise'].includes(path.id)),
    ).toHaveLength(6)
    expect(contentStats.stepCount).toBe(108)
  })

  it('V0.5 公开主题 20 个，新主题引用存在的课程', () => {
    expect(publicTopicCoverage).toHaveLength(20)
    const topicIds = new Set(publicTopicCoverage.map((topic) => topic.id))
    expect(topicIds.size).toBe(publicTopicCoverage.length)
    const stp = publicTopicCoverage.find((topic) => topic.id === 'stp-rstp-mstp')
    expect(stp?.label).toBe('STP / RSTP / MSTP')
    expect(stp?.courseIds).toEqual(['l2-loop-stp'])
    const management = publicTopicCoverage.find((topic) => topic.id === 'network-management')
    expect(management?.label).toBe('SNMP / 管理面 / 告警')
    expect(management?.courseIds).toEqual(['l4-network-management'])
    const ipv6 = publicTopicCoverage.find((topic) => topic.id === 'ipv6-dual-stack')
    expect(ipv6?.courseIds).toEqual(['l3-ipv6-dual-stack'])
    const bypass = publicTopicCoverage.find((topic) => topic.id === 'bypass-observability')
    expect(bypass?.courseIds).toEqual(['l5-observability'])
    const coveredTopics = publicTopicCoverage.filter((topic) => topic.courseIds.length > 0)
    expect(coveredTopics).toHaveLength(19)
    publicTopicCoverage.forEach((topic) => {
      topic.courseIds.forEach((courseId) => {
        expect(courseById.has(courseId), `${topic.id} 引用了不存在的课程 ${courseId}`).toBe(true)
      })
    })
  })

  it('assertContentValid 抛出带 issues 的错误', () => {
    const data = cloneContent()
    data.topologies[0].nodes[0].ip = '192.168.1.1'
    let caught: unknown
    try {
      assertContentValid(data.topologies, data.courses, data.learningPaths)
    } catch (error) {
      caught = error
    }
    expect(caught).toBeInstanceOf(ContentValidationError)
    const validationError = caught as ContentValidationError
    expect(validationError.issues.length).toBeGreaterThan(0)
    expect(validationError.issues.some((issue) => issue.includes('192.168.1.1'))).toBe(true)
  })
})