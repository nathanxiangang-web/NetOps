import { describe, expect, it } from 'vitest'
import { courseById, topologies, topologyById } from '@/content'
import type { Topology, TopologyEdge, TopologyNode } from '@/domain/types'

const NODE_WIDTH = 144
const NODE_HEIGHT = 150
const GAP = 8
const MAX_BOX_WIDTH = 720
const MAX_BOX_HEIGHT = 580

const EXPECTED_TOPOLOGY_IDS = [
  'topo-l1-ping',
  'topo-l1-layers',
  'topo-l2-vlan',
  'topo-l2-loop',
  'topo-l3-static',
  'topo-l3-ipv6',
  'topo-l3-ospf',
  'topo-l4-mpls',
  'topo-l3-bgp',
  'topo-l4-wan',
  'topo-l4-firewall',
  'topo-l4-management',
  'topo-l4-ha',
  'topo-l5-trust',
  'topo-l5-vdi',
  'topo-l5-observability',
  'topo-l5-data',
  'topo-l5-signature',
] as const

const KEY_TOPOLOGY_NODE_COUNTS: Record<string, number> = {
  'topo-l1-ping': 6,
  'topo-l2-vlan': 7,
  'topo-l2-loop': 6,
  'topo-l3-static': 4,
  'topo-l3-ipv6': 4,
  'topo-l3-ospf': 5,
  'topo-l4-mpls': 7,
  'topo-l3-bgp': 4,
  'topo-l4-wan': 6,
  'topo-l4-firewall': 6,
  'topo-l4-management': 6,
  'topo-l5-observability': 7,
}

const PREMIUM_TOPOLOGY_IDS = [
  'topo-l1-ping',
  'topo-l2-vlan',
  'topo-l2-loop',
  'topo-l3-static',
  'topo-l3-ipv6',
  'topo-l3-ospf',
  'topo-l4-mpls',
  'topo-l3-bgp',
  'topo-l4-wan',
  'topo-l4-firewall',
  'topo-l4-management',
  'topo-l4-ha',
  'topo-l5-observability',
]

function getTopology(id: string): Topology {
  const topology = topologyById.get(id)
  expect(topology, `缺少拓扑 ${id}`).toBeDefined()
  return topology as Topology
}

function getNode(topology: Topology, nodeId: string): TopologyNode {
  const node = topology.nodes.find((item) => item.id === nodeId)
  expect(node, `${topology.id} 缺少节点 ${nodeId}`).toBeDefined()
  return node as TopologyNode
}

function getEdge(topology: Topology, edgeId: string): TopologyEdge {
  const edge = topology.edges.find((item) => item.id === edgeId)
  expect(edge, `${topology.id} 缺少连线 ${edgeId}`).toBeDefined()
  return edge as TopologyEdge
}

function nodeCenter(node: TopologyNode): { x: number; y: number } {
  return { x: node.position.x + NODE_WIDTH / 2, y: node.position.y + NODE_HEIGHT / 2 }
}

function topologyBounds(topology: Topology): { width: number; height: number } {
  const xs: number[] = []
  const ys: number[] = []
  topology.nodes.forEach((node) => {
    xs.push(node.position.x, node.position.x + NODE_WIDTH)
    ys.push(node.position.y, node.position.y + NODE_HEIGHT)
  })
  ;(topology.zones ?? []).forEach((zone) => {
    xs.push(zone.x, zone.x + zone.width)
    ys.push(zone.y, zone.y + zone.height)
  })
  return {
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  }
}

