import type { TopologyNode } from './types'

export interface CompactCourseLayoutOptions {
  columns?: number
  originX?: number
  originY?: number
  gapX?: number
  gapY?: number
}

const DEFAULT_COLUMNS = 3
const DEFAULT_ORIGIN_X = 80
const DEFAULT_ORIGIN_Y = 80
const DEFAULT_GAP_X = 220
const DEFAULT_GAP_Y = 190

function finiteOr(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function resolveColumns(value: number | undefined): number {
  const columns = Math.floor(finiteOr(value, DEFAULT_COLUMNS))
  return Math.max(1, columns)
}

function copyNode(node: TopologyNode): TopologyNode {
  return {
    id: node.id,
    iconId: node.iconId,
    label: node.label,
    role: node.role,
    position: { x: node.position.x, y: node.position.y },
    ...(node.ip === undefined ? {} : { ip: node.ip }),
    ...(node.note === undefined ? {} : { note: node.note }),
    ...(node.ports === undefined ? {} : { ports: [...node.ports] }),
  }
}

export function buildCompactCourseLayout(
  nodes: TopologyNode[],
  options: CompactCourseLayoutOptions = {},
): TopologyNode[] {
  const columns = resolveColumns(options.columns)
  const originX = finiteOr(options.originX, DEFAULT_ORIGIN_X)
  const originY = finiteOr(options.originY, DEFAULT_ORIGIN_Y)
  const gapX = finiteOr(options.gapX, DEFAULT_GAP_X)
  const gapY = finiteOr(options.gapY, DEFAULT_GAP_Y)

  return nodes.map((node, index) => {
    const copy = copyNode(node)
    const column = index % columns
    const row = Math.floor(index / columns)
    copy.position = {
      x: originX + column * gapX,
      y: originY + row * gapY,
    }
    return copy
  })
}