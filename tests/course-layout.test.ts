import { describe, expect, it } from 'vitest'
import { buildCompactCourseLayout } from '@/domain/courseLayout'
import type { TopologyNode } from '@/domain/types'

function buildNodes(count: number): TopologyNode[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `node-${index + 1}`,
    iconId: index % 2 === 0 ? 'device.router' : 'device.switch.l2',
    label: `节点 ${index + 1}`,
    role: index % 2 === 0 ? '转发设备' : '接入设备',
    position: { x: 1000 + index, y: 2000 + index },
    ...(index % 3 === 0 ? { ip: `192.0.2.${index + 1}` } : {}),
    ...(index % 2 === 0 ? { note: `备注 ${index + 1}` } : {}),
    ports: [`GE0/0/${index}`, `GE0/0/${index + 1}`],
  }))
}

describe('buildCompactCourseLayout 默认 3 列布局', () => {
  it('按 nodes 数组顺序生成 3 列网格坐标', () => {
    const nodes = buildNodes(9)
    const layout = buildCompactCourseLayout(nodes)

    expect(layout.map((node) => node.id)).toEqual(nodes.map((node) => node.id))
    expect(layout[0].position).toEqual({ x: 80, y: 80 })
    expect(layout[1].position).toEqual({ x: 300, y: 80 })
    expect(layout[2].position).toEqual({ x: 520, y: 80 })
    expect(layout[3].position).toEqual({ x: 80, y: 270 })
    expect(layout[4].position).toEqual({ x: 300, y: 270 })
    expect(layout[5].position).toEqual({ x: 520, y: 270 })
    expect(layout[6].position).toEqual({ x: 80, y: 460 })
    expect(layout[7].position).toEqual({ x: 300, y: 460 })
    expect(layout[8].position).toEqual({ x: 520, y: 460 })
    expect(new Set(layout.map((node) => node.position.y)).size).toBe(3)
  })

  it('深拷贝并保留 id/icon/label/role/ip/note/ports，不修改输入', () => {
    const nodes = buildNodes(4)
    const snapshot = JSON.parse(JSON.stringify(nodes))
    const layout = buildCompactCourseLayout(nodes)

    expect(nodes).toEqual(snapshot)
    expect(layout).not.toBe(nodes)
    expect(layout[0]).not.toBe(nodes[0])
    expect(layout[0].position).not.toBe(nodes[0].position)
    expect(layout[0].ports).not.toBe(nodes[0].ports)
    expect(layout[0].ports).toEqual(nodes[0].ports)
    expect(layout[1].ports).toEqual(nodes[1].ports)

    expect(layout.map((node) => ({
      id: node.id,
      iconId: node.iconId,
      label: node.label,
      role: node.role,
      ip: node.ip,
      note: node.note,
      ports: node.ports,
    }))).toEqual(nodes.map((node) => ({
      id: node.id,
      iconId: node.iconId,
      label: node.label,
      role: node.role,
      ip: node.ip,
      note: node.note,
      ports: node.ports,
    })))

    layout[0].position.x = 9999
    layout[0].note = '被修改'
    layout[0].ports?.push('GE9/9/9')

    expect(nodes[0].position).toEqual({ x: 1000, y: 2000 })
    expect(nodes[0].note).toBe('备注 1')
    expect(nodes[0].ports).toEqual(['GE0/0/0', 'GE0/0/1'])
  })

  it('9 个节点固定为 3 行，行间距 190，列间距 220', () => {
    const layout = buildCompactCourseLayout(buildNodes(9))
    const rows = new Map<number, string[]>()

    layout.forEach((node) => {
      const rowNodes = rows.get(node.position.y) ?? []
      rowNodes.push(node.id)
      rows.set(node.position.y, rowNodes)
    })

    expect(rows.size).toBe(3)
    const rowOffsets = [...rows.keys()].sort((left, right) => left - right)
    expect(rowOffsets).toEqual([80, 270, 460])
    expect(rowOffsets[1] - rowOffsets[0]).toBe(190)
    expect(rowOffsets[2] - rowOffsets[1]).toBe(190)
    expect((rows.get(80) ?? []).length).toBe(3)
    expect(layout[1].position.x - layout[0].position.x).toBe(220)
    expect(layout[2].position.x - layout[1].position.x).toBe(220)
  })

  it('支持自定义列数、原点和间距', () => {
    const layout = buildCompactCourseLayout(buildNodes(5), {
      columns: 2,
      originX: 0,
      originY: 0,
      gapX: 150,
      gapY: 90,
    })

    expect(layout[0].position).toEqual({ x: 0, y: 0 })
    expect(layout[1].position).toEqual({ x: 150, y: 0 })
    expect(layout[2].position).toEqual({ x: 0, y: 90 })
    expect(layout[3].position).toEqual({ x: 150, y: 90 })
    expect(layout[4].position).toEqual({ x: 0, y: 180 })
  })

  it('空数组返回空数组，非法列数回落为有限网格', () => {
    expect(buildCompactCourseLayout([])).toEqual([])
    const layout = buildCompactCourseLayout(buildNodes(2), { columns: Number.NaN })
    expect(layout[0].position).toEqual({ x: 80, y: 80 })
    expect(layout[1].position).toEqual({ x: 300, y: 80 })
    expect(layout.every((node) => Number.isFinite(node.position.x) && Number.isFinite(node.position.y))).toBe(true)
  })
})