describe('拓扑布局', () => {
  it('保留 18 套 topologyId 且索引一致', () => {
    expect(topologies.map((topology) => topology.id)).toEqual([...EXPECTED_TOPOLOGY_IDS])
    topologies.forEach((topology) => {
      expect(topologyById.get(topology.id)).toBe(topology)
    })
  })

  it('节点 ID 唯一、连线引用存在、十三门重点节点数量符合预期', () => {
    topologies.forEach((topology) => {
      const nodeIds = topology.nodes.map((node) => node.id)
      expect(new Set(nodeIds).size, `${topology.id} 节点 ID 重复`).toBe(nodeIds.length)
      const nodeIdSet = new Set(nodeIds)
      topology.edges.forEach((edge) => {
        expect(nodeIdSet.has(edge.source), `${topology.id}/${edge.id} 起点不存在`).toBe(true)
        expect(nodeIdSet.has(edge.target), `${topology.id}/${edge.id} 终点不存在`).toBe(true)
      })
    })
    Object.entries(KEY_TOPOLOGY_NODE_COUNTS).forEach(([topologyId, expected]) => {
      expect(getTopology(topologyId).nodes.length, `${topologyId} 节点数量`).toBe(expected)
    })
  })

  it('按 144×150 节点卡片校验任意两节点不重叠且间隔至少 8px', () => {
    topologies.forEach((topology) => {
      const nodes = topology.nodes
      for (let left = 0; left < nodes.length; left += 1) {
        for (let right = left + 1; right < nodes.length; right += 1) {
          const a = nodeCenter(nodes[left])
          const b = nodeCenter(nodes[right])
          const dx = Math.abs(a.x - b.x)
          const dy = Math.abs(a.y - b.y)
          const overlaps = dx < NODE_WIDTH + GAP && dy < NODE_HEIGHT + GAP
          expect(
            overlaps,
            `${topology.id} 节点 ${nodes[left].id} 与 ${nodes[right].id} 重叠或间隔不足 8px（dx=${dx}, dy=${dy}）`,
          ).toBe(false)
        }
      }
    })
  })

  it('所有节点坐标位于 0..850 × 0..650，且每套拓扑至少有一个区域', () => {
    topologies.forEach((topology) => {
      topology.nodes.forEach((node) => {
        expect(node.position.x, `${topology.id}/${node.id} x 越界`).toBeGreaterThanOrEqual(0)
        expect(node.position.x, `${topology.id}/${node.id} x 越界`).toBeLessThanOrEqual(850)
        expect(node.position.y, `${topology.id}/${node.id} y 越界`).toBeGreaterThanOrEqual(0)
        expect(node.position.y, `${topology.id}/${node.id} y 越界`).toBeLessThanOrEqual(650)
      })
      expect(topology.zones?.length ?? 0, `${topology.id} 缺少区域`).toBeGreaterThanOrEqual(1)
    })
    Object.keys(KEY_TOPOLOGY_NODE_COUNTS).forEach((topologyId) => {
      const minZones = topologyId === 'topo-l2-loop' ? 1 : 2
      expect(getTopology(topologyId).zones?.length ?? 0, `${topologyId} 重点区域数量`).toBeGreaterThanOrEqual(minZones)
    })
  })

  it('Ping 拓扑关键设备、地址、接口与边标签同步', () => {
    const topology = getTopology('topo-l1-ping')
    const pcA = getNode(topology, 'pc-a')
    expect(pcA.label).toBe('星港-PC-A')
    expect(pcA.role).toBe('办公终端')
    expect(pcA.ip).toBe('192.0.2.10/24')
    expect(pcA.note).toContain('GE/网卡 192.0.2.10/24，默认网关 192.0.2.1；eNSP PC')

    const pcB = getNode(topology, 'srv-b')
    expect(pcB.iconId).toBe('endpoint.pc')
    expect(pcB.label).toBe('星港-PC-B')
    expect(pcB.role).toBe('业务终端')
    expect(pcB.ip).toBe('198.51.100.20/24')
    expect(pcB.note).toContain('默认网关 198.51.100.1；可用 eNSP PC 或 Server 等效')

    const swAccess = getNode(topology, 'sw-access')
    expect(swAccess.note).toContain('S5700')
    expect(swAccess.note).toContain('GE0/0/1 接 PC-A')
    expect(swAccess.note).toContain('GE0/0/24 接 R-EDGE')
    expect(swAccess.note).toContain('默认 VLAN 1')

    const rEdge = getNode(topology, 'r-edge')
    expect(rEdge.ip).toBe('192.0.2.1/24')
    expect(rEdge.note).toContain('G0/0/0 192.0.2.1/24')
    expect(rEdge.note).toContain('G0/0/1 198.51.100.1/24')
    expect(rEdge.note).toContain('G0/0/2 203.0.113.1/30')

    const swCore = getNode(topology, 'sw-core')
    expect(swCore.ip).toBe('198.51.100.2/24')
    expect(swCore.note).toContain('管理地址，不作为服务区网关')
    expect(swCore.note).toContain('G0/0/1 接 R-EDGE')
    expect(swCore.note).toContain('G0/0/2 接 PC-B')
    expect(swCore.note).toContain('VLAN1')

    const wan = getNode(topology, 'wan')
    expect(wan.ip).toBeUndefined()
    expect(wan.note).toContain('示意图')
    expect(wan.note).toContain('Ping 实验不依赖真实互联网')
    expect(wan.note).toContain('默认出口角色')

    expect(getEdge(topology, 'edge-pc-sw').label).toBe('接入')
    expect(getEdge(topology, 'edge-pc-sw').note).toContain('GE0/0/1')
    expect(getEdge(topology, 'edge-sw-router').label).toBe('上联')
    expect(getEdge(topology, 'edge-sw-router').note).toContain('GE0/0/24')
    expect(getEdge(topology, 'edge-sw-router').note).toContain('G0/0/0')
    expect(getEdge(topology, 'edge-router-core').label).toBe('内联')
    expect(getEdge(topology, 'edge-router-core').note).toContain('G0/0/1')
    expect(getEdge(topology, 'edge-core-server').label).toBe('接服务器')
    expect(getEdge(topology, 'edge-core-server').note).toContain('G0/0/2')
    expect(getEdge(topology, 'edge-router-wan').label).toBe('默认出口')
    expect(getEdge(topology, 'edge-router-wan').note).toContain('203.0.113.1/30')
  })

  it('VLAN 拓扑地址、VLAN 归属、接口与 Trunk 标签同步', () => {
    const topology = getTopology('topo-l2-vlan')
    expect(getNode(topology, 'office-a1').ip).toBe('192.0.2.10/24')
    expect(getNode(topology, 'office-b1').ip).toBe('192.0.2.20/24')
    expect(getNode(topology, 'voice-a1').ip).toBe('198.51.100.10/24')
    expect(getNode(topology, 'voice-b1').ip).toBe('198.51.100.20/24')
    expect(getNode(topology, 'print-srv').ip).toBe('203.0.113.50/24')

    expect(getNode(topology, 'office-a1').note).toContain('VLAN110')
    expect(getNode(topology, 'office-a1').note).toContain('G0/0/1')
    expect(getNode(topology, 'voice-a1').note).toContain('VLAN120')
    expect(getNode(topology, 'voice-a1').note).toContain('G0/0/2')
    expect(getNode(topology, 'office-b1').note).toContain('VLAN110')
    expect(getNode(topology, 'voice-b1').note).toContain('VLAN120')
    expect(getNode(topology, 'print-srv').note).toContain('VLAN130')
    expect(getNode(topology, 'print-srv').note).toContain('G0/0/3')

    const swA = getNode(topology, 'sw-a')
    expect(swA.note).toContain('S5700')
    expect(swA.note).toContain('G0/0/1 access VLAN110')
    expect(swA.note).toContain('G0/0/2 access VLAN120')
    expect(swA.note).toContain('G0/0/24 trunk')
    expect(swA.note).toContain('110/120/130')
    expect(swA.note).toContain('PVID 1')

    const swB = getNode(topology, 'sw-b')
    expect(swB.note).toContain('G0/0/1 access VLAN110')
    expect(swB.note).toContain('G0/0/2 access VLAN120')
    expect(swB.note).toContain('G0/0/3 access VLAN130')
    expect(swB.note).toContain('G0/0/24 trunk')
    expect(swB.note).toContain('PVID 1')

    expect(getEdge(topology, 'vlan-trunk').label).toBe('Trunk 110/120/130')
    expect(getEdge(topology, 'vlan-trunk').note).toContain('allow 110,120,130')
    expect(getEdge(topology, 'vlan-trunk').note).toContain('PVID 1')
    expect(getEdge(topology, 'vlan-a-office').label).toContain('VLAN110')
    expect(getEdge(topology, 'vlan-a-office').note).toContain('G0/0/1')
    expect(getEdge(topology, 'vlan-a-voice').label).toContain('VLAN120')
    expect(getEdge(topology, 'vlan-print').label).toContain('VLAN130')
    expect(getEdge(topology, 'vlan-print').note).toContain('G0/0/3')
  })

  it('静态路由拓扑地址、接口与回程标签同步', () => {
    const topology = getTopology('topo-l3-static')
    expect(getNode(topology, 'pc-a').ip).toBe('192.0.2.10/24')
    expect(getNode(topology, 'pc-a').note).toContain('192.0.2.1')
    expect(getNode(topology, 'pc-b').ip).toBe('198.51.100.20/24')
    expect(getNode(topology, 'pc-b').note).toContain('198.51.100.1')

    const rA = getNode(topology, 'r-a')
    expect(rA.ip).toBe('192.0.2.1/24')
    expect(rA.note).toContain('G0/0/0 192.0.2.1/24')
    expect(rA.note).toContain('G0/0/1 203.0.113.1/30')

    const rB = getNode(topology, 'r-b')
    expect(rB.ip).toBe('198.51.100.1/24')
    expect(rB.note).toContain('G0/0/1 203.0.113.2/30')
    expect(rB.note).toContain('G0/0/0 198.51.100.1/24')

    expect(getEdge(topology, 'static-ra-rb').label).toBe('互联')
    expect(getEdge(topology, 'static-ra-rb').note).toContain('203.0.113.0/30')
  })

  it('OSPF 拓扑 Router ID、接口、网段与 Area 标签同步', () => {
    const topology = getTopology('topo-l3-ospf')
    expect(getNode(topology, 'pc-a').ip).toBe('192.0.2.10/24')
    expect(getNode(topology, 'srv-b').ip).toBe('198.51.100.10/24')

    const rA = getNode(topology, 'r-a')
    expect(rA.ip).toBe('203.0.113.1/32')
    expect(rA.note).toContain('G0/0/0 192.0.2.1/24')
    expect(rA.note).toContain('G0/0/1 203.0.113.1/30')
    expect(rA.note).toContain('G0/0/2 203.0.113.9/30')
    expect(rA.note).toContain('Router ID 203.0.113.1')

    const rB = getNode(topology, 'r-b')
    expect(rB.ip).toBe('203.0.113.2/32')
    expect(rB.note).toContain('G0/0/0 203.0.113.2/30')
    expect(rB.note).toContain('G0/0/1 203.0.113.5/30')
    expect(rB.note).toContain('Router ID 203.0.113.2')

    const rC = getNode(topology, 'r-c')
    expect(rC.ip).toBe('203.0.113.6/32')
    expect(rC.note).toContain('G0/0/1 203.0.113.6/30')
    expect(rC.note).toContain('G0/0/0 203.0.113.10/30')
    expect(rC.note).toContain('G0/0/2 198.51.100.1/24')
    expect(rC.note).toContain('Router ID 203.0.113.6')

    expect(getEdge(topology, 'ospf-a-b').label).toBe('Area 0')
    expect(getEdge(topology, 'ospf-a-b').note).toContain('203.0.113.0/30')
    expect(getEdge(topology, 'ospf-b-c').label).toBe('Area 0')
    expect(getEdge(topology, 'ospf-b-c').note).toContain('203.0.113.4/30')
    expect(getEdge(topology, 'ospf-c-a').label).toBe('')
    expect(getEdge(topology, 'ospf-c-a').note).toContain('Area 0')
    expect(getEdge(topology, 'ospf-c-a').note).toContain('203.0.113.8/30')
  })

  it('MPLS 租户、Loopback、点对点网段、VRF 与 VPN 标签同步', () => {
    const topology = getTopology('topo-l4-mpls')
    const ceA = getNode(topology, 'ce-a')
    expect(ceA.ip).toBe('192.0.2.10/24')
    expect(ceA.note).toContain('203.0.113.25/30')
    expect(ceA.note).toContain('65000:1')
    expect(ceA.note).toContain('PE-1')
    expect(ceA.note).toContain('CE 本身不配置 VRF')
    expect(ceA.note).not.toContain('属 VPN-A，VRF-A')

    const ceB = getNode(topology, 'ce-b')
    expect(ceB.ip).toBe('198.51.100.10/25')
    expect(ceB.note).toContain('203.0.113.29/30')
    expect(ceB.note).toContain('198.51.100.0/25')
    expect(ceB.note).toContain('65000:1')
    expect(ceB.note).toContain('PE-2')
    expect(ceB.note).toContain('CE 本身不配置 VRF')
    expect(ceB.note).not.toContain('属 VPN-A，VRF-A')

    const ceC = getNode(topology, 'ce-c')
    expect(ceC.ip).toBe('192.0.2.20/24')
    expect(ceC.note).toContain('192.0.2.20/24')
    expect(ceC.note).toContain('198.51.100.200/32')
    expect(ceC.note).not.toContain('192.0.2.10')
    expect(ceC.note).toContain('203.0.113.33/30')
    expect(ceC.note).toContain('65000:2')
    expect(ceC.note).toContain('PE-2')
    expect(ceC.note).toContain('CE 本身不配置 VRF')
    expect(ceC.note).not.toContain('属 VPN-B，VRF-B')

    const pe1 = getNode(topology, 'pe-1')
    expect(pe1.ip).toBe('203.0.113.1/32')
    expect(pe1.note).toContain('203.0.113.26/30')
    expect(pe1.note).toContain('203.0.113.9/30')
    expect(pe1.note).toContain('65000:1')
    expect(pe1.note).toContain('198.51.100.0/25')
    expect(pe1.note).toContain('不建 VPN-B')

    const p1 = getNode(topology, 'p-1')
    expect(p1.ip).toBe('203.0.113.3/32')
    expect(p1.note).toContain('203.0.113.10/30')
    expect(p1.note).toContain('接 PE-1 G0/0/1')
    expect(p1.note).toContain('203.0.113.13/30')

    const p2 = getNode(topology, 'p-2')
    expect(p2.ip).toBe('203.0.113.4/32')
    expect(p2.note).toContain('203.0.113.14/30')
    expect(p2.note).toContain('203.0.113.17/30')

    const pe2 = getNode(topology, 'pe-2')
    expect(pe2.ip).toBe('203.0.113.2/32')
    expect(pe2.note).toContain('203.0.113.18/30')
    expect(pe2.note).toContain('203.0.113.30/30')
    expect(pe2.note).toContain('203.0.113.34/30')
    expect(pe2.note).toContain('65000:1')
    expect(pe2.note).toContain('65000:2')
    expect(pe2.note).toContain('198.51.100.0/25')
    expect(pe2.note).toContain('198.51.100.200/32')
    expect(pe2.note).toContain('两 VRF 各有一条 192.0.2.0/24')

    expect(getEdge(topology, 'mpls-cea-pe1').label).toBe('接入')
    expect(getEdge(topology, 'mpls-cea-pe1').note).toContain('203.0.113.24/30')
    expect(getEdge(topology, 'mpls-cea-pe1').note).toContain('VPN-A')
    expect(getEdge(topology, 'mpls-pe1-p1').label).toBe('上联')
    expect(getEdge(topology, 'mpls-pe1-p1').note).toContain('203.0.113.8/30')
    expect(getEdge(topology, 'mpls-p1-p2').label).toBe('LDP')
    expect(getEdge(topology, 'mpls-p1-p2').note).toContain('203.0.113.12/30')
    expect(getEdge(topology, 'mpls-p2-pe2').label).toBe('上联')
    expect(getEdge(topology, 'mpls-p2-pe2').note).toContain('203.0.113.16/30')
    expect(getEdge(topology, 'mpls-pe2-ceb').kind).toBe('logical')
    expect(getEdge(topology, 'mpls-pe2-ceb').label).toBe('VPN-A')
    expect(getEdge(topology, 'mpls-pe2-ceb').note).toContain('203.0.113.28/30')
    expect(getEdge(topology, 'mpls-pe2-ceb').note).toContain('VPN-A')
    expect(getEdge(topology, 'mpls-pe2-cec').kind).toBe('logical')
    expect(getEdge(topology, 'mpls-pe2-cec').label).toBe('VPN-B')
    expect(getEdge(topology, 'mpls-pe2-cec').note).toContain('203.0.113.32/30')
    expect(getEdge(topology, 'mpls-pe2-cec').note).toContain('VPN-B')
  })

  it('MPLS 实验指南同步 /25 站点、.200 探测、P-1 接口与正反例，不保留旧隔离/RT 误教学', () => {
    const course = courseById.get('l4-mpls-vpn')
    expect(course, '缺少 MPLS 课程').toBeDefined()
    const labText = [
      ...(course?.lab.addressing ?? []),
      ...(course?.lab.commands ?? []).map((command) => command.code),
      ...(course?.lab.tasks ?? []).flatMap((task) => [task.title, ...task.steps, task.observe]),
      ...(course?.lab.verification ?? []),
      ...(course?.lab.expected ?? []),
      ...(course?.lab.faults ?? []),
      ...(course?.lab.recovery ?? []),
    ].join('\n')
    expect(labText).toContain('CE-C · G0/0/0 · 192.0.2.20/24')
    expect(labText).toContain('ip address 192.0.2.20 255.255.255.0')
    expect(labText).toContain('CE-C · Loopback0 · 198.51.100.200/32')
    expect(labText).toContain('ip address 198.51.100.200 255.255.255.255')
    expect(labText).toContain('198.51.100.10/25')
    expect(labText).toContain('ip address 198.51.100.10 255.255.255.128')
    expect(labText).toContain('198.51.100.0/25')
    expect(labText).toContain('P-1 · G0/0/0 · 203.0.113.10/30 · 接 PE-1 G0/0/1')
    expect(labText).toContain('PE-1 G0/0/1')
    expect(labText).toContain('ping -a 192.0.2.10 198.51.100.10')
    expect(labText).toContain('ping -a 192.0.2.10 198.51.100.200')
    expect(labText).toContain('RT 65000:2')
    expect(labText).not.toContain('CE-A ping CE-C 的 192.0.2.20')
    expect(labText).not.toContain('不能导入 RT 65000:2')
    expect(labText).not.toContain('192.0.2.10/24（主）')
    expect(labText).not.toContain('192.0.2.20/24（从')
    expect(labText).not.toContain('ip address 192.0.2.10 255.255.255.0 sub')
    expect(labText).not.toContain('ip address 192.0.2.20 255.255.255.0 sub')
  })

  it('区域围绕节点且坐标位于画布范围', () => {
    topologies.forEach((topology) => {
      const zones = topology.zones ?? []
      zones.forEach((zone) => {
        const nodesInside = topology.nodes.filter(
          (node) =>
            node.position.x >= zone.x &&
            node.position.x + NODE_WIDTH <= zone.x + zone.width &&
            node.position.y >= zone.y &&
            node.position.y + NODE_HEIGHT <= zone.y + zone.height,
        )
        expect(
          nodesInside.length,
          `${topology.id}/${zone.id} 未围绕任何节点`,
        ).toBeGreaterThan(0)
        expect(zone.x, `${topology.id}/${zone.id} x 越界`).toBeGreaterThanOrEqual(0)
        expect(zone.y, `${topology.id}/${zone.id} y 越界`).toBeGreaterThanOrEqual(0)
        expect(zone.x + zone.width, `${topology.id}/${zone.id} 右边界越界`).toBeLessThanOrEqual(850)
        expect(zone.y + zone.height, `${topology.id}/${zone.id} 下边界越界`).toBeLessThanOrEqual(650)
      })
    })
  })

  it('每套拓扑的节点与区域合并包围盒不超过 720×580', () => {
    topologies.forEach((topology) => {
      const bounds = topologyBounds(topology)
      expect(bounds.width, `${topology.id} 包围盒宽度 ${bounds.width}`).toBeLessThanOrEqual(MAX_BOX_WIDTH)
      expect(bounds.height, `${topology.id} 包围盒高度 ${bounds.height}`).toBeLessThanOrEqual(MAX_BOX_HEIGHT)
    })
  })

  it('MPLS 租户标签、PE-2 地址与区域语义正确', () => {
    const topology = getTopology('topo-l4-mpls')
    const ceB = getNode(topology, 'ce-b')
    const ceC = getNode(topology, 'ce-c')
    expect(ceB.label).toContain('租户A')
    expect(ceB.role).toContain('VPN-A')
    expect(ceB.note).toContain('203.0.113.29')
    expect(ceC.label).toContain('租户B')
    expect(ceC.note).toContain('203.0.113.33')

    const pe2 = getNode(topology, 'pe-2')
    expect(pe2.note).toContain('203.0.113.30')
    expect(pe2.note).toContain('203.0.113.34')

    const zones = topology.zones ?? []
    const zoneById = new Map(zones.map((zone) => [zone.id, zone]))
    expect(zoneById.get('zone-a')?.label).toContain('租户 A')
    expect(zoneById.get('zone-a2')?.label).toContain('租户 A')
    expect(zoneById.get('zone-b')?.label).toContain('租户 B')
    expect(zoneById.get('zone-core')?.label).toContain('MPLS')
    zones.forEach((zone) => {
      expect(zone.label).not.toContain('租户 B/C')
    })
  })

  it('重点拓扑每条边标签不超过 24 字符且带备注', () => {
    PREMIUM_TOPOLOGY_IDS.forEach((topologyId) => {
      const topology = getTopology(topologyId)
      topology.edges.forEach((edge) => {
        const label = edge.label ?? ''

        expect(label.length, `${topologyId}/${edge.id} 标签过长`).toBeLessThanOrEqual(24)
        expect(edge.note?.trim().length ?? 0, `${topologyId}/${edge.id} 缺少备注`).toBeGreaterThan(0)
      })
    })
  })

  it('重点拓扑每个节点中心都落在至少一个区域', () => {
    PREMIUM_TOPOLOGY_IDS.forEach((topologyId) => {
      const topology = getTopology(topologyId)
      const zones = topology.zones ?? []
      topology.nodes.forEach((node) => {
        const center = { x: node.position.x + 70, y: node.position.y + 75 }
        const covered = zones.some(
          (zone) =>
            center.x >= zone.x &&
            center.x <= zone.x + zone.width &&
            center.y >= zone.y &&
            center.y <= zone.y + zone.height,
        )
        expect(covered, `${topologyId}/${node.id} 中心不在任何区域内`).toBe(true)
      })
    })
  })

  it('所有拓扑区域 ID 唯一且宽高为正', () => {
    topologies.forEach((topology) => {
      const zones = topology.zones ?? []
      const zoneIds = zones.map((zone) => zone.id)
      expect(new Set(zoneIds).size, `${topology.id} 区域 ID 重复`).toBe(zoneIds.length)
      zones.forEach((zone) => {
        expect(zone.width, `${topology.id}/${zone.id} 宽度非正`).toBeGreaterThan(0)
        expect(zone.height, `${topology.id}/${zone.id} 高度非正`).toBeGreaterThan(0)
      })
    })
  })

  it('MPLS 双 VRF 区域覆盖 PE-2 且标签不混用租户', () => {
    const topology = getTopology('topo-l4-mpls')
    const zones = topology.zones ?? []
    const zoneById = new Map(zones.map((zone) => [zone.id, zone]))
    const pe2 = getNode(topology, 'pe-2')
    const zonePe2 = zoneById.get('zone-pe2')
    expect(zonePe2, '缺少 zone-pe2').toBeDefined()
    if (!zonePe2) {
      return
    }
    expect(zonePe2.label).toBe('PE-2 · 双 VRF')
    expect(
      pe2.position.x >= zonePe2.x &&
        pe2.position.x + NODE_WIDTH <= zonePe2.x + zonePe2.width &&
        pe2.position.y >= zonePe2.y &&
        pe2.position.y + NODE_HEIGHT <= zonePe2.y + zonePe2.height,
      'PE-2 未完整落在 zone-pe2 内',
    ).toBe(true)

    const ceBZone = zoneById.get('zone-a2')
    const ceCZone = zoneById.get('zone-b')
    expect(ceBZone, '缺少 zone-a2').toBeDefined()
    expect(ceCZone, '缺少 zone-b').toBeDefined()
    if (ceBZone) {
      expect(
        zonePe2.y >= ceBZone.y + ceBZone.height || zonePe2.y + zonePe2.height <= ceBZone.y,
        'zone-pe2 与 CE-B 区域重叠',
      ).toBe(true)
    }
    if (ceCZone) {
      expect(
        zonePe2.y >= ceCZone.y + ceCZone.height || zonePe2.y + zonePe2.height <= ceCZone.y,
        'zone-pe2 与 CE-C 区域重叠',
      ).toBe(true)
    }

    zones.forEach((zone) => {
      expect(zone.label).not.toContain('租户 B/C')
    })
    expect(zonePe2.label).toContain('PE-2 · 双 VRF')
  })

  it('V0.4 BGP、双出口、防火墙与 HA 拓扑地址和边同步', () => {
    const bgp = getTopology('topo-l3-bgp')
    expect(getNode(bgp, 'pc-a').ip).toBe('192.0.2.10/24')
    expect(getNode(bgp, 'ent-r1').note).toContain('203.0.113.1/30')
    expect(getNode(bgp, 'srv-b').ip).toBe('198.51.100.10/24')
    expect(getEdge(bgp, 'bgp-r1-r2').note).toContain('203.0.113.2')

    const wan = getTopology('topo-l4-wan')
    ;['branch-r', 'isp-a', 'isp-b', 'hq-r'].forEach((nodeId) => {
      expect(getNode(wan, nodeId)).toBeDefined()
    })
    ;['wan-r-ispa', 'wan-r-ispb', 'wan-ispa-hq', 'wan-ispb-hq'].forEach((edgeId) => {
      expect(getEdge(wan, edgeId)).toBeDefined()
    })
    expect(getNode(wan, 'branch-r').note).toContain('203.0.113.1/30')
    expect(getNode(wan, 'hq-r').note).toContain('203.0.113.10/30')
    const wanAddressText = [
      ...wan.nodes.map((node) => node.ip ?? ''),
      ...wan.edges.map((edge) => edge.note ?? ''),
    ].join('\n')
    expect(wanAddressText).not.toMatch(/\b(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\./)

    const firewall = getTopology('topo-l4-firewall')
    const firewallZones = new Set((firewall.zones ?? []).map((zone) => zone.id))
    ;['zone-fw-trust', 'zone-fw-dmz', 'zone-fw-untrust'].forEach((zoneId) => {
      expect(firewallZones.has(zoneId), `缺少区域 ${zoneId}`).toBe(true)
    })
    ;['fw-pc-sw', 'fw-sw-fw', 'fw-fw-web', 'fw-fw-inet'].forEach((edgeId) => {
      expect(getEdge(firewall, edgeId)).toBeDefined()
    })
    const fwEdge = getNode(firewall, 'fw-edge')
    expect(fwEdge.ip).toBe('192.0.2.1/24')
    expect(fwEdge.note).toContain('198.51.100.1')
    expect(fwEdge.note).toContain('203.0.113.1')

    const ha = getTopology('topo-l4-ha')
    expect(ha.nodes).toHaveLength(9)
    const extPc = getNode(ha, 'ext-pc')
    expect(extPc.iconId).toBe('endpoint.pc')
    expect(extPc.label).toBe('星港-外部测试主机')
    expect(extPc.role).toBe('Untrust 外部测试端')
    expect(extPc.ip).toBe('203.0.113.3/29')
    expect(extPc.note).toContain('203.0.113.6')
    expect(extPc.note).toContain('192.0.2.20')
    const vrrpGw = getNode(ha, 'vrrp-gw')
    expect(vrrpGw.ip).toBe('192.0.2.254/24')
    expect(vrrpGw.role).toContain('逻辑')
    expect(vrrpGw.role).toContain('非独立设备')
    expect(vrrpGw.note).toContain('不是可连接')
    expect(getNode(ha, 'fw-a').note).toContain('192.0.2.1/24')
    expect(getNode(ha, 'fw-a').note).toContain('共享')
    expect(getNode(ha, 'fw-b').note).toContain('192.0.2.2/24')
    expect(getNode(ha, 'fw-b').note).toContain('preempt delay 30')
    expect(getNode(ha, 'fw-b').note).toContain('共享')
    ;['ha-fwa-vrrp', 'ha-fwb-vrrp', 'ha-vrrp-core'].forEach((edgeId) => {
      expect(getEdge(ha, edgeId).kind).toBe('logical')
    })
    expect(getEdge(ha, 'ha-inet-ext').source).toBe('ext-pc')
    expect(getEdge(ha, 'ha-inet-ext').target).toBe('internet')
    expect(getEdge(ha, 'ha-inet-ext').kind).toBe('physical')
    expect(getEdge(ha, 'ha-inet-ext').note).toContain('203.0.113.3')
    expect(getEdge(ha, 'ha-inet-ext').note).toContain('203.0.113.6')
    ;['ha-inet-fwa', 'ha-inet-fwb'].forEach((edgeId) => {
      const edge = getEdge(ha, edgeId)
      expect(edge.note).toContain('共享外网 S5700')
      expect(edge.note).toContain('203.0.113.0/29')
    })
    const untrustZone = (ha.zones ?? []).find((zone) => zone.id === 'zone-untrust')
    expect(untrustZone).toBeDefined()
    if (untrustZone) {
      expect(extPc.position.x).toBeGreaterThanOrEqual(untrustZone.x)
      expect(extPc.position.x + NODE_WIDTH).toBeLessThanOrEqual(untrustZone.x + untrustZone.width)
      expect(extPc.position.y).toBeGreaterThanOrEqual(untrustZone.y)
      expect(extPc.position.y + NODE_HEIGHT).toBeLessThanOrEqual(untrustZone.y + untrustZone.height)
    }
    expect(getEdge(ha, 'ha-session-sync')).toBeDefined()
  })

  it('V0.5 STP 拓扑地址、根桥优先级、Trunk 与环路边同步', () => {
    const topology = getTopology('topo-l2-loop')
    expect(topology.nodes).toHaveLength(6)
    expect(getNode(topology, 'pc-1').ip).toBe('192.0.2.10/24')
    expect(getNode(topology, 'pc-2').ip).toBe('192.0.2.20/24')
    expect(getNode(topology, 'mgmt').ip).toBe('198.51.100.100/24')
    const root = getNode(topology, 'sw-a')
    expect(root.role).toContain('RSTP 根桥')
    expect(root.note).toContain('priority 4096')
    expect(getNode(topology, 'sw-b').note).toContain('root forwarding')
    expect(getNode(topology, 'sw-c').note).toContain('alternate discarding')
    ;['loop-ab', 'loop-bc', 'loop-ca'].forEach((edgeId) => {
      expect(getEdge(topology, edgeId).note).toContain('VLAN10/99')
    })
    ;['loop-pc1', 'loop-pc2', 'loop-mgmt'].forEach((edgeId) => {
      expect(getEdge(topology, edgeId)).toBeDefined()
    })
    expect(topology.zones ?? []).toHaveLength(1)
  })

  it('V0.5 IPv6 双栈拓扑地址、/64 前缀与三条边同步', () => {
    const topology = getTopology('topo-l3-ipv6')
    expect(topology.nodes).toHaveLength(4)
    expect(getNode(topology, 'pc-a').ip).toContain('2001:db8:10::10/64')
    expect(getNode(topology, 'r-a').note).toContain('2001:db8:12::1/64')
    expect(getNode(topology, 'r-b').ip).toContain('2001:db8:12::2/64')
    expect(getNode(topology, 'srv-b').ip).toContain('2001:db8:20::10/64')
    expect(getNode(topology, 'pc-a').ip).toContain('192.0.2.10/24')
    expect(getNode(topology, 'srv-b').ip).toContain('198.51.100.10/24')
    expect(getEdge(topology, 'ipv6-ra-rb').note).toContain('2001:db8:12::/64')
    ;['ipv6-pc-ra', 'ipv6-ra-rb', 'ipv6-rb-srv'].forEach((edgeId) => {
      expect(getEdge(topology, edgeId)).toBeDefined()
    })
    expect(topology.zones ?? []).toHaveLength(2)
  })

  it('V0.5 管理面拓扑地址、业务正例边与管理链路边同步', () => {
    const topology = getTopology('topo-l4-management')
    expect(topology.nodes).toHaveLength(6)
    expect(getNode(topology, 'mgmt-pc').ip).toBe('203.0.113.10/24')
    expect(getNode(topology, 'collector').ip).toBe('203.0.113.20/24')
    expect(getNode(topology, 'core-sw').ip).toContain('203.0.113.2/24')
    expect(getNode(topology, 'core-sw').ip).toContain('192.0.2.1/24')
    expect(getNode(topology, 'edge-r').ip).toBe('203.0.113.1/24')
    expect(getNode(topology, 'user-pc').ip).toBe('192.0.2.10/24')
    expect(getNode(topology, 'app-srv').ip).toBe('192.0.2.20/24')
    ;['mgmt-core', 'collector-core', 'core-edge-mgmt'].forEach((edgeId) => {
      expect(getEdge(topology, edgeId)).toBeDefined()
    })
    expect(getEdge(topology, 'collector-core').note).toContain('UDP 161')
    expect(getEdge(topology, 'collector-core').note).toContain('UDP 162')
    expect(topology.zones ?? []).toHaveLength(2)
  })

  it('V0.5 旁路观测拓扑 7 节点、镜像源与方向、观测地址同步', () => {
    const topology = getTopology('topo-l5-observability')
    expect(topology.nodes).toHaveLength(7)
    expect(topology.nodes.map((node) => node.id)).toEqual([
      'user-pc',
      'sw-access',
      'fw',
      'app',
      'mirror',
      'collector',
      'siem',
    ])
    expect(getNode(topology, 'user-pc').ip).toBe('192.0.2.10/24')
    expect(getNode(topology, 'mirror').ip).toBe('203.0.113.10/24')
    expect(getNode(topology, 'collector').ip).toBe('203.0.113.20/24')
    expect(getNode(topology, 'siem').ip).toBe('203.0.113.30/24')
    const sw = getNode(topology, 'sw-access')
    expect(sw.note).toContain('G0/0/1')
    expect(sw.note).toContain('G0/0/23')
    const mirrorEdge = getEdge(topology, 'obs-sw-mirror')
    expect(mirrorEdge.kind).toBe('mirror')
    expect(mirrorEdge.direction).toBe('forward')
    expect(mirrorEdge.note).toContain('源/双向')
    expect(mirrorEdge.note).toContain('G0/0/1')
    expect(mirrorEdge.note).toContain('G0/0/23')
    expect(topology.zones ?? []).toHaveLength(3)
  })

  it('V0.5 安全与可靠性文案：HA 回程、WAN 故障聚焦 B、防火墙测试服务', () => {
    const ha = getTopology('topo-l4-ha')
    const extPc = getNode(ha, 'ext-pc')
    expect(extPc.note).toContain('回程可直接到 ext-pc .3')
    expect(extPc.note).toContain('upstream .6 不必然在回程路径')
    expect(getNode(ha, 'fw-a').note).toContain('不强制经过 core-sw')
    expect(ha.assumptions.join('\n')).toContain('不强制经过 core-sw')

    const wanCourse = courseById.get('l4-wan-dual-uplink')
    expect(wanCourse, '缺少双出口课程').toBeDefined()
    const failureStep = wanCourse?.steps.find((step) => step.id === 'wan-step-failure')
    expect(failureStep, '缺少 wan-step-failure').toBeDefined()
    expect(failureStep?.focusNodeIds).toEqual(['branch-r', 'isp-b', 'hq-r', 'app-srv'])
    expect(failureStep?.focusNodeIds).not.toContain('isp-a')
    expect(failureStep?.plainText).toContain('B 备路径')
    expect(failureStep?.professionalText).toContain('实际业务路径是高亮的 B')

    const firewall = courseById.get('l4-firewall-acl')
    expect(firewall, '缺少防火墙课程').toBeDefined()
    const requirements = firewall?.lab.requirements.join('\n') ?? ''
    expect(requirements).toContain('测试服务准备')
    expect(requirements).toContain('新建连接')
  })
})