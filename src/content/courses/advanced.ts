import type { Course } from '../../domain/types'

export const advancedCourses: Course[] = [
  {
    id: 'l4-mpls-vpn',
    title: 'MPLS L3VPN：一张骨干装下多个隔离网络',
    question: '不同租户使用相同私网前缀，为什么能共存？',
    level: 'L4',
    minutes: 55,
    goals: [
      '说明 CE、PE、P 三类设备在同一张骨干中的职责边界。',
      '解释 VRF、RD、RT 各自解决隔离、标识、引入中的哪一类问题。',
      '描述本课 PE 间 MP-BGP VPNv4 地址族路由与 LDP 传输标签如何配合形成内外层标签转发。',
      '用 PE-2 的 VPN-A/VPN-B 路由表、VPNv4 的 RD/RT/下一跳和同 VPN 正例核对同前缀隔离，明确 CE-A 的 192.0.2.0/24 是直连，不能用 ping 192.0.2.20 作隔离证据。',
      '区分 RT 导入资格与最终 RIB 安装，并用不重叠的 198.51.100.200/32 演示误导入与恢复。',
    ],
    prerequisites: ['l3-ospf-convergence'],
    topicIds: ['mpls', 'bgp', 'vpn', 'routing'],
    topologyId: 'topo-l4-mpls',
steps: [
      {
        id: 'mpls-step-roles',
        title: '先分清 CE、PE、P',
        plainText: '客户边缘设备 CE 只知道自己这一侧的私网，运营商边缘设备 PE 负责把私网接入骨干，核心设备 P 只转发带标签的包。本课 CE-A 与 CE-B 属 VPN-A，CE-C 属 VPN-B；三者的分工决定了故障该从哪一层开始查。',
        professionalText: 'CE 与 PE 之间通常运行静态路由、OSPF 或 BGP，PE 把 CE 的路由装入对应的 VRF。P 设备不参与客户路由，只在骨干内交换外层标签。PE 同时承担 VRF 隔离、VPN 路由发布和标签压入弹出三类职责。VRF、RD、RT 是 PE 侧配置；CE 只看到本 CE 的接口和私网路由。本课 PE-1 只建立 VPN-A，PE-2 同时建立 VPN-A 与 VPN-B。',
        focusNodeIds: ['ce-a', 'pe-1', 'p-1', 'p-2', 'pe-2', 'ce-b', 'ce-c'],
        focusEdgeIds: ['mpls-cea-pe1', 'mpls-pe1-p1', 'mpls-p1-p2', 'mpls-p2-pe2', 'mpls-pe2-ceb', 'mpls-pe2-cec'],
        evidenceText: '在 PE 上查看 VRF 接口与绑定关系，确认客户链路落在哪个 VRF；在 P 上确认只有标签转发表，没有客户私网路由。',
        directionHints: ['从 CE 向 PE 看接入', '从 PE 向 P 看骨干', '从 PE-2 向两个 CE 看租户分离'],
      },
      {
        id: 'mpls-step-vrf',
        title: 'VRF 把一台 PE 拆成多台虚拟路由器',
        plainText: 'PE-1 只承载 VPN-A，接入 CE-A 站点 192.0.2.0/24；PE-2 同时承载 VPN-A 与 VPN-B，VPN-A 接 CE-B 的 198.51.100.0/25，VPN-B 接 CE-C 的 192.0.2.0/24，并为 CE-C 增加 Loopback0 198.51.100.200/32 作为 VPN-B 专用探测前缀。CE-A 与 CE-C 的 LAN 前缀相同，但落在不同 VRF。注意 CE-A 的 192.0.2.0/24 是直连接口，CE-A ping 192.0.2.20 会按同网段直接 ARP，不会把包送到 PE，因此这个 ping 不能证明 VRF 隔离。',
        professionalText: 'VRF 是独立的路由与转发表实例，接口通过绑定语句进入某个 VRF。PE-2 上 VPN-A 与 VPN-B 可以配置完全相同的 192.0.2.0/24 前缀而不冲突。默认情况下 VRF 之间没有路由泄漏，跨 VRF 访问必须显式配置。同前缀隔离的证据应来自 PE-2 两个 VRF 表：VPN-A 的 192.0.2.0/24 来自 PE-1，下一跳 203.0.113.1，RD 65000:1 / RT 65000:1；VPN-B 的 192.0.2.0/24 是本地静态路由，指向 CE-C 203.0.113.33，导出 BGP 时携带 RD 65000:2 / RT 65000:2。再配合 CE-A 到 CE-B 的同 VPN 正例，才构成完整证据。',
        focusNodeIds: ['pe-1', 'pe-2', 'ce-b', 'ce-c'],
        focusEdgeIds: ['mpls-pe2-ceb', 'mpls-pe2-cec'],
        evidenceText: '对比 PE-2 上两个 VRF 的路由表，确认相同前缀分别出现在不同表中，来源、下一跳与 RD/RT 不同；不要用 CE-A ping 192.0.2.20 作为隔离证据。',
        directionHints: ['分别进入两个 VRF 查看路由表', '确认接口绑定没有串表', '用 CE-A→CE-B 正例配合表项'],
      },
      {
        id: 'mpls-step-rd-rt',
        title: 'RD 与 RT：标识和引入不是一回事',
        plainText: 'RD 像一个附加在路由前的编号，让 CE-A 与 CE-C 相同的 192.0.2.0/24 在骨干里变成两条不同的路由。RT 则决定这条路由被哪些 VRF 接收。本课 VPN-A 使用 RD 65000:1 / RT 65000:1，VPN-B 使用 RD 65000:2 / RT 65000:2。PE-1 没有 VPN-B VRF，但这不妨碍 PE-1 的 VPN-A 用 import RT 65000:2 导入 PE-2 的 VPN-B 路由；导入资格由 RT 匹配决定，最终是否安装还要看路由优先级与来源。',
        professionalText: 'RD 由 8 字节组成，与 IPv4 前缀拼接成 VPNv4 前缀，用于在控制面唯一标识一条租户路由。RT 是 BGP 扩展团体属性，导出方向标记路由归属，导入方向决定哪些 VRF 接收该路由。RD 不控制导入导出，RT 不改变前缀唯一性。本课 VPN-A 与 VPN-B 分别使用 65000:1 与 65000:2；PE-1 不建立 VPN-B VRF，但给 VPN-A 追加 import RT 65000:2 后，PE-2 导出的 VPN-B 路由会进入 PE-1 VPN-A 的候选路由，无本地竞争的 198.51.100.200/32 会安装；192.0.2.0/24 因 PE-1 VPN-A 已有指向 CE-A 的静态路由而通常不优。常见平台上，RT 不匹配的 VPNv4 路由可能仍留在 BGP 表，只是不安装进 VRF RIB；本课按这个实验预期描述，不把它泛化为所有平台。',
        focusNodeIds: ['pe-1', 'pe-2'],
        focusEdgeIds: ['mpls-pe1-p1', 'mpls-p2-pe2'],
        evidenceText: '查看 VPNv4 路由携带的 RD 与扩展团体，核对两端 VRF 的导入导出 RT；再对比 PE-1 VPN-A 在追加/移除 RT 65000:2 前后的 VRF RIB。',
        directionHints: ['先看 RD 是否唯一', '再看 RT 导入导出是否匹配', '最后看 RIB 是否安装'],
      },
      {
        id: 'mpls-step-vpnv4',
        title: '本课 PE 间使用 VPNv4 地址族',
        plainText: 'PE 之间建立 MP-BGP 会话。在本课的 L3VPN 场景里启用 VPNv4 地址族，把各 VRF 的路由加上 RD 后作为 VPNv4 路由互相传递。MP-BGP 是承载多地址族的扩展框架，IPv4、IPv6、EVPN 等都可作为地址族；本课只讨论 L3VPN 的 VPNv4。P 设备不参与这个会话，也不保存客户路由。PE-1 与 PE-2 使用 LoopBack0 203.0.113.1 与 203.0.113.2 建立 AS 65000 的 IBGP。PE-1 从 PE-2 接收 198.51.100.0/25；PE-2 的 VPN-A 从 PE-1 接收 192.0.2.0/24，VPN-B 把本地的 192.0.2.0/24 与 198.51.100.200/32 导出。',
        professionalText: 'MP-BGP 通过多协议扩展在同一 BGP 会话中承载多种地址族，例如 IPv4、IPv6、VPNv4、EVPN 等；本课只启用并讨论 VPNv4。PE 之间通常使用环回口建立 IBGP 会话，路由传递的是 VPNv4 前缀、下一跳、RD 与 RT 等属性。本课 PE-1 与 PE-2 的 VPNv4 peer 分别指向对端 LoopBack0 203.0.113.2 与 203.0.113.1，AS 为 65000。P 设备只做标签转发，因此客户路由规模不会压到核心。',
        focusNodeIds: ['pe-1', 'p-1', 'p-2', 'pe-2'],
        focusEdgeIds: ['mpls-pe1-p1', 'mpls-p1-p2', 'mpls-p2-pe2'],
        evidenceText: '在 PE 上确认 VPNv4 邻居状态与收到的路由数量，在 P 上确认没有 VPNv4 邻居。',
        directionHints: ['PE 之间看 VPNv4 会话', 'P 上确认不承载客户路由'],
      },
      {
        id: 'mpls-step-labels',
        title: 'LDP 给外层，VPN 给内层',
        plainText: '进入骨干的包通常带两层标签：外层由 LDP 分配，用来在 P 之间逐跳转发；内层由 VPN 分配，用来告诉出口 PE 这个包属于哪个 VRF。本课 PE-1 到 PE-2 的外层标签沿 PE-1 G0/0/1—P-1—P-2—PE-2 G0/0/0 由 LDP 分发。PE-1 接 CE-A 的 G0/0/0 不启用 LDP，故障注入也不要碰这个接口。',
        professionalText: '外层标签对应骨干的标签交换路径，P 设备按外层标签换标签并转发。内层标签在出口 PE 弹出后决定进入哪个 VRF。本课骨干链路 PE-1 G0/0/1—P-1、P-1—P-2、P-2—PE-2 G0/0/0 与各 LoopBack0 均启用 MPLS 与 LDP，常见实现会在倒数第二跳弹出外层标签，出口 PE 依据内层标签完成 VRF 归属判断。',
        focusNodeIds: ['pe-1', 'p-1', 'p-2', 'pe-2'],
        focusEdgeIds: ['mpls-pe1-p1', 'mpls-p1-p2', 'mpls-p2-pe2'],
        evidenceText: '在 PE 入口查看压入的标签栈，在 P 上查看外层标签交换，在出口 PE 查看内层标签与 VRF 的对应关系。',
        directionHints: ['入口看标签栈深度', '核心看外层标签变化', '出口看内层标签归属'],
      },
      {
        id: 'mpls-step-troubleshoot',
        title: '排障顺序：入 VRF 到回程',
        plainText: '正例：CE-A 用明确源地址执行 ping -a 192.0.2.10 198.51.100.10，CE-A 默认到 PE-1，PE-1 VPN-A 到 198.51.100.0/25 经 PE-2，CE-B 默认回 PE-2，PE-2 VPN-A 到 192.0.2.0/24 经 PE-1，应成功。反例：CE-A 执行 ping -a 192.0.2.10 198.51.100.200，在正确 RT 下失败，因为 VPN-A 没有 .200/32 路由。但失败 ping 不是唯一证据，且不要用 CE-A ping 192.0.2.20 作隔离证据：CE-A 的 192.0.2.0/24 是直连，ping .20 会在本地 ARP，不会进入 PE。',
        professionalText: '排查顺序通常是接入侧 VRF 绑定与路由、PE-2 两个 VRF 表的同前缀条目与 RD/RT/下一跳、PE 间 VPNv4 会话、标签转发路径、出口 VRF 路由与回程。本课 PE-1 只有 VPN-A，PE-2 同时有 VPN-A 与 VPN-B；CE-A 与 CE-C 前缀相同但 RT 不同。跨 VPN 的反例应使用 VPN-B 专用的 198.51.100.200/32，它与 VPN-A 的 198.51.100.0/25 不重叠；端到端 ping 失败时仍要以 PE 路由表、BGP 表与 LDP 状态为主要证据。',
        focusNodeIds: ['ce-a', 'pe-1', 'pe-2', 'ce-b', 'ce-c'],
        focusEdgeIds: ['mpls-cea-pe1', 'mpls-pe2-ceb', 'mpls-pe2-cec'],
        evidenceText: '逐段记录源 VRF 路由、PE-2 两个 VRF 表、VPNv4 路由及其 RD/RT/下一跳、标签转发表与回程路由，定位第一处缺失。',
        directionHints: ['从源侧向目的侧推进', '每段只验证一个事实', '失败 ping 只作辅助，不作为隔离的唯一证据'],
      },
    ],
    why: [
      {
        heading: '同一前缀为何能重复出现',
        paragraphs: [
          '多个租户各自规划私网地址时，很容易都选到 192.0.2.0/24 这类常见前缀。本课 CE-A 与 CE-C 正是这种情况。若骨干只有一张全局路由表，这些前缀会互相覆盖，后学的路由把先学的挤掉。',
          'VRF 让每张租户路由表独立存在，RD 让相同前缀在骨干控制面里获得不同标识，RT 再决定谁能收到。三者合起来，才让一张物理骨干承载多个逻辑上互不可见的网络。',
        ],
        bullets: ['VRF 负责转发隔离', 'RD 负责控制面唯一标识', 'RT 负责路由导入导出'],
      },
      {
        heading: '本课要建立的最小判断链',
        paragraphs: [
          '看到一个跨租户不通的工单，先问三个问题：源接口在哪个 VRF，目标前缀是否以 VPNv4 形式到达对端，回程是否仍落在同一个 VRF。',
          '这条判断链把复杂的标签转发拆成可逐段验证的事实，避免把“Ping 不通”直接归因到某一个设备。',
          '本课特别要避开一个假证据：CE-A 的 192.0.2.0/24 是直连，CE-A ping 192.0.2.20 会按同网段处理并在本地 ARP，包根本不进入 PE。真正的隔离证据是 PE-2 的 VPN-A/VPN-B 两张表里各有一条 192.0.2.0/24，且来源、下一跳、RD/RT 不同，再用 CE-A 到 CE-B 的同 VPN 正例作对照。',
        ],
      },
    ],
    theory: [
      {
        heading: '从转发面看一张 VPN 包',
        paragraphs: [
          'CE 发出的普通 IP 包到达 PE 后，PE 依据入接口绑定的 VRF 查表，找到 VPN 下一跳，并压入内层 VPN 标签。',
          '随后 PE 再为到达远端 PE 的环回口压入外层标签，形成标签栈。P 设备只看外层标签，逐跳交换；出口 PE 弹出外层后，用内层标签确定 VRF 并转发给 CE。',
        ],
        bullets: ['内层标签标识 VRF 归属', '外层标签标识骨干下一跳', 'P 设备不感知客户路由'],
      },
      {
        heading: '从控制面看路由如何跨骨干',
        paragraphs: [
          'PE 从 CE 学到私网路由后，将其放入对应 VRF，并附加 RD 与 RT 形成 VPNv4 路由。',
          'PE 之间通过 MP-BGP 的 VPNv4 地址族交换这些路由，对端 PE 依据 RT 导入匹配的 VRF，再去掉 RD 还原为普通私网前缀。',
          '本课 PE-1 与 PE-2 各有一条 192.0.2.0/24 进入 VPN-A 视角：PE-1 这条来自 CE-A 的本地静态，PE-2 这条来自 PE-1 的 VPNv4；PE-2 的 VPN-B 另有自己的 192.0.2.0/24。三处表项来源不同，不能混为一条。',
        ],
        bullets: ['CE 到 PE 用普通路由协议', 'PE 到 PE 用 MP-BGP 的 VPNv4 地址族', 'P 不参与客户路由'],
      },
      {
        heading: '隔离来自哪里',
        paragraphs: [
          '隔离首先来自 VRF 的路由表分离，其次来自 RT 的导入导出控制。只有两者同时正确，租户流量才不会串到别的 VRF。',
          '标签只负责把包送到正确的出口 PE 和正确的 VRF，它本身不提供安全隔离。把标签当成加密或访问控制是常见误解。',
          '同前缀隔离的验证要落在 PE 路由表和 VPNv4 属性上：PE-2 的 VPN-A 与 VPN-B 各有 192.0.2.0/24，前者来自 PE-1、下一跳 203.0.113.1、RD/RT 65000:1，后者来自 CE-C 的静态、导出时 RD/RT 65000:2。CE-A ping 192.0.2.20 因直连而不会进入骨干，不能作为证据。',
        ],
      },
    ],
    proTheory: [
      {
        heading: '本课 VPNv4 地址族与路由目标',
        paragraphs: [
          'MP-BGP 本身可承载 IPv4、IPv6、EVPN 等多种地址族，本课聚焦 L3VPN 的 VPNv4，并不表示 MP-BGP 只用于 VPNv4。VPNv4 前缀由 RD 与 IPv4 前缀拼接而成，长度可变。扩展团体中的 Route Target 决定导入导出关系，一个 VRF 可以导入多个 RT，也可以导出多个 RT。',
          'RT 匹配是策略问题，不是连通性问题。两端 RT 不匹配时，VPNv4 路由可能留在 BGP 表，但不进入目标 VRF RIB。常见平台/本实验预期如此，具体实现可能有差异，不应把“BGP 表有、VRF 表没有”写成所有平台的统一行为。',
          '导入资格与最终安装必须分开。PE-1 没有 VPN-B VRF，但给 VPN-A 追加 import RT 65000:2 后，PE-2 导出的 VPN-B 路由会匹配这个 RT，进入 PE-1 VPN-A 的候选路由；是否需要本地 VPN-B VRF 与导入资格无关。无本地竞争的 198.51.100.200/32 通常安装，192.0.2.0/24 则可能因 PE-1 VPN-A 已有指向 CE-A 的静态路由而不优。',
        ],
        bullets: ['RD 8 字节', 'RT 为扩展团体属性', '导入资格不等于必然安装', '最终 RIB 安装受优先级与来源影响'],
      },
      {
        heading: '标签栈与倒数第二跳弹出',
        paragraphs: [
          'MPLS 标签栈按后进先出处理，外层标签先被交换。倒数第二跳弹出可以让出口 PE 少做一次外层标签查找，但会改变出口处的标签栈形态。',
          '排障时要区分外层标签由 LDP 分配还是由 SR 分配，内层标签由 VPN 实例分配。混用不同标签分发方式时，标签栈的预期形态会不同。',
        ],
      },
      {
        heading: '常见边界：会话正常但不转发',
        paragraphs: [
          'VPNv4 会话 Established 只说明 TCP 与 BGP 能力协商成功，不保证 RT 匹配、下一跳可达或标签路径完整。',
          '若下一跳不可达，路由可能处于有效但不优的状态；若标签路径中断，控制面仍然正常。判断要同时看 BGP 路由、标签转发表和 VRF 路由表。',
          '本课 LDP 故障注入只断开 PE-1 G0/0/1（接 P-1）的 LDP，不动 PE-1 G0/0/0（接 CE-A）。常见平台/本实验预期是 VPNv4 BGP 邻居仍可 Established，因为 TCP 走 IP 路由；但 PE-2 LoopBack0 的 LSP 不可用，VPN 数据面转发失败。恢复 LDP 后等待会话 Operational，再确认 LSP 与业务恢复。',
        ],
        bullets: ['会话状态不等于转发可用', '下一跳与标签路径要单独验证', 'VRF 路由表是最终判据之一', 'LDP 断开可能只断标签面'],
      },
    ],
    lab: {
      platform: 'eNSP',
      devices: [
        '7 台 AR 系列路由器：CE-A、PE-1、P-1、P-2、PE-2、CE-B、CE-C',
        'PE 与 P 需支持 MPLS、LDP 与 BGP VPNv4，具体能力以厂商文档为准',
        '合法替代：7 台支持 MPLS 的 Linux/FRR 路由器，按同一地址与 VRF 规划搭建',
        '实验主机一台用于记录配置与结果',
      ],
      versions: '以合法取得且受支持的镜像版本为准',
      requirements: [
        '使用支持 MPLS、LDP 与 BGP VPNv4 的 AR 或等价路由器镜像，具体能力以厂商文档为准。',
        '若本地 eNSP 环境不支持 MPLS 相关模块，改用支持 MPLS 的 Linux 路由器加 FRRouting 替代；替代实验同样只做 guide-only，不声称已在指定平台运行。',
        '骨干使用 AS 65000；PE-1 与 PE-2 通过 LoopBack0 203.0.113.1/32、203.0.113.2/32 建立 VPNv4 IBGP。',
        'VPN-A 使用 RD 65000:1、RT 65000:1；VPN-B 使用 RD 65000:2、RT 65000:2；PE-1 只建 VPN-A，PE-2 建 VPN-A 与 VPN-B。',
        'CE-A LAN 为 192.0.2.10/24，CE-C LAN 为 192.0.2.20/24，二者同前缀但属于不同 VRF；CE-A 的 192.0.2.0/24 是直连，不能用 CE-A ping 192.0.2.20 证明隔离。',
        'CE-B LAN 使用 198.51.100.0/25，CE-B 地址 198.51.100.10/25；CE-C 另配 Loopback0 198.51.100.200/32，作为 VPN-B 专用且与 VPN-A 的 198.51.100.0/25 不重叠的探测前缀。',
        '同 VPN 正例使用 CE-A ping -a 192.0.2.10 198.51.100.10；跨 VPN 反例使用 CE-A ping -a 192.0.2.10 198.51.100.200，失败只作辅助，控制面证据看 PE-1/PE-2 的 VRF 表与 VPNv4 属性。',
        '既有 MPLS 前置条件：CE-A/B/C 各站点 LAN 必须分别接独立终端或交换机，不能把多个站点混接在同一广播域；先确认各 LAN 接口物理/协议 Up、直连网段与源地址正确、回程存在，再执行 Ping；若改用 LoopBack 等价验证，必须保持地址、配置与图一致。',
      ],
      addressing: [
        'CE-A · G0/0/1 · 203.0.113.25/30 · 接 PE-1 G0/0/0（VPN-A）',
        'CE-A · G0/0/0 · 192.0.2.10/24 · VPN-A 站点 LAN，直连 192.0.2.0/24',
        'PE-1 · G0/0/0 · 203.0.113.26/30 · 绑定 VPN-A，对端 CE-A',
        'PE-1 · G0/0/1 · 203.0.113.9/30 · 接 P-1 G0/0/0，骨干 OSPF+LDP',
        'PE-1 · LoopBack0 · 203.0.113.1/32 · LSR-ID 与 VPNv4 IBGP 源地址',
        'PE-1 · VPN-A 静态 · 192.0.2.0/24 -> 203.0.113.25 · 导入 BGP',
        'PE-1 · VPN-A 远端导入 · 198.51.100.0/25 来自 PE-2 VPNv4 · 下一跳 203.0.113.2',
        'P-1 · LoopBack0 · 203.0.113.3/32 · LSR-ID',
        'P-1 · G0/0/0 · 203.0.113.10/30 · 接 PE-1 G0/0/1',
        'P-1 · G0/0/1 · 203.0.113.13/30 · 接 P-2 G0/0/0',
        'P-2 · LoopBack0 · 203.0.113.4/32 · LSR-ID',
        'P-2 · G0/0/0 · 203.0.113.14/30 · 接 P-1 G0/0/1',
        'P-2 · G0/0/1 · 203.0.113.17/30 · 接 PE-2 G0/0/0',
        'PE-2 · LoopBack0 · 203.0.113.2/32 · LSR-ID 与 VPNv4 IBGP 源地址',
        'PE-2 · G0/0/0 · 203.0.113.18/30 · 接 P-2 G0/0/1，骨干 OSPF+LDP',
        'PE-2 · G0/0/1 · 203.0.113.30/30 · 绑定 VPN-A，对端 CE-B',
        'PE-2 · G0/0/2 · 203.0.113.34/30 · 绑定 VPN-B，对端 CE-C',
        'PE-2 · VPN-A 静态 · 198.51.100.0/25 -> 203.0.113.29 · 导入 BGP',
        'PE-2 · VPN-A 远端导入 · 192.0.2.0/24 来自 PE-1 VPNv4 · 下一跳 203.0.113.1，RD 65000:1 / RT 65000:1',
        'PE-2 · VPN-B 静态 · 192.0.2.0/24 -> 203.0.113.33 · 导入 BGP，导出 RD 65000:2 / RT 65000:2',
        'PE-2 · VPN-B 静态 · 198.51.100.200/32 -> 203.0.113.33 · VPN-B 探测前缀，导入 BGP',
        'CE-B · G0/0/1 · 203.0.113.29/30 · 接 PE-2 G0/0/1（VPN-A）',
        'CE-B · G0/0/0 · 198.51.100.10/25 · VPN-A 站点 LAN，网段 198.51.100.0/25',
        'CE-C · G0/0/1 · 203.0.113.33/30 · 接 PE-2 G0/0/2（VPN-B）',
        'CE-C · G0/0/0 · 192.0.2.20/24 · VPN-B 站点 LAN，与 CE-A 的 192.0.2.0/24 同前缀但不同 VRF',
        'CE-C · Loopback0 · 198.51.100.200/32 · VPN-B 专用探测前缀，不与 CE-B 的 198.51.100.0/25 重叠',
        'VPN-A · VRF · RD 65000:1 / RT 65000:1 · PE-1 与 PE-2 各建一份',
        'VPN-B · VRF · RD 65000:2 / RT 65000:2 · 仅 PE-2 建立；PE-1 不建 VPN-B',
        'PE-1/PE-2 · BGP AS 65000 · VPNv4 IBGP · 使用 LoopBack0 互指，peer 203.0.113.2 / 203.0.113.1',
        'PE-2 · 隔离证据 · VPN-A 的 192.0.2.0/24 来自 PE-1（下一跳 203.0.113.1，RD/RT 65000:1），VPN-B 的 192.0.2.0/24 来自 CE-C（本地静态，导出 RD/RT 65000:2）',
      ],
      tasks: [
        {
          title: '建立 VRF 与接入',
          steps: [
            '在 PE-1 上创建 VPN-A，在 PE-2 上创建 VPN-A 与 VPN-B。',
            '把 PE-1 G0/0/0 绑定 VPN-A，PE-2 G0/0/1 绑定 VPN-A、G0/0/2 绑定 VPN-B。',
            '在 CE-A、CE-B、CE-C 上配置接口与指向 PE 的默认路由；CE-C 增加 Loopback0 198.51.100.200/32。',
            '确认 PE-2 上 VPN-A 与 VPN-B 的路由表各自独立，CE-A 与 CE-C 的 192.0.2.0/24 不在同一张表内；记录两条表项的来源、下一跳与 RD/RT。',
          ],
          observe: '记录 PE-2 两个 VRF 的 192.0.2.0/24：VPN-A 一条来自 PE-1，VPN-B 一条来自 CE-C。不要把 CE-A ping 192.0.2.20 当作隔离证据，因为 CE-A 的 192.0.2.0/24 是直连。',
        },
        {
          title: '配置 RD、RT、静态导入与 VPNv4 IBGP',
          steps: [
            '为 VPN-A 配置 RD 65000:1、RT 65000:1；为 VPN-B 配置 RD 65000:2、RT 65000:2。',
            '在 PE-1 VPN-A 配置静态 192.0.2.0/24 -> 203.0.113.25，并 import-route static；PE-1 不建 VPN-B。',
            '在 PE-2 VPN-A 配置静态 198.51.100.0/25 -> 203.0.113.29；在 PE-2 VPN-B 配置静态 192.0.2.0/24 与 198.51.100.200/32 -> 203.0.113.33，并分别 import-route static。',
            'PE-1 与 PE-2 使用 LoopBack0 建立 AS 65000 的 IBGP，启用 VPNv4 地址族。',
            '确认 VPNv4 邻居进入 Established，检查 PE-2 VPN-A 收到 PE-1 的 192.0.2.0/24、PE-1 VPN-A 收到 PE-2 的 198.51.100.0/25，并核对 RD/RT/下一跳。',
          ],
          observe: '对比导入前后目标 VRF 路由表：PE-1 VPN-A 出现远端 198.51.100.0/25；PE-2 VPN-A 出现远端 192.0.2.0/24；PE-2 VPN-B 保留自己的 192.0.2.0/24 与 198.51.100.200/32。',
        },
        {
          title: '启用 LDP、验证同 VPN 正例与跨 VPN 反例',
          steps: [
            '在 PE-1 G0/0/1、P-1 G0/0/0/G0/0/1、P-2 G0/0/0/G0/0/1、PE-2 G0/0/0 以及各 LoopBack0 启用 MPLS 与 LDP；PE-1 G0/0/0 接 CE-A，不启用 LDP。',
            '确认 PE 与 P 之间的 LDP 会话建立，PE-2 LoopBack0 的 LSP 可用。',
            '在 CE-A 执行 ping -a 192.0.2.10 198.51.100.10，确认 VPN-A 内 CE-A 到 CE-B 正例成功。',
            '在 CE-A 执行 ping -a 192.0.2.10 198.51.100.200，在正确 RT 下应失败；记录 PE-1 VPN-A 没有 .200/32，而 PE-2 VPN-B 有 .200/32。',
            '在 PE-1/PE-2 上查看 VRF 路由、VPNv4 路由、LDP 会话与 LSP；用 PE-2 两个 VRF 表、RD/RT/下一跳和正例共同说明隔离。',
          ],
          observe: '入口出现两层标签，核心只交换外层标签，出口 PE 依据内层标签进入正确 VRF；失败 ping 不是唯一证据，控制面要看 PE VRF 表。',
        },
      ],
      commands: [
        {
          title: 'P-1 完整配置：LoopBack、G0/0/0 接 PE-1 G0/0/1、OSPF 与 MPLS LDP（VRP）',
          language: 'text',
          code: `system-view
sysname P-1
mpls lsr-id 203.0.113.3
mpls
mpls ldp
interface LoopBack0
 ip address 203.0.113.3 255.255.255.255
 mpls
 mpls ldp
 quit
interface GigabitEthernet0/0/0
 ip address 203.0.113.10 255.255.255.252
 mpls
 mpls ldp
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.13 255.255.255.252
 mpls
 mpls ldp
 quit
ospf 1 router-id 203.0.113.3
 area 0
  network 203.0.113.0 0.0.0.255
  quit
 quit
display mpls ldp session
display mpls lsp
display ip routing-table`,
        },
        {
          title: 'P-2 完整配置：LoopBack、骨干接口、OSPF 与 MPLS LDP（VRP）',
          language: 'text',
          code: `system-view
sysname P-2
mpls lsr-id 203.0.113.4
mpls
mpls ldp
interface LoopBack0
 ip address 203.0.113.4 255.255.255.255
 mpls
 mpls ldp
 quit
interface GigabitEthernet0/0/0
 ip address 203.0.113.14 255.255.255.252
 mpls
 mpls ldp
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.17 255.255.255.252
 mpls
 mpls ldp
 quit
ospf 1 router-id 203.0.113.4
 area 0
  network 203.0.113.0 0.0.0.255
  quit
 quit
display mpls ldp session
display mpls lsp
display ip routing-table`,
        },
        {
          title: 'PE-1 完整配置：VPN-A VRF、接口绑定、OSPF、LDP、VPNv4 IBGP 与静态导入（VRP）',
          language: 'text',
          code: `system-view
sysname PE-1
mpls lsr-id 203.0.113.1
mpls
mpls ldp
ip vpn-instance vpn-a
 ipv4-family
  route-distinguisher 65000:1
  vpn-target 65000:1 export-extcommunity
  vpn-target 65000:1 import-extcommunity
  quit
 quit
interface LoopBack0
 ip address 203.0.113.1 255.255.255.255
 mpls
 mpls ldp
 quit
interface GigabitEthernet0/0/0
 ip binding vpn-instance vpn-a
 ip address 203.0.113.26 255.255.255.252
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.9 255.255.255.252
 mpls
 mpls ldp
 quit
ospf 1 router-id 203.0.113.1
 area 0
  network 203.0.113.0 0.0.0.255
  quit
 quit
ip route-static vpn-instance vpn-a 192.0.2.0 255.255.255.0 203.0.113.25
bgp 65000
 peer 203.0.113.2 as-number 65000
 peer 203.0.113.2 connect-interface LoopBack0
 ipv4-family vpnv4
  peer 203.0.113.2 enable
  quit
 ipv4-family vpn-instance vpn-a
  import-route static
  quit
 quit
display ip routing-table vpn-instance vpn-a
display bgp vpnv4 all routing-table
display mpls ldp session`,
        },
        {
          title: 'PE-2 完整配置：VPN-A/VPN-B VRF、接口绑定、OSPF、LDP、VPNv4 IBGP 与静态导入（VRP）',
          language: 'text',
          code: `system-view
sysname PE-2
mpls lsr-id 203.0.113.2
mpls
mpls ldp
ip vpn-instance vpn-a
 ipv4-family
  route-distinguisher 65000:1
  vpn-target 65000:1 export-extcommunity
  vpn-target 65000:1 import-extcommunity
  quit
 quit
ip vpn-instance vpn-b
 ipv4-family
  route-distinguisher 65000:2
  vpn-target 65000:2 export-extcommunity
  vpn-target 65000:2 import-extcommunity
  quit
 quit
interface LoopBack0
 ip address 203.0.113.2 255.255.255.255
 mpls
 mpls ldp
 quit
interface GigabitEthernet0/0/0
 ip address 203.0.113.18 255.255.255.252
 mpls
 mpls ldp
 quit
interface GigabitEthernet0/0/1
 ip binding vpn-instance vpn-a
 ip address 203.0.113.30 255.255.255.252
 quit
interface GigabitEthernet0/0/2
 ip binding vpn-instance vpn-b
 ip address 203.0.113.34 255.255.255.252
 quit
ospf 1 router-id 203.0.113.2
 area 0
  network 203.0.113.0 0.0.0.255
  quit
 quit
ip route-static vpn-instance vpn-a 198.51.100.0 255.255.255.128 203.0.113.29
ip route-static vpn-instance vpn-b 192.0.2.0 255.255.255.0 203.0.113.33
ip route-static vpn-instance vpn-b 198.51.100.200 255.255.255.255 203.0.113.33
bgp 65000
 peer 203.0.113.1 as-number 65000
 peer 203.0.113.1 connect-interface LoopBack0
 ipv4-family vpnv4
  peer 203.0.113.1 enable
  quit
 ipv4-family vpn-instance vpn-a
  import-route static
  quit
 ipv4-family vpn-instance vpn-b
  import-route static
  quit
 quit
display ip routing-table vpn-instance vpn-a
display ip routing-table vpn-instance vpn-b
display bgp vpnv4 all routing-table
display mpls ldp session`,
        },
        {
          title: 'CE-A、CE-B、CE-C 完整接口与默认路由（VRP）',
          language: 'text',
          code: `system-view
sysname CE-A
interface GigabitEthernet0/0/0
 ip address 192.0.2.10 255.255.255.0
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.25 255.255.255.252
 quit
ip route-static 0.0.0.0 0.0.0.0 203.0.113.26
display ip routing-table
ping -a 192.0.2.10 198.51.100.10
ping -a 192.0.2.10 198.51.100.200

system-view
sysname CE-B
interface GigabitEthernet0/0/0
 ip address 198.51.100.10 255.255.255.128
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.29 255.255.255.252
 quit
ip route-static 0.0.0.0 0.0.0.0 203.0.113.30
display ip routing-table

system-view
sysname CE-C
interface GigabitEthernet0/0/0
 ip address 192.0.2.20 255.255.255.0
 quit
interface Loopback0
 ip address 198.51.100.200 255.255.255.255
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.33 255.255.255.252
 quit
ip route-static 0.0.0.0 0.0.0.0 203.0.113.34
display ip routing-table`,
        },
        {
          title: 'RT 缺失、误导入与恢复（PE-1 VPN-A，VRP）',
          language: 'text',
          code: `system-view
ip vpn-instance vpn-a
 ipv4-family
  undo vpn-target 65000:1 import-extcommunity
  vpn-target 65000:99 import-extcommunity
  quit
 quit
display ip routing-table vpn-instance vpn-a
display bgp vpnv4 all routing-table

system-view
ip vpn-instance vpn-a
 ipv4-family
  undo vpn-target 65000:99 import-extcommunity
  vpn-target 65000:1 import-extcommunity
  quit
 quit
display ip routing-table vpn-instance vpn-a

system-view
ip vpn-instance vpn-a
 ipv4-family
  vpn-target 65000:2 import-extcommunity
  quit
 quit
display ip routing-table vpn-instance vpn-a
display bgp vpnv4 all routing-table

system-view
ip vpn-instance vpn-a
 ipv4-family
  undo vpn-target 65000:2 import-extcommunity
  quit
 quit
display ip routing-table vpn-instance vpn-a`,
        },
        {
          title: 'LDP 故障与恢复（PE-1 G0/0/1 接 P-1，不碰 G0/0/0，VRP）',
          language: 'text',
          code: `system-view
interface GigabitEthernet0/0/1
 undo mpls ldp
 quit
display mpls ldp session
display mpls lsp
display bgp vpnv4 all routing-table

system-view
interface GigabitEthernet0/0/1
 mpls ldp
 quit
display mpls ldp session
display mpls lsp`,
        },
      ],
      verification: [
        'PE-1 VPN-A：192.0.2.0/24 为本地静态路由，下一跳 203.0.113.25（CE-A）；198.51.100.0/25 来自 PE-2 的 VPNv4，下一跳 203.0.113.2；没有 198.51.100.200/32。',
        'PE-2 VPN-A：198.51.100.0/25 为本地静态路由，下一跳 203.0.113.29（CE-B）；192.0.2.0/24 来自 PE-1 的 VPNv4，下一跳 203.0.113.1，RD 65000:1 / RT 65000:1。',
        'PE-2 VPN-B：192.0.2.0/24 为本地静态路由，下一跳 203.0.113.33（CE-C）；198.51.100.200/32 为本地静态路由，下一跳 203.0.113.33；导出 BGP 时携带 RD 65000:2 / RT 65000:2。',
        '同前缀隔离证据：PE-2 的 VPN-A 与 VPN-B 各有一条 192.0.2.0/24，来源、下一跳、RD/RT 不同；CE-A 的 192.0.2.0/24 是直连，CE-A ping 192.0.2.20 不进入 PE，不能作为证据。',
        'PE 间 VPNv4 邻居状态为 Established，VPN-A 与 VPN-B 路由分别携带 RT 65000:1 与 65000:2；P 上没有 VPNv4 邻居与客户路由。',
        'PE 入口标签栈包含内层与外层两个标签，P 上只按外层标签交换；display mpls ldp session 显示 PE/P 之间 Operational，display mpls lsp 显示到达 PE-2 LoopBack0 的 LSP。',
        '正例：CE-A 执行 ping -a 192.0.2.10 198.51.100.10 成功；反例：CE-A 执行 ping -a 192.0.2.10 198.51.100.200 在正确 RT 下失败，PE-1 VPN-A 没有 .200/32，PE-2 VPN-B 有 .200/32。',
        'RT 缺失实验：PE-1 VPN-A 移除 import RT 65000:1、改为 65000:99 后，BGP VPNv4 表仍可能保留 198.51.100.0/25，但 PE-1 VPN-A RIB 不再出现该前缀，CE-A→CE-B 失败。',
        'RT 误导入实验：PE-1 VPN-A 追加 import RT 65000:2 后，PE-2 的 198.51.100.200/32 进入 PE-1 VPN-A RIB；PE-1 没有 VPN-B VRF 不影响导入资格，192.0.2.0/24 可能因本地静态更优而不安装。移除 65000:2 后 .200/32 消失。',
        'LDP 故障实验：PE-1 G0/0/1（接 P-1）undo mpls ldp 后，VPNv4 BGP 控制面常见仍可 Established，但 PE-2 LoopBack0 的 LSP/标签转发不可用，CE-A→CE-B 失败；PE-1 G0/0/0 接 CE-A，不参与此故障注入。',
      ],
      expected: [
        'VPN-A 的 CE-A 与 CE-B 两个站点通过明确源地址正例互通：CE-A ping -a 192.0.2.10 198.51.100.10 成功。',
        'CE-A 与 CE-C 都使用 192.0.2.0/24，但分属 VPN-A 与 VPN-B；隔离结论来自 PE-2 两表与 VPNv4 RD/RT/下一跳，不来自 CE-A ping 192.0.2.20。',
        'PE-1 VPN-A 移除导入 RT 65000:1 后，VPNv4 路由可能仍在 BGP 表，PE-1 VPN-A RIB 不再导入 198.51.100.0/25，CE-A→CE-B 失败；恢复 65000:1 后恢复。',
        'PE-1 VPN-A 追加 import RT 65000:2 后，198.51.100.200/32 进入 VPN-A RIB，证明匹配 RT 即可导入，不需要本地 VPN-B VRF；最终安装仍受路由优先级/来源影响，不要承诺端到端 ping 成功。',
        'PE-1 G0/0/1 断开 LDP 后，VPNv4 控制面常见仍 Established，PE-2 LoopBack0 的 LSP 不可用，CE-A→CE-B 失败；恢复 LDP 后等待会话 Operational 与 LSP 恢复。',
        '常见平台/本实验预期：RT 不匹配的 VPNv4 路由可能留在 BGP 表而不安装进 VRF RIB；平台实现可能有差异，本文不把它泛化为所有平台。',
      ],
      faults: [
        'RT 缺失（设备 PE-1，对象 VPN-A 导入 RT）：移除 import RT 65000:1、改为 65000:99；预期 BGP VPNv4 表仍可能保留 198.51.100.0/25，PE-1 VPN-A RIB 不再出现该前缀，CE-A→CE-B 失败。恢复为 import 65000:1。',
        'RT 误导入（设备 PE-1，对象 VPN-A 导入 RT）：在保持 65000:1 的同时追加 import RT 65000:2；预期 PE-1 VPN-A RIB 出现 198.51.100.200/32，192.0.2.0/24 可能因本地静态更优而不安装；移除 65000:2 后 .200/32 消失。该实验证明导入资格与是否存在本地 VPN-B VRF 无关。',
        'LDP 故障（设备 PE-1，接口 G0/0/1 接 P-1，不碰 G0/0/0 接 CE-A）：执行 undo mpls ldp；预期 VPNv4 BGP 控制面常见仍 Established，PE-2 LoopBack0 的 LSP/标签转发不可用，CE-A→CE-B 失败。恢复 interface GigabitEthernet0/0/1 下 mpls ldp，等待会话 Operational 与 LSP 恢复。',
        '平台差异：RT 不匹配时，VPNv4 路由在常见平台可能留在 BGP 表、VRF RIB 不安装；以实际设备 display 输出为准，不把单一平台行为写成通用结论。',
      ],
      recovery: [
        '恢复 PE-1 VPN-A 的 import RT 为 65000:1 后，确认 PE-1 VPN-A RIB 重新出现 198.51.100.0/25，CE-A 到 CE-B 正例恢复。',
        '移除 PE-1 VPN-A 的 import RT 65000:2 后，确认 198.51.100.200/32 从 PE-1 VPN-A RIB 消失；不要期待本地 192.0.2.0/24 静态路由被误导入路由覆盖。',
        '在 PE-1 G0/0/1 恢复 mpls ldp 后，等待 LDP 会话重新 Operational，确认到达 PE-2 LoopBack0 的 LSP 恢复，再验证 CE-A 到 CE-B；平台可能重新计算标签，恢复时间以实际输出为准。',
      ],
      status: 'guide-only',
      statusNote: '2026-11-29 修正 RT/隔离/Ping/接口设计；尚未在指定平台实机执行。',
      sources: [
        { title: 'RFC 4364 §4.3.1 路由分发与 Route Target', url: 'https://www.rfc-editor.org/rfc/rfc4364#section-4.3.1' },
        { title: 'RFC 4364 §4.3.6 VRF 导入导出与路由选择', url: 'https://www.rfc-editor.org/rfc/rfc4364#section-4.3.6' },
        { title: 'RFC 3031 Multiprotocol Label Switching Architecture', url: 'https://www.rfc-editor.org/rfc/rfc3031' },
        { title: '华为企业技术支持', url: 'https://info.support.huawei.com/' },
      ],
    },
    challenges: [
      {
        id: 'mpls-choice-isolation-evidence',
        kind: 'choice',
        reviewStepIds: ['mpls-step-vrf', 'mpls-step-rd-rt'],
        prompt: '哪组证据能证明 CE-A 与 CE-C 的同前缀 192.0.2.0/24 被 VRF 隔离？',
        hint: '先排除 CE-A 本地直连造成的假象，再看 PE 路由表与 VPNv4 属性。',
        options: [
          {
            id: 'a',
            label: 'CE-A 能 ping 通 CE-B 的 198.51.100.10，说明同前缀已经被隔离',
            explanation: '这个正例只能证明 VPN-A 内站点互通，不能单独证明 CE-A 与 CE-C 的同前缀隔离。',
          },
          {
            id: 'b',
            label: 'PE-2 两个 VRF 表：VPN-A 的 192.0.2.0/24 来自 PE-1，VPN-B 的 192.0.2.0/24 来自 CE-C；再对照 VPNv4 的 RD/RT/下一跳差异与 CE-A→CE-B 正例',
            correct: true,
            explanation: 'PE 两个 VRF 表给出同前缀在不同表中的来源与下一跳，VPNv4 的 RD/RT 说明控制面归属，同 VPN 正例证明转发可用；三者合起来才是隔离证据。',
          },
          {
            id: 'c',
            label: 'CE-A 与 CE-C 使用相同掩码，所以默认路由会自动隔离',
            explanation: '掩码相同不代表隔离；隔离来自 VRF 路由表与 RT 导入导出，默认路由也不会自动完成租户分离。',
          },
        ],
        explanation: '正确的证据链是 PE-2 两个 VRF 表 + VPNv4 的 RD/RT/下一跳 + 同 VPN 正例。CE-A 的 192.0.2.0/24 是直连，CE-A 访问 192.0.2.20 会在本地 ARP，不进入 PE，不能用这个 ping 证明隔离。',
      },
      {
        id: 'mpls-open-rt-misimport',
        kind: 'open',
        reviewStepIds: ['mpls-step-rd-rt', 'mpls-step-troubleshoot'],
        prompt: 'PE-1 没有 VPN-B VRF，请设计一次给 VPN-A 追加 import RT 65000:2 的误导入实验；如何用 198.51.100.200/32 证明进入 VPN-A RIB、为何不用端到端 ping 作唯一证据、如何恢复。',
        hint: '导入资格 vs 最终 RIB 安装；RT 65000:2 匹配即可导入，本地 VPN-B VRF 不是前提。',
        explanation: '匹配 import RT 即可导入，不需要本地 VPN-B VRF；PE-1 没有 VPN-B VRF 不影响导入资格。198.51.100.200/32 通常安装，192.0.2.0/24 可能因本地静态更优而不安装；移除 RT 65000:2 后 .200/32 从 PE-1 VPN-A RIB 消失。不要承诺端到端 ping 成功。',
      },
    ],
    summary: [
      'VRF 提供转发表隔离，是相同私网前缀能共存的基础；PE-2 的 VPN-A 与 VPN-B 各保留一条 192.0.2.0/24。',
      'RD 让相同前缀在 VPNv4 控制面获得唯一标识，RT 决定路由被哪个 VRF 接收。',
      '外层标签由 LDP 或类似机制分发，内层标签标识 VRF，P 设备只处理外层。',
      '同前缀隔离要用 PE 两个 VRF 表、VPNv4 的 RD/RT/下一跳和同 VPN 正例共同证明；CE-A 的 192.0.2.0/24 是直连，ping 192.0.2.20 不进入 PE。',
      '匹配 import RT 即可导入，是否需要本地 VPN-B VRF 与导入资格无关；最终 RIB 安装受路由优先级/来源影响。',
      '会话 Established 不等于转发可用；LDP 断开可能只断标签面，排障要同时看路由、标签与回程。',
    ],
    misconceptions: [
      { wrong: '配置了 RD 就能实现租户隔离。', right: '隔离主要来自 VRF 路由表分离与 RT 导入导出控制，RD 只负责控制面唯一标识。' },
      { wrong: 'VPNv4 邻居 Up 就说明业务一定通。', right: '邻居状态只反映 BGP 会话，下一跳、标签路径、RT 匹配与回程都可能单独失败。' },
      { wrong: 'MPLS 标签提供加密保护。', right: '标签只用于转发定位，不提供加密或访问控制。' },
      { wrong: 'CE-A ping 192.0.2.20 失败就能证明 CE-A 与 CE-C 的同前缀被 VRF 隔离。', right: 'CE-A 的 192.0.2.0/24 是直连，访问 .20 会在本地 ARP，不进入 PE；应看 PE-2 两个 VRF 表、VPNv4 的 RD/RT/下一跳，并用 CE-A→CE-B 正例对照。' },
      { wrong: 'PE-1 没有 VPN-B VRF，所以 RT 65000:2 的路由不会进入 PE-1 VPN-A。', right: '匹配 import RT 即可进入 VPN-A 候选；本地是否存在 VPN-B VRF 不是导入前提，最终安装看路由优先级与来源。用 198.51.100.200/32 验证误导入与恢复。' },
      { wrong: '断开 LDP 后 VPNv4 BGP 邻居一定 Down。', right: '常见平台/本实验预期是 BGP 控制面仍可 Established，标签转发路径中断；要以 LSP、标签栈和业务转发分别判断。' },
    ],
    sources: [
      { title: 'RFC 4364 §4.3.1 路由分发与 Route Target', url: 'https://www.rfc-editor.org/rfc/rfc4364#section-4.3.1', note: 'VPNv4 路由分发与 RT 的导入导出语义。' },
      { title: 'RFC 4364 §4.3.6 VRF 导入导出与路由选择', url: 'https://www.rfc-editor.org/rfc/rfc4364#section-4.3.6', note: 'VRF 导入后的路由选择与安装边界。' },
      { title: 'RFC 4364 BGP/MPLS IP Virtual Private Networks', url: 'https://www.rfc-editor.org/rfc/rfc4364', note: 'L3VPN 的 VPNv4 与 RT 语义。' },
      { title: 'RFC 3031 Multiprotocol Label Switching Architecture', url: 'https://www.rfc-editor.org/rfc/rfc3031', note: '标签栈与标签交换基本模型。' },
      { title: 'RFC 4760 Multiprotocol Extensions for BGP-4', url: 'https://www.rfc-editor.org/rfc/rfc4760', note: 'MP-BGP 多协议地址族扩展。' },
      { title: '华为企业技术支持', url: 'https://info.support.huawei.com/', note: 'VRP 上 VRF、BGP 与 MPLS 配置入口。' },
      { title: 'EVE-NG How-To 文档', url: 'https://www.eve-ng.net/index.php/documentation/howtos/', note: '合法镜像准备与平台使用说明。' },
    ],

    publicationStatus: 'published',
  },
  {
    id: 'l4-ha-security',
    title: '双机热备与安全域：切换到底保住了什么',
    question: '主设备宕机后，业务为什么有时仍然断？',
    level: 'L4',
    minutes: 55,
    goals: [
      '用 ext-pc 203.0.113.3/29 → app-srv 192.0.2.20/24 的跨网段请求证明流量经过当前 Master 与 VIP 回程（回程可由外网 L2 直接到 .3，upstream .6 不必然出现），用 adm-pc .40 → app .20 的同网段对照说明该流量由内网 S5700 直接转发、core-sw 不必然经过。',
      '说明 VRRP 只迁移虚拟 IP 与虚拟 MAC，不迁移上游静态回程，也不迁移状态化会话。',
      '把故障 A（内口 G0/0/0 shutdown）与故障 B（外口 G0/0/1 shutdown 触发 track）分开执行，并解释顺序不可颠倒的原因。',
      '说明上游静态回程 203.0.113.1/203.0.113.2 不会自动跟随 VRRP，故障时必须手工删除 .1 让 .2 生效，恢复时再手工加回 .1，并检查正反路径。',
      '说明 track 只反映本设备接口状态，不检测上游路由器转发故障；上游整机故障时 track 不触发。',
      '区分 VRRP、上游回程与状态化会话同步；纯 AR 无状态转发，不能把旧 TCP 断开直接归因于“VRRP 未同步”。',
      '用控制面、数据面、业务面三层证据验证切换与恢复，不把 VRRP 状态或 ping VIP 成功当作业务恢复。',
    ],
    prerequisites: ['l2-loop-stp', 'l3-static-return'],
    topicIds: ['vrrp', 'ha', 'firewall', 'routing'],
    topologyId: 'topo-l4-ha',
    steps: [
      {
        id: 'ha-step-vrrp',
        title: 'VRRP 只移动虚拟网关',
        plainText: '内网主机只有一个默认网关 192.0.2.254。它不属于 fw-a 或 fw-b 的物理接口，而是 VRRP vrid 10 的虚拟 IP；虚拟 MAC 00-00-5E-00-01-0A 由当前 Master 持有并响应 ARP。fw-a 内口 192.0.2.1/24、优先级 120，fw-b 内口 192.0.2.2/24、优先级 100。注意：adm-pc .40 访问 app-srv .20 是同网段，包由内网 S5700 在同一 VLAN10 内直接二层转发，core-sw 不必然在该同网段路径上，也根本不经过 .254，因此同网段 ping 不能证明 VRRP 网关路径。外网侧 ext-pc .3、fw-a .1、fw-b .2、upstream .6 同在 203.0.113.0/29 L2：跨网段回程在 app→VIP→当前 Master 后，Master 外口可直接二层送到 ext-pc .3，upstream .6 不必然在回程路径；若 ext-pc 接受 ICMP Redirect，去程也可能从 .6 改为直发当前 Master 外口。',
        professionalText: 'VRRP 把一组路由器抽象成一个虚拟路由器：Master 持有虚拟 IP 并代理 ARP，Backup 监听通告。虚拟 MAC 固定为 00-00-5E-00-01-{VRID}，本课 VRID 10 即 00-00-5E-00-01-0A。本实验真正覆盖 VIP 的是跨网段路径：ext-pc 203.0.113.3/29 的目的 192.0.2.20/24 不同网段，ext-pc 先把包交给默认网关 203.0.113.6；upstream 按静态回程 192.0.2.0/24 via 203.0.113.1（或故障时 .2）送到当前 Master 的外口，Master 再从内口转给 app-srv。回程 app-srv 的默认网关是 VIP 192.0.2.254，包先到当前 Master，再由外口转发；由于当前 Master 的外口与 ext-pc .3 共享 203.0.113.0/29 外网 L2，回程可以直接二层送达 .3，upstream .6 不必然出现在回程路径。去程首包交给 .6 后，.6 若发现下一跳 .1/.2 与源 .3 同网段，可能向 ext-pc 发送 ICMP Redirect；ext-pc 接受时后续去程会改为直发当前 Master 外口。只有这条跨网段路径同时依赖当前 Master 的上行接口与 VIP 回程；adm-pc .40 → app .20 由内网 S5700 直接二层交换，core-sw 不必然在该路径上，仅作为不受网关切换影响的对照。',
        focusNodeIds: ['ext-pc', 'fw-a', 'fw-b', 'vrrp-gw', 'core-sw', 'app-srv', 'adm-pc'],
        focusEdgeIds: ['ha-inet-ext', 'ha-inet-fwa', 'ha-inet-fwb', 'ha-fwa-vrrp', 'ha-fwb-vrrp', 'ha-vrrp-core', 'ha-core-app', 'ha-core-adm'],
        evidenceText: 'display vrrp 看 State、Virtual IP 与 Master IP；display arp 看 192.0.2.254 对应 00-00-5e-00-01-0a；ext-pc 若为 Linux，用 ip route get 192.0.2.20 记录实际下一跳，再用 ping 与 traceroute 看跨网段路径；在 Master 上 display arp 与接口计数确认回程是否直接到 .3；adm-pc 上 ping 192.0.2.20，并用 ip neigh 与内网 S5700 的 display mac-address 确认同网段直接转发，core-sw 不必然在路径上。',
        directionHints: ['先用跨网段请求覆盖 VIP', '再用同网段对照排除网关', '最后用源端下一跳与 ARP 核对回程'],
      },
      {
        id: 'ha-step-preempt',
        title: '两个故障必须分开做',
        plainText: '故障 A 只 shutdown fw-a 的内口 G0/0/0，让 fw-b 接管内网 Master；恢复时必须先 undo shutdown，等 fw-a 在 30 秒抢占延迟后回到 Master，再恢复上游 .1 回程。故障 B 必须在故障 A 完全恢复、并且已确认 fw-a 为 Master 之后才做：shutdown fw-a 的外口 G0/0/1，track 把优先级从 120 降到 90，fw-b 以 100 在自身 30 秒抢占延迟后接管。内口仍 down 时验证 track，故障原因会混在一起，结论无效。',
        professionalText: 'vrrp vrid 10 priority 120 与 preempt-mode timer delay 30 共同决定归属。故障 A 中 fw-a 内口 Down 后无法正常发送 VRRP 通告，fw-b 在 Master_Down_Interval 后成为 Master；fw-a 内口恢复后以 120 高于 100，Backup 状态要等 30 秒抢占延迟才抢回。故障 B 中 fw-a 外口 Down，track interface GigabitEthernet0/0/1 reduced 30 把通告优先级降到 90；fw-b 看到更低优先级后，在自身 preempt delay 30 秒后抢占。顺序纪律：A 的内口故障会同时影响 VRRP 参与与内网转发，B 的外口故障只影响上行与 track，两者叠加时无法判断是接口、track 还是上游回程造成失败，所以 A 完全恢复并确认 fw-a Master 后才能做 B。',
        focusNodeIds: ['fw-a', 'fw-b', 'internet', 'ext-pc'],
        focusEdgeIds: ['ha-inet-fwa', 'ha-inet-fwb', 'ha-inet-ext', 'ha-fwa-vrrp', 'ha-fwb-vrrp'],
        evidenceText: 'display vrrp verbose 看 Priority、Preempt、Track 与 State；display interface brief 看 G0/0/0、G0/0/1 状态；每次故障只改一个接口，恢复并确认 fw-a Master 后再进入下一个故障。',
        directionHints: ['先做内口故障 A', 'A 恢复并确认 Master', '再做外口 track 故障 B'],
      },
      {
        id: 'ha-step-session',
        title: 'VRRP、上游回程、会话三者分清',
        plainText: 'VRRP 只移动 VIP 与虚拟 MAC；上游回程决定外部流量从哪台设备进入；状态化会话决定已有连接能否延续。本课用的 AR 是无状态转发，切换后旧 TCP 可能经过重传继续，也可能因路径或策略变化失败，因此不能因为 AR 上旧连接断了就写“VRRP 未同步 TCP”。真正的状态化会话保持需要独立平台，本课 guide-only。',
        professionalText: '状态化设备的热备通过独立心跳或同步通道复制会话表、NAT 映射与必要的应用层状态，并与 VRRP 解耦：VRRP 决定虚拟网关归属，同步决定已有连接能否延续。AR 路由器没有会话表，转发逐包进行；路径切换不会让 AR 主动清除连接，旧 TCP 是否存活取决于端点重传、路径可达性与策略。把“AR 上旧连接断开”归因于 VRRP 未同步是错误因果。EVE-NG 中合法安全设备镜像可以另做状态化实验，本课不伪造 hrp 命令或会话表。',
        focusNodeIds: ['fw-a', 'fw-b', 'vrrp-gw', 'core-sw'],
        focusEdgeIds: ['ha-session-sync', 'ha-fwa-vrrp', 'ha-fwb-vrrp'],
        evidenceText: '在纯 AR 环境只记录“无状态化会话同步能力”；平台支持时对比切换前后 display session table 的五元组数量与关键连接。AR 上用 ping、TCP 重建时间与路径证据说明边界，不把 ping 成功当作会话保留。',
        directionHints: ['先分清三套机制', '再看 AR 无状态', '最后看状态化平台'],
      },
      {
        id: 'ha-step-zone',
        title: '安全域与回程方向',
        plainText: '把接口放进安全域后，策略在域间匹配。切换前后 fw-a 与 fw-b 的接口到域映射、策略顺序必须一致；回程必须命中允许它返回的会话或策略。本实验不在 AR 上伪造状态化域间策略，只用 ACL 概念说明方向；真正的状态化安全域需要防火墙平台。上游回程决定外部请求进入哪台设备，VRRP 不会替你改这条回程。',
        professionalText: '安全域（如 Untrust/Trust）把接口分组，域间策略按源域、目的域、地址与服务匹配。状态化防火墙依赖会话表放行回程；非对称路径使请求与回程落在不同设备时，未同步的一侧看不到会话，表现为“去程到达、回程丢失”。主备设备的域绑定、策略顺序、NAT 与路由要作为同一份配置基线核对；双主时两台设备同时响应虚拟 MAC，会造成 ARP 抖动与会话分裂。纯 AR 不维护会话，ACL 逐包匹配，因此 AR 上“通”不能证明状态化防火墙也会放行回程。',
        focusNodeIds: ['internet', 'fw-a', 'fw-b', 'core-sw'],
        focusEdgeIds: ['ha-inet-fwa', 'ha-inet-fwb', 'ha-vrrp-core'],
        evidenceText: '切换后分别查看两台设备的策略/ACL 命中与丢包计数，确认回程经过当前 Master；出现非对称时用路由表、ARP 与接口计数定位。状态化平台另看会话表。',
        directionHints: ['先确认域绑定一致', '再看策略顺序', '最后看回程设备'],
      },
      {
        id: 'ha-step-neighbor',
        title: '上游静态回程不会自动跟随',
        plainText: 'upstream 的静态回程初始是 192.0.2.0/24 via 203.0.113.1 主、via 203.0.113.2 preference 70 备。上游共享 L2 上的静态 .1/.2 优先级不会因为 fw-a 端口 Down 自动撤回 .1，表现就是跨网段仍然失败；必须手工删除 .1 的路由让 .2 生效，恢复时手工加回 .1。不能写 via 192.0.2.254 当成功基线：没有到 192.0.2.0/24 的可递归路径时，VRP 不会安装这条静态路由，外部方向仍然断。切换后要同时看正反方向与路由下一跳。',
        professionalText: '路由与 VRRP 是两套控制面。VRRP 只迁移虚拟网关，不改变静态路由的下一跳；上游回程若仍指向故障设备的物理地址，外部请求会被送到无法转发的一侧。本实验的静态回程 via .1/.2 是上游 S5700 同网段内的两个真实下一跳，故障时通过删除主路由让备用生效，这是可跟做的手工联动；它不承诺自动跟随 VRRP。若写成 via 192.0.2.254，下一跳需要可解析，否则 VRP 不安装该路由，display ip routing-table 看不到它，不能作为成功基线。上游设备整机转发故障时，即使两条链路仍 Up，静态回程与 track 都不会自动修正，需要外部探测或人工切换。',
        focusNodeIds: ['fw-a', 'fw-b', 'internet', 'core-sw'],
        focusEdgeIds: ['ha-inet-fwa', 'ha-inet-fwb', 'ha-inet-ext', 'ha-vrrp-core'],
        evidenceText: 'display ip routing-table 192.0.2.0 核对优选下一跳是 .1 还是 .2；ext-pc 方向与 app-srv 方向分别测试；在 upstream 与 fw 上对照 ARP、接口计数与 VRRP Master。',
        directionHints: ['先看 VRRP 归属', '再看上游回程下一跳', '最后看正反双向'],
      },
      {
        id: 'ha-step-boundary',
        title: '控制面、数据面、业务面分开看',
        plainText: '判断切换是否真的保住业务，要同时给出三层证据：控制面看 VRRP 状态、track 与抢占；数据面看虚拟 MAC、ARP、路由下一跳与内外接口计数；业务面看一次真实的跨网段 HTTP/数据库请求与同网段对照。同网段 adm→app 由内网 S5700 直接二层转发，core-sw 不必然在路径上；跨网段回程经 VIP 到当前 Master 后，Master 外口与 ext-pc .3 同在外网 L2，可直接送达 .3，upstream .6 不必然在回程。只报“切换成功”或只 ping 通 VIP 不能说明连接连续。',
        professionalText: '控制面证据回答“谁应该转发”，数据面证据回答“包实际怎么走”，业务面证据回答“应用是否可用”。三者可能不一致：VRRP Master 正常但上游回程仍指向旧设备、VIP 可 ping 但策略拒绝新连接、同网段对照仍通但跨网段失败。路径要按实际转发记录：同网段 adm→app 可能只经内网 S5700；跨网段回程可能由当前 Master 外口直接送达 ext-pc .3，upstream .6 不一定出现。不要用拓扑位置推断，必须看源端实际下一跳、ARP、MAC 表与抓包。排障顺序是先控制面确认角色，再数据面确认路径与回程，最后用业务请求闭环；恢复后重复同一组证据，形成可对比的记录。纯 AR 环境不把会话表当作证据，状态化平台另测。',
        focusNodeIds: ['app-srv', 'db-srv', 'adm-pc', 'core-sw', 'ext-pc'],
        focusEdgeIds: ['ha-core-app', 'ha-core-db', 'ha-core-adm', 'ha-inet-ext'],
        evidenceText: '同时记录 display vrrp、display ip routing-table、display arp、接口计数与一次跨网段业务请求结果；ext-pc 用 ip route get 记录去程实际下一跳，Master 外口用 display arp 与接口计数核对回程是否直接到 .3；同网段 adm→app 用内网 S5700 display mac-address 对照；恢复抢占后重复测量。',
        directionHints: ['控制面先确认', '数据面按实际下一跳确认', '业务面最后确认'],
      },
    ],
    why: [
      {
        heading: '切换成功为什么业务仍断',
        paragraphs: [
          'VRRP 只保证虚拟网关 192.0.2.254 有人接管。跨网段请求能否恢复，还取决于上游静态回程是否指向当前 Master、请求与回程是否落在同一台设备、策略是否放行。',
          '同网段 adm-pc .40 → app .20 根本不经过 VIP，切换前后都应通；它只能作为对照，不能证明网关路径。真正覆盖 VIP 的是 ext-pc 203.0.113.3 → app 192.0.2.20 的跨网段请求。',
        ],
        bullets: ['VRRP 保护网关', '上游回程保护外部进入方向', '会话同步保护状态化连接'],
      },
      {
        heading: '两个故障为什么不能一起做',
        paragraphs: [
          '故障 A 是内口 G0/0/0 shutdown，直接破坏 fw-a 的 VRRP 参与和内网转发；故障 B 是外口 G0/0/1 shutdown，通过 track 降优先级。若内口仍 down 就做 track，失败可能来自内口、track 或上游回程，无法归因。',
          '正确顺序是 A 完全恢复并确认 fw-a 重新成为 Master，再单独做 B；每次只改一个变量，恢复后再进入下一项。',
        ],
        bullets: ['一次只注入一个故障', 'A 恢复确认 Master 后做 B', '上游回程单独核对'],
      },
      {
        heading: '双机不等于无单点',
        paragraphs: [
          '两台设备都健康，也可能共用内/外网 S5700、同一个上游 AR、一条会话同步链路、一台核心交换机或同一份错误的策略基线。',
          '判断冗余是否成立，要看故障域是否真的分离，而不是只看设备数量；分别断开共享组件并观察三层证据，才能确认。',
        ],
      },
    ],
    theory: [
      {
        heading: 'VRRP 的基本行为',
        paragraphs: [
          'VRRP 路由器组共享一个虚拟 IP 与虚拟 MAC，优先级最高的设备成为 Master 并响应 ARP；本课 VRID 10 对应虚拟 MAC 00-00-5E-00-01-0A。',
          'Master 按通告间隔发送 VRRP 报文，Backup 在 Master_Down_Interval 后接管。抢占与延迟决定原主恢复后的行为；优先级 255 只用于拥有该虚拟 IP 的地址所有者。',
        ],
        bullets: ['虚拟 IP 与虚拟 MAC 一起漂移', '优先级与抢占决定归属', '只覆盖网关这一跳'],
      },
      {
        heading: '同网段与跨网段是两条判据',
        paragraphs: [
          '192.0.2.0/24 内主机互访时，目的地址与源地址同网段，主机直接 ARP 目的主机，交换机按 MAC 二层转发，不经过默认网关。adm .40 → app .20 属于这一类。',
          'ext-pc 203.0.113.3/29 → app 192.0.2.20/24 是跨网段：去程首包交给网关 .6（或被 ICMP Redirect 后的当前 Master 外口），upstream 按静态回程 .1/.2 送到当前 Master 外口，再由内口转给 app；回程由 app 的网关 VIP .254 到当前 Master，之后可由外网 L2 直接送达 ext-pc .3，upstream .6 不必然在回程。只有这条跨网段路径能证明 VIP 与当前 Master 的作用。',
        ],
        bullets: ['同网段看二层转发', '跨网段看网关与回程', '同网段 ping 不能证明 VIP 路径'],
      },
      {
        heading: '状态化业务的 HA 边界',
        paragraphs: [
          '状态化防火墙需要同步会话表、NAT 表与应用层状态，备设备才能在接管后延续连接；同步通道与 VRRP 是两条独立机制。',
          '同步是异步的，切换瞬间可能存在尚未同步的最新会话，因此仍会有少量连接中断；同步链路本身也要冗余与监控。本课 AR 不具备这些能力。',
        ],
      },
    ],
    proTheory: [
      {
        heading: 'track 与上游故障检测的边界',
        paragraphs: [
          'vrrp vrid 10 track interface GigabitEthernet0/0/1 reduced 30 把接口状态映射为优先级：fw-a 从 120 降到 90，低于 fw-b 的 100。它检测的是本设备接口的物理/协议状态，不检测上游路由器是否在转发、路由是否可达。',
          '上游链路两端都 Up 但对端设备故障、上游路由黑洞或策略丢弃时，track 不会触发；这类场景需要 BFD、路由跟踪或外部探针，并明确由谁触发切换。不要声称 track 能覆盖所有上游故障，也不要伪造收敛毫秒。',
        ],
        bullets: ['接口状态不等于转发可用', '降级后必须低于 Backup 优先级', 'BFD/路由跟踪是另一层机制'],
      },
      {
        heading: '上游静态回程的手工切换与恢复',
        paragraphs: [
          '本实验把上游静态回程写成 192.0.2.0/24 via 203.0.113.1 主、via 203.0.113.2 preference 70 备。故障时 .1 不可用，手工删除 via .1 让 .2 生效；恢复时手工加回 .1。这是可跟做的显式操作，不是自动联动。',
          '若把下一跳写成 192.0.2.254，需要先有可解析的 192.0.2.0/24 路径；在纯静态环境里该路由不会安装，外部方向仍然断。本课把它作为失败现象，而不是成功基线。',
        ],
        bullets: ['静态回程不跟随 VRRP', '故障删 .1、恢复加 .1', 'via .254 不可安装是失败项'],
      },
      {
        heading: '同步通道与脑裂',
        paragraphs: [
          '会话同步通常走独立心跳或专用链路。同步链路中断时，两台设备可能都认为自己应为主，形成双主。',
          '双主会同时响应虚拟网关，导致 ARP 抖动与会话分裂；心跳链路本身需要冗余、监控与明确的故障处理策略。纯 AR 没有会话表，也没有此类同步。',
        ],
        bullets: ['心跳链路是独立故障域', '双主比单主更难排查', 'AR 无状态化同步'],
      },
      {
        heading: '可用性判据的分层',
        paragraphs: [
          '控制面可用看 VRRP 状态、track 状态、抢占结果与接口状态；数据面可用看虚拟 MAC、ARP、路由下一跳与接口计数；业务可用看跨网段请求成功率与同网段对照。',
          '只报“切换成功”或只 ping 通 VIP，无法说明业务是否真的连续；恢复后要重复同一组证据，确认不是偶然恢复。',
        ],
      },
    ],
    lab: {
      platform: 'eNSP',
      devices: [
        'AR 路由器 3 台：fw-a、fw-b 作为 VRRP 双机网关，upstream 作为外部上游与静态回程端',
        'S5700 交换机 2 台：内网 S5700 提供 192.0.2.0/24 共享 L2，外网 S5700 提供 203.0.113.0/29 共享 L2',
        '三层交换机 1 台：core-sw，Vlanif10 192.0.2.10/24，默认网关 192.0.2.254',
        'Linux 服务器 2 台：app-srv 192.0.2.20/24、db-srv 192.0.2.30/24',
        'PC 2 台：adm-pc 192.0.2.40/24；ext-pc 203.0.113.3/29（Linux 或 PC）',
      ],
      versions: '以合法取得且受支持的镜像版本为准',
      requirements: [
        '内网 S5700 端口表：G0/0/1 ↔ fw-a G0/0/0（192.0.2.1/24），G0/0/2 ↔ fw-b G0/0/0（192.0.2.2/24），G0/0/3 ↔ core-sw G0/0/24，G0/0/4 ↔ app-srv（192.0.2.20/24），G0/0/5 ↔ db-srv（192.0.2.30/24），G0/0/6 ↔ adm-pc（192.0.2.40/24）；全部同一 VLAN 10、同一 192.0.2.0/24，VIP 192.0.2.254。',
        '内网 S5700 的 G0/0/4 app 与 G0/0/6 adm 同处 VLAN10；adm .40 → app .20 由内网 S5700 在同一 VLAN 内二层直接转发，core-sw 不必然在该同网段路径上，不要用 core-sw 的位置推断同网段转发。',
        '外网 S5700 端口表：G0/0/1 ↔ fw-a G0/0/1（203.0.113.1/29），G0/0/2 ↔ fw-b G0/0/1（203.0.113.2/29），G0/0/3 ↔ upstream G0/0/1（203.0.113.6/29），G0/0/4 ↔ ext-pc（203.0.113.3/29）；全部同一 VLAN 20、同一 203.0.113.0/29。',
        'ext-pc .3 与 fw-a .1、fw-b .2、upstream .6 同处外网 203.0.113.0/29 L2。app→VIP→当前 Master 的回程可以从 Master 外口直接二层送到 ext-pc .3，upstream .6 不必然在回程路径；去程首包默认交给 .6，若 ext-pc 接受上游发出的 ICMP Redirect，后续可能改为直发当前 Master 外口。路径判断以源端实际下一跳与 ext-pc 抓包为准。',
        '两台 S5700 是共享 L2，不是 fw-a 与 fw-b 之间的直连；fw-a/fw-b 的内外口分别接入各自共享二层，VIP 不是物理设备。',
        '两台 AR 配置同一 VRRP 组 vrid 10、虚拟 IP 192.0.2.254；fw-a 优先级 120、fw-b 优先级 100，两者都配置 preempt-mode timer delay 30；fw-a 配置 track interface GigabitEthernet0/0/1 reduced 30。',
        'fw-a 与 fw-b 的默认路由均为 0.0.0.0/0 → 203.0.113.6；track 只反映本设备 G0/0/1 状态，不检测 upstream 整机转发故障。',
        'upstream 静态回程初始为 192.0.2.0/24 via 203.0.113.1 主、via 203.0.113.2 preference 70 备；故障时手工删除 via .1 让 .2 生效，恢复时手工加回 .1。',
        '不要使用 192.0.2.0/24 via 192.0.2.254 作为成功基线：没有可解析路径时 VRP 不安装该静态路由，display ip routing-table 看不到它。',
        '实验若需要稳定覆盖 .6 的去程，可用独立外部测试网段（ext-pc 不与该 /29 共享 L2），或在 ext-pc 上关闭/忽略 ICMP Redirect（例如 Linux sysctl net.ipv4.conf.all.accept_redirects=0 与 net.ipv4.conf.default.accept_redirects=0），并用 ip route get 记录源端实际下一跳；回程由外网 L2 直接到 .3 是正常转发，不写成 upstream 故障。',
        '保持手工上游 .1/.2 证据：删除 via .1 让 .2 生效、恢复时加回 .1；正向看源端下一跳，反向看当前 Master 外口 ARP、接口计数与 ext-pc 收包，不能因为回程不经过 .6 就否定手工切换证据。',
        'eNSP 的 AR 路由器不提供 HRP 或状态化会话同步，本实验只验证无状态转发、VRRP 与上游回程；EVE-NG 合法安全设备镜像的状态化同步作为另测，不在本实验伪造 hrp 命令或会话表。',
        '所有地址为合成实验地址，不对应任何真实网络；app/db/adm 的默认网关统一为 192.0.2.254，ext-pc 默认网关为 203.0.113.6。',
      ],
      addressing: [
        'internet/upstream · G0/0/1 · 203.0.113.6/29 · 外网 S5700 VLAN20，网段 203.0.113.0/29',
        'ext-pc · 203.0.113.3/29 · GW 203.0.113.6 · 外网 S5700 G0/0/4',
        'fw-a · G0/0/1 · 203.0.113.1/29 · 外网 S5700 G0/0/1',
        'fw-a · G0/0/0 · 192.0.2.1/24 · 内网 S5700 G0/0/1，VRRP 成员',
        'fw-b · G0/0/1 · 203.0.113.2/29 · 外网 S5700 G0/0/2',
        'fw-b · G0/0/0 · 192.0.2.2/24 · 内网 S5700 G0/0/2，VRRP 成员',
        'VRRP · vrid 10 · 虚拟 IP 192.0.2.254/24 · 虚拟 MAC 00-00-5E-00-01-0A，非物理设备',
        'core-sw · Vlanif10 · 192.0.2.10/24 · 默认路由 192.0.2.254；G0/0/24 接内网 S5700 G0/0/3',
        'app-srv · 192.0.2.20/24 · GW 192.0.2.254 · 内网 S5700 G0/0/4',
        'db-srv · 192.0.2.30/24 · GW 192.0.2.254 · 内网 S5700 G0/0/5',
        'adm-pc · 192.0.2.40/24 · GW 192.0.2.254 · 内网 S5700 G0/0/6',
        '上游静态回程（初始）· 192.0.2.0/24 via 203.0.113.1 主、via 203.0.113.2 preference 70 备',
        '正向路径 · ext-pc .3 → app .20 · 默认下一跳 203.0.113.6；若接受 ICMP Redirect 或改用独立外部测试段，实际下一跳以 ip route get 为准',
        '回程路径 · app .20 → VIP .254 → 当前 Master → ext-pc .3 · Master 外口与 .3 同在外网 L2，可直接送达，upstream .6 不必然在回程',
        '同网段路径 · adm .40 → app .20 · 内网 S5700 VLAN10 二层直接转发，core-sw 不必然经过',
        '故障切换 · 删除 via 203.0.113.1，使 via 203.0.113.2 生效；恢复时加回 via 203.0.113.1',
      ],
      tasks: [
        {
          title: '建立基线并区分同网段/跨网段',
          steps: [
            '按地址表配置内网 S5700、外网 S5700、core-sw、fw-a、fw-b、upstream、app-srv、db-srv、adm-pc 与 ext-pc。',
            '在 fw-a 与 fw-b 上 display vrrp verbose，确认 fw-a 为 Master、优先级 120，fw-b 为 Backup、优先级 100，两者 preempt delay 均为 30。',
            '在 core-sw 与 adm-pc 上 display arp，确认 192.0.2.254 对应虚拟 MAC 00-00-5e-00-01-0a。',
            '在 upstream 上 display ip routing-table 192.0.2.0，确认优选下一跳为 203.0.113.1、备用 via 203.0.113.2 preference 70。',
            '从 adm-pc ping 192.0.2.20，记录同网段对照；在内网 S5700 上 display mac-address 确认 app 的 MAC 出端口，说明该流量由内网 S5700 直接二层转发，core-sw 不必然在路径上。',
            '从 ext-pc ping 192.0.2.20，记录跨网段正例；在 ext-pc 上（Linux）执行 ip route get 192.0.2.20，记录实际下一跳是 .6 还是当前 Master 外口。',
            '若 ext-pc 接受 ICMP Redirect 导致下一跳变化，记录原现象；需要稳定覆盖 .6 时，改用独立外部测试段或关闭/忽略 ICMP Redirect 后重测。',
            '在当前 Master 外口 display arp 与 display interface 计数，在 ext-pc 抓包确认回程是否直接到 .3；不要假设回程必经 upstream .6。',
          ],
          observe: '同网段 adm→app 由内网 S5700 直接二层转发，core-sw 不必然在路径上；跨网段 ext→app 去程首包经 .6（或 Redirect 后的实际下一跳）、upstream 回程 .1/.2、当前 Master 外口/内口到 app；回程经 VIP .254 到当前 Master 后可直接外网 L2 到 ext-pc .3，upstream .6 不必然出现。只有跨网段路径覆盖 VIP。',
        },
        {
          title: '故障 A：shutdown fw-a 内口 G0/0/0',
          steps: [
            '确认 fw-a 为 Master、upstream 回程优选 .1。',
            '在 fw-a 上 interface GigabitEthernet0/0/0 后执行 shutdown。',
            '等待 fw-b 变为 Master；在 fw-b 上 display vrrp 确认 State，在 core-sw 上观察虚拟 MAC 是否更新。',
            '从 adm-pc ping 192.0.2.20，确认同网段对照仍通；从 ext-pc ping 192.0.2.20，确认跨网段失败。',
            '在 upstream 上删除 via 203.0.113.1 的静态回程，使 via 203.0.113.2 preference 70 生效，再确认 display ip routing-table 192.0.2.0 优选 .2。',
            '从 ext-pc ping 192.0.2.20，确认跨网段恢复；检查请求经 fw-b 外口进入、回程经 VIP .254（当前 Master fw-b）返回。',
          ],
          observe: '故障 A 只证明内口故障导致 fw-b 接管；跨网段失败的直接原因是 upstream 回程仍指向 .1。只有手工切到 .2 后跨网段才恢复；同网段对照始终通，不能用来证明 VIP。',
        },
        {
          title: '故障 A 恢复：内口、抢占与上游 .1',
          steps: [
            '在 fw-a 上 interface GigabitEthernet0/0/0 后执行 undo shutdown。',
            '等待约 30 秒抢占延迟，在 fw-a 与 fw-b 上 display vrrp，确认 fw-a 回到 Master、fw-b 回到 Backup。',
            '此时 upstream 仍优选 .2，说明去程可能经 fw-b、回程经 VIP 到 fw-a，出现非对称路径；记录而不是直接宣布业务恢复。',
            '在 upstream 上重新加回 192.0.2.0/24 via 203.0.113.1，display ip routing-table 192.0.2.0 确认优选 .1。',
            '从 ext-pc ping 与 curl 192.0.2.20，并从 app-srv 反向测试到 203.0.113.3；在 ext-pc 上 ip route get 192.0.2.20，在当前 Master 外口 display arp 与接口计数，记录正反路径及 .6 是否出现。',
          ],
          observe: 'A 的恢复必须同时完成内口 undo、30 秒抢占确认和上游 .1 回程恢复；只看到 fw-a Master 就宣布恢复，会漏掉上游方向仍指向 .2 的非对称窗口。',
        },
        {
          title: '故障 B：shutdown fw-a 外口 G0/0/1 触发 track',
          steps: [
            '确认故障 A 已完全恢复：fw-a 为 Master、upstream 优选 .1、同网段与跨网段都通。',
            '在 fw-a 上 interface GigabitEthernet0/0/1 后执行 shutdown。',
            'display vrrp verbose 观察 fw-a 优先级 120→90、Track Down；等待 fw-b 在自身 30 秒抢占延迟后以 100 成为 Master。',
            '从 adm-pc ping 192.0.2.20，确认同网段对照仍通；从 ext-pc ping 192.0.2.20，确认跨网段失败。',
            '在 upstream 上删除 via 203.0.113.1，使 via .2 生效；再次从 ext-pc 测试跨网段恢复。',
          ],
          observe: '故障 B 中 track 只把本设备接口状态映射为优先级；跨网段仍失败的原因与 A 相同：上游回程还指向 .1。手工切到 .2 后才恢复。',
        },
        {
          title: '故障 B 恢复：外口、抢占与上游 .1',
          steps: [
            '在 fw-a 上 interface GigabitEthernet0/0/1 后执行 undo shutdown，确认 track 恢复、优先级回到 120。',
            '等待约 30 秒抢占延迟，确认 fw-a 重新成为 Master。',
            '在 upstream 上重新加回 via 203.0.113.1，确认 display ip routing-table 192.0.2.0 优选 .1。',
            '从 ext-pc 测试到 app-srv，并从 app-srv 测试到 ext-pc，确认双向通。',
            '记录控制面、数据面、业务面证据，确认恢复不是偶然。',
          ],
          observe: '恢复同样需要外口 undo、30 秒抢占与上游 .1 回程三步；任何一步缺失都会留下失败或非对称窗口。',
        },
        {
          title: '状态化会话边界（guide-only）',
          steps: [
            '在 eNSP 的 AR 上确认没有 HRP/状态化会话同步命令，记录“本平台只验证无状态转发与 VRRP”。',
            '用一条 TCP 连接观察故障 A/B 前后连接是否靠重传继续；记录结果并说明 AR 无状态。',
            '若具备 EVE-NG 与合法安全设备镜像，另建状态化同步实验，对比切换前后的会话表与 NAT 映射。',
            '不把 VRRP 优先级变化、虚拟 MAC 漂移或 AR 上的旧连接表现写成会话同步证据。',
          ],
          observe: '纯 AR 没有会话表，旧 TCP 可能重传继续，不能因为旧连接断了就写“VRRP 未同步”；状态化保持需要另一平台单独验证。',
        },
      ],
      commands: [
        {
          title: '内网 S5700 配置：VLAN10 与共享二层端口（VRP）',
          language: 'text',
          code: `system-view
sysname INNER-SW
vlan 10
 quit
interface GigabitEthernet0/0/1
 port link-type access
 port default vlan 10
 quit
interface GigabitEthernet0/0/2
 port link-type access
 port default vlan 10
 quit
interface GigabitEthernet0/0/3
 port link-type access
 port default vlan 10
 quit
interface GigabitEthernet0/0/4
 port link-type access
 port default vlan 10
 quit
interface GigabitEthernet0/0/5
 port link-type access
 port default vlan 10
 quit
interface GigabitEthernet0/0/6
 port link-type access
 port default vlan 10
 quit
display vlan`,
        },
        {
          title: '外网 S5700 配置：VLAN20 与共享二层端口（VRP）',
          language: 'text',
          code: `system-view
sysname OUTER-SW
vlan 20
 quit
interface GigabitEthernet0/0/1
 port link-type access
 port default vlan 20
 quit
interface GigabitEthernet0/0/2
 port link-type access
 port default vlan 20
 quit
interface GigabitEthernet0/0/3
 port link-type access
 port default vlan 20
 quit
interface GigabitEthernet0/0/4
 port link-type access
 port default vlan 20
 quit
display vlan`,
        },
        {
          title: 'core-sw 配置：Vlanif10、上行端口与默认网关（S5700/VRP）',
          language: 'text',
          code: `system-view
sysname CORE-SW
vlan 10
 quit
interface Vlanif10
 ip address 192.0.2.10 255.255.255.0
 quit
interface GigabitEthernet0/0/24
 port link-type access
 port default vlan 10
 quit
ip route-static 0.0.0.0 0.0.0.0 192.0.2.254
display ip routing-table`,
        },
        {
          title: 'fw-a 完整配置：双接口、VRRP vrid 10、抢占延迟、track 与默认路由（VRP）',
          language: 'text',
          code: `system-view
sysname FW-A
interface GigabitEthernet0/0/0
 ip address 192.0.2.1 255.255.255.0
 vrrp vrid 10 virtual-ip 192.0.2.254
 vrrp vrid 10 priority 120
 vrrp vrid 10 preempt-mode timer delay 30
 vrrp vrid 10 track interface GigabitEthernet0/0/1 reduced 30
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.1 255.255.255.248
 quit
ip route-static 0.0.0.0 0.0.0.0 203.0.113.6
display vrrp verbose`,
        },
        {
          title: 'fw-b 完整配置：双接口、VRRP vrid 10、抢占延迟、track 与默认路由（VRP）',
          language: 'text',
          code: `system-view
sysname FW-B
interface GigabitEthernet0/0/0
 ip address 192.0.2.2 255.255.255.0
 vrrp vrid 10 virtual-ip 192.0.2.254
 vrrp vrid 10 priority 100
 vrrp vrid 10 preempt-mode timer delay 30
 vrrp vrid 10 track interface GigabitEthernet0/0/1 reduced 30
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.2 255.255.255.248
 quit
ip route-static 0.0.0.0 0.0.0.0 203.0.113.6
display vrrp verbose`,
        },
        {
          title: 'upstream 完整配置：外网接口、主备静态回程与手工切换（VRP）',
          language: 'text',
          code: `system-view
sysname UPSTREAM
interface GigabitEthernet0/0/1
 ip address 203.0.113.6 255.255.255.248
 quit
ip route-static 192.0.2.0 255.255.255.0 203.0.113.1
ip route-static 192.0.2.0 255.255.255.0 203.0.113.2 preference 70
display ip routing-table 192.0.2.0`,
        },
        {
          title: 'ext-pc Linux 配置与跨网段测试（bash）',
          language: 'bash',
          code: `sudo ip link set eth0 up
sudo ip addr add 203.0.113.3/29 dev eth0
sudo ip route add default via 203.0.113.6
ip addr show eth0
ip route show
ping -c 4 192.0.2.20
traceroute 192.0.2.20`,
        },
        {
          title: '测试 A/B 的 shutdown、undo 与上游回程切换（VRP）',
          language: 'text',
          code: `system-view
sysname FW-A
interface GigabitEthernet0/0/0
shutdown
quit
display vrrp verbose
interface GigabitEthernet0/0/0
undo shutdown
quit
display vrrp verbose
interface GigabitEthernet0/0/1
shutdown
quit
display vrrp verbose
interface GigabitEthernet0/0/1
undo shutdown
quit
display vrrp verbose
sysname UPSTREAM
undo ip route-static 192.0.2.0 255.255.255.0 203.0.113.1
display ip routing-table 192.0.2.0
ip route-static 192.0.2.0 255.255.255.0 203.0.113.1
display ip routing-table 192.0.2.0`,
        },
      ],
      verification: [
        '基线：fw-a 为 Master、优先级 120，fw-b 为 Backup、优先级 100，两者 preempt delay 30；192.0.2.254 对应虚拟 MAC 00-00-5e-00-01-0a。',
        '同网段对照：adm-pc .40 → app .20 由内网 S5700 VLAN10 二层直接转发，core-sw 不必然在路径上，切换前后保持可用，不经过 VIP。',
        '跨网段正例：ext-pc .3 → app .20 去程首包经 upstream .6（或 ICMP Redirect 后的实际下一跳）、upstream 静态回程 .1/.2 与当前 Master 成功；回程经 app 网关 VIP .254，并由当前 Master 外口经外网 L2 直接送达 ext-pc .3，upstream .6 不必然出现在回程。',
        '路径证据：ext-pc 用 ip route get 192.0.2.20 记录正向实际下一跳；当前 Master 外口用 display arp 与接口计数、ext-pc 抓包记录反向是否直达 .3；内网 S5700 用 display mac-address 记录 adm→app 的同网段出端口。',
        '故障 A：shutdown fw-a G0/0/0 后 fw-b 成为 Master，同网段对照仍通，跨网段失败；上游删除 .1、改用 .2 后跨网段恢复。',
        '故障 A 恢复：undo shutdown G0/0/0，等 30 秒抢占确认 fw-a Master；恢复上游 .1 后双向验证，记录恢复前的非对称窗口。',
        '故障 B：在 A 完全恢复后 shutdown fw-a G0/0/1，优先级 120→90、Track Down，fw-b 在 30 秒抢占延迟后成为 Master；同网段对照仍通，跨网段失败，手工改用 .2 后恢复。',
        '故障 B 恢复：undo shutdown G0/0/1，等 30 秒抢占确认 fw-a Master，恢复上游 .1 后双向验证。',
        '上游正反路径：display ip routing-table 192.0.2.0 的主备下一跳、ext-pc→app 与 app→ext-pc 两个方向都要检查，不只看 VRRP 公告。',
        '控制面、数据面、业务面证据分别记录；不把 VRRP 状态、ping VIP 或同网段 ping 单独当作业务连续。',
        '不声称本实验已在真实 eNSP 执行；状态化会话同步未验证，属 guide-only。',
      ],
      expected: [
        '同网段 adm→app 始终可用，因为它不经过 VIP；这条对照不能证明 VRRP 网关路径。',
        '跨网段 ext→app 在故障 A/B 未切换上游回程时失败；VRRP Master 变化本身不会让 upstream 回程自动改向。',
        '手工删除上游 via .1、改用 via .2 后跨网段恢复；恢复 .1 后正反路径一致。',
        'track 只在 fw-a 外口状态变化时降级；上游设备整机故障而接口仍 Up 时不会触发。',
        '纯 AR 无状态转发，旧 TCP 可能重传继续，不能把旧连接断开直接归因于 VRRP 未同步。',
        '状态化防火墙的会话保持未在本实验验证；VIP 可 ping 不等于旧会话保留。',
      ],
      faults: [
        '只看到 fw-b Master 就宣布外网业务恢复，不检查 upstream 回程仍指向 .1，跨网段实际失败。',
        '故障 A 内口仍 down 时去做故障 B 的 track，失败原因混杂，无法归因。',
        '把同网段 adm→app ping 当作经过 VIP 的证据，忽略它由内网 S5700 二层直接转发、core-sw 不必然在路径上。',
        '在上游写入 192.0.2.0/24 via 192.0.2.254 且无可解析路径，静态路由不安装，外部方向仍断。',
        '把 ping 通 VIP 当作状态化旧会话保留的证据，或把 AR 旧 TCP 断开直接归因于“VRRP 未同步”。',
      ],
      recovery: [
        '恢复顺序：先 undo shutdown 故障接口，等 30 秒抢占确认 fw-a Master，再加回 upstream via .1，最后双向验证。',
        '上游回程恢复后执行 display ip routing-table 192.0.2.0，确认优选 .1 且 .2 为备份；ext-pc 与 app-srv 两个方向都测试。',
        '把上游回程写法改为 via .1/.2，删除 via .254 的错误基线；确认 display ip routing-table 能看到并安装静态路由。',
        '恢复后重复控制面、数据面、业务面证据，确认不是偶然恢复；状态化平台另测会话表。',
      ],
      status: 'guide-only',
      statusNote: '2026-11-29 V0.4 P2 路径证据修正；仍为 guide-only，尚未在 eNSP/EVE-NG 实机执行；状态化会话同步需另用合法镜像平台验证。',
      sources: [
        { title: 'RFC 5798 Virtual Router Redundancy Protocol Version 3', url: 'https://www.rfc-editor.org/rfc/rfc5798', note: 'VRRP 状态机、优先级、抢占与虚拟 MAC。' },
        { title: 'RFC 826 An Ethernet Address Resolution Protocol', url: 'https://www.rfc-editor.org/rfc/rfc826', note: '虚拟网关的 ARP 行为基础。' },
        { title: '华为企业技术支持', url: 'https://info.support.huawei.com/', note: 'VRRP、track 与静态路由配置入口。' },
        { title: 'EVE-NG How-To 文档', url: 'https://www.eve-ng.net/index.php/documentation/howtos/', note: '安全设备镜像的合法准备方式。' },
      ],
    },
    challenges: [
      {
        id: 'ha-choice-tcp',
        kind: 'choice',
        reviewStepIds: ['ha-step-session', 'ha-step-neighbor'],
        prompt: '切换后 VIP 192.0.2.254 可 ping，一条已有 TCP 断开，但重新发起的新 TCP 可以建立。按本课证据，正确判断是什么？',
        hint: 'VIP 可达只说明虚拟网关有人响应；旧连接、新连接与路径要分开看。',
        options: [
          { id: 'a', label: 'VIP 与虚拟 MAC 没有漂移，旧连接断开与网关无关', explanation: '若完全未漂移，新连接也可能继续走原设备；但题目只说新连接可建，不能据此排除漂移与路径变化。' },
          { id: 'b', label: '检查旧连接路径、当前 Master、上游回程、策略与会话表，再用新连接验证；纯 AR 不能证明会话同步', correct: true, explanation: 'VIP 可达只证明网关有人响应。旧 TCP 断而新 TCP 可建，需要分别核对旧连接经过的设备与路径、当前 Master、上游回程、策略/ACL 与会话表；纯 AR 无状态，旧连接可能重传继续，不能仅凭“VRRP 未同步”归因。' },
          { id: 'c', label: '一定是 VRRP 没有同步 TCP 会话，直接归因 VRRP', explanation: 'VRRP 不负责会话同步；纯 AR 也没有会话表。旧连接断可能是路径、回程或策略变化，需证据区分。' },
          { id: 'd', label: 'ping 通 VIP 就说明所有旧连接都应保留', explanation: 'ping 只验证 ICMP 可达，不能证明 TCP 五元组、NAT 映射或策略状态仍存在。' },
        ],
        explanation: '正确顺序是先查旧连接路径、当前 Master、上游回程、策略/ACL 与会话表，再用新连接与路径对照验证。纯 AR 无状态，不能证明会话同步；状态化会话保持需另用合法防火墙平台验证。',
      },
      {
        id: 'ha-open-single-point',
        kind: 'open',
        reviewStepIds: ['ha-step-preempt', 'ha-step-boundary'],
        prompt: '设计一份 HA 验证单：必须包含同网段对照、跨网段经过 VIP、内口故障与 track 故障分开、上游手工切换/恢复，以及状态化防火墙另测。给出步骤、证据和恢复判据。',
        hint: '从 adm .40→app .20 对照、ext .3→app .20 正例、故障 A 内口、故障 B track、upstream .1/.2 与状态化平台六个方向组织。',
        explanation: '验证单应先用 adm-pc .40 → app .20 建立同网段对照，再用 ext-pc .3 → app .20 覆盖 VIP 回程；故障 A 只 shutdown fw-a G0/0/0，恢复并确认 fw-a Master 后再做故障 B 的 G0/0/1 track；每次故障都手工删除上游 via .1 让 .2 生效，恢复时加回 .1，并检查正反路径；状态化会话同步另用合法防火墙平台验证。判据同时包含控制面、数据面、业务面证据。',
      },
    ],
    summary: [
      'VRRP vrid 10 用虚拟 IP 192.0.2.254 与虚拟 MAC 00-00-5E-00-01-0A 承担默认网关，Master 由优先级决定。',
      '同网段 adm→app 由内网 S5700 直接二层转发，core-sw 不必然在路径上，不经过 VIP，只能作对照；跨网段 ext→app 才覆盖当前 Master 与 VIP 回程。',
      'ext-pc .3 与 fw-a .1、fw-b .2、upstream .6 同处 203.0.113.0/29 L2：回程可由当前 Master 外口直接到 .3，.6 不必然在回程；去程可能受 ICMP Redirect 影响，以源端实际下一跳为准。',
      '故障 A（内口 G0/0/0）与故障 B（外口 G0/0/1 track）必须分开，A 恢复并确认 fw-a Master 后才做 B。',
      '上游静态回程不会自动跟随 VRRP；故障时手工删 .1 用 .2，恢复时加回 .1，并检查正反路径。',
      'track 只反映本设备接口状态，不检测上游路由器转发故障；上游整机故障需要 BFD/探测或人工切换。',
      'AR 无状态转发，不能把旧 TCP 断开直接归因于 VRRP 未同步；状态化会话保持需另用合法平台。',
      '判断切换效果要同时给出控制面、数据面与业务面证据，恢复后重复测量。',
    ],
    misconceptions: [
      { wrong: 'adm-pc 能 ping 通 app-srv，说明已经经过 VIP 192.0.2.254。', right: '两者同属 192.0.2.0/24，包由内网 S5700 在同一 VLAN 内二层直接转发，core-sw 不必然在路径上，也不经过网关；必须用 ext-pc 203.0.113.3 跨网段访问 app .20 才能覆盖 VIP。' },
      { wrong: 'ext-pc 的默认网关是 203.0.113.6，所以去程和回程都一定经过 upstream .6。', right: 'ext-pc .3、fw-a .1、fw-b .2 与 upstream .6 同处 203.0.113.0/29 L2；去程首包交给 .6，但可能被 ICMP Redirect 改为直发当前 Master 外口；回程由当前 Master 外口可直接二层到 .3，.6 不必然在回程。以 ip route get、ARP 与抓包为准。' },
      { wrong: 'VRRP 切换成功，外网业务就一定恢复。', right: 'VRRP 只移动 VIP/MAC；上游静态回程仍可能指向故障设备的物理地址，必须手工切换并验证正反路径。' },
      { wrong: '开了 track 就能发现上游任何故障。', right: 'track 只跟踪本设备接口物理/协议状态；上游整机转发故障、路由黑洞需要 BFD/路由跟踪或外部探针。' },
      { wrong: 'AR 没有会话同步，所以切换后 TCP 一定断。', right: 'AR 是无状态转发，旧 TCP 可能靠重传继续；是否断开取决于端点、路径与策略，不能一概而论。' },
      { wrong: 'ping 通 VIP 就证明旧 TCP 会话被保留。', right: 'ping 只验证 ICMP 可达；旧连接是否延续要看路径、当前 Master、策略与会话表，状态化平台需单独验证。' },
      { wrong: '上游静态回程会自动跟随 VRRP 改下一跳。', right: '静态路由与 VRRP 是两套控制面；本实验必须手工删除 via .1 让 .2 生效，恢复时手工加回 .1。' },
    ],
    sources: [
      { title: 'RFC 5798 Virtual Router Redundancy Protocol Version 3', url: 'https://www.rfc-editor.org/rfc/rfc5798', note: 'VRRP 状态机、优先级、抢占与虚拟 MAC 格式。' },
      { title: 'RFC 826 An Ethernet Address Resolution Protocol', url: 'https://www.rfc-editor.org/rfc/rfc826', note: '虚拟网关的 ARP 行为基础。' },
      { title: '华为企业技术支持', url: 'https://info.support.huawei.com/', note: 'VRRP、track 与静态路由配置入口。' },
      { title: 'EVE-NG How-To 文档', url: 'https://www.eve-ng.net/index.php/documentation/howtos/', note: '安全设备镜像的合法准备方式。' },
    ],
    publicationStatus: 'published',
  },
  {
    id: 'l5-zero-trust',
    title: '统一认证与零信任：登录成功不等于资源可用',
    question: '账号登录成功，为什么访问资源仍被拒绝？',
    level: 'L5',
    minutes: 55,
    goals: [
      '区分认证、授权与策略决策三个阶段。',
      '说明设备状态与上下文如何影响资源访问。',
      '解释 RADIUS 认证与零信任策略的边界。',
      '用五段日志证据定位一次授权失败。',
    ],
    prerequisites: ['l2-vlan-trunk', 'l4-ha-security'],
    topicIds: ['zero-trust', 'radius', 'iam', 'access-control'],
    topologyId: 'topo-l5-trust',
    steps: [
      {
        id: 'trust-step-authn',
        title: '认证只回答你是谁',
        plainText: '用户输入账号密码，认证服务核对后返回成功。这只证明凭据匹配，不代表这个用户能访问任何具体资源。',
        professionalText: '认证建立主体身份，常见协议包括 RADIUS、OAuth 2.0 与 SAML。认证结果通常是一个身份断言或令牌，不直接携带资源权限。',
        focusNodeIds: ['user-pc', 'access-gw', 'idp'],
        focusEdgeIds: ['trust-user-gw', 'trust-gw-idp'],
        evidenceText: '在 IdP 日志中确认认证成功事件与主体标识，在网关上确认收到认证结果。',
        directionHints: ['先看用户到网关', '再看网关到 IdP'],
      },
      {
        id: 'trust-step-context',
        title: '设备状态与上下文',
        plainText: '同一账号在不同设备上访问，结果可能不同。设备是否受管、补丁是否达标、接入位置是否可信，都会进入策略判断。',
        professionalText: '零信任策略通常结合主体、设备、资源与环境上下文。设备状态由端点代理或准入系统提供，缺失状态时策略往往默认拒绝。',
        focusNodeIds: ['user-pc', 'access-gw', 'policy'],
        focusEdgeIds: ['trust-user-gw', 'trust-gw-policy'],
        evidenceText: '在策略引擎中查看本次请求携带的设备属性，确认是否缺少受管标记或健康状态。',
        directionHints: ['看设备属性是否存在', '看属性值是否满足策略'],
      },
      {
        id: 'trust-step-policy',
        title: '策略决策与最小权限',
        plainText: '策略引擎根据身份、设备与资源计算允许或拒绝。即使认证成功，策略也可能因为条件不满足而拒绝。',
        professionalText: '策略决策与策略执行分离，决策点输出允许、拒绝或附加条件，执行点负责落实。最小权限要求默认拒绝，仅放行明确需要的资源。',
        focusNodeIds: ['policy', 'app', 'resource'],
        focusEdgeIds: ['trust-policy-app', 'trust-app-res'],
        evidenceText: '查看策略命中规则与决策原因，确认拒绝来自哪一条条件。',
        directionHints: ['先看命中哪条规则', '再看拒绝原因字段'],
      },
      {
        id: 'trust-step-token',
        title: '会话令牌承载了什么',
        plainText: '登录后拿到的令牌通常只说明身份与有效期，不自动包含所有资源权限。令牌过期或受众不匹配同样会导致拒绝。',
        professionalText: '令牌包含签发者、主体、受众、有效期与签名。资源侧会校验签名、受众与时效，再结合本地策略决定是否放行。',
        focusNodeIds: ['access-gw', 'idp', 'app'],
        focusEdgeIds: ['trust-gw-idp', 'trust-policy-app'],
        evidenceText: '解码令牌头部与声明，核对签发者、受众与过期时间是否与资源要求一致。',
        directionHints: ['看签发者与受众', '看有效期是否已过'],
      },
      {
        id: 'trust-step-audit',
        title: '审计把五段证据串起来',
        plainText: '用户、网关、IdP、策略与应用各自产生日志。只有按同一请求标识关联，才能判断拒绝发生在哪一段。',
        professionalText: '审计日志应包含时间、主体、设备、资源、决策与请求标识。时间同步与统一标识是关联分析的前提。',
        focusNodeIds: ['audit', 'app', 'policy'],
        focusEdgeIds: ['trust-audit', 'trust-policy-app'],
        evidenceText: '用请求标识在五个日志源中检索同一条访问，确认各段结论是否一致。',
        directionHints: ['按请求标识关联', '按时间顺序排列'],
      },
      {
        id: 'trust-step-boundary',
        title: 'RADIUS 与零信任的边界',
        plainText: 'RADIUS 常负责网络接入认证与授权属性下发，零信任策略则面向具体资源做持续判断。两者可以配合，但不是同一件事。',
        professionalText: 'RADIUS 的 Access-Accept 可以携带属性用于网络层授权，但它不决定应用内细粒度权限。零信任策略依赖身份、设备与上下文，通常由独立策略引擎完成。',
        focusNodeIds: ['access-gw', 'idp', 'policy', 'resource'],
        focusEdgeIds: ['trust-gw-idp', 'trust-gw-policy', 'trust-app-res'],
        evidenceText: '对比 RADIUS 返回属性与策略引擎决策，确认拒绝发生在网络准入还是资源授权层。',
        directionHints: ['先分清准入层', '再分清资源层'],
      },
    ],
    why: [
      {
        heading: '登录成功只是起点',
        paragraphs: [
          '用户看到的“登录成功”通常只表示凭据校验通过。真正决定能否打开某个页面的是后续授权决策。',
          '把认证成功当成授权成功，会让排障方向完全偏离。',
        ],
        bullets: ['认证回答身份', '授权回答能做什么', '策略回答当前条件下是否允许'],
      },
      {
        heading: '为什么需要上下文',
        paragraphs: [
          '同一个账号在受管设备与未知设备上的风险不同。零信任把设备状态、接入位置与时间等因素纳入判断。',
          '上下文缺失时，策略通常按默认拒绝处理，这也是“账号没问题却打不开”的常见原因。',
        ],
      },
    ],
    theory: [
      {
        heading: '认证、授权与审计',
        paragraphs: [
          '认证确认主体身份，授权决定主体能对资源执行什么操作，审计记录发生了什么。',
          '三者分离可以让身份来源变化时不影响授权模型，也便于追责。',
        ],
        bullets: ['认证看凭据', '授权看策略', '审计看证据'],
      },
      {
        heading: '策略决策与执行分离',
        paragraphs: [
          '策略决策点计算允许或拒绝，策略执行点落实结果。分离后策略可以集中管理，执行点分布在网关与应用侧。',
          '决策需要上下文输入，上下文缺失会导致默认拒绝。',
        ],
      },
      {
        heading: 'RADIUS 的角色',
        paragraphs: [
          'RADIUS 常用于网络接入认证，Access-Request 携带凭据，Access-Accept 或 Access-Reject 返回结果与属性。',
          'RADIUS 属性可以影响 VLAN 或 ACL，但它不等同于应用级零信任策略。',
        ],
        bullets: ['Access-Accept 不等于资源授权', '属性用于网络层控制', '应用权限需单独判断'],
      },
    ],
    proTheory: [
      {
        heading: '令牌校验的四个要点',
        paragraphs: [
          '资源侧校验令牌签名、签发者、受众与有效期。任一不匹配都会拒绝。',
          '受众字段尤其容易被忽略：为应用 A 签发的令牌不应被应用 B 接受。',
        ],
        bullets: ['签名', '签发者', '受众', '有效期'],
      },
      {
        heading: '持续评估与最小权限',
        paragraphs: [
          '零信任强调持续评估，设备状态变化后原有会话可能被重新判定。',
          '最小权限要求默认拒绝，只放行明确需要的资源与操作，减少横向移动面。',
        ],
      },
      {
        heading: '日志关联的关键字段',
        paragraphs: [
          '统一请求标识、主体标识、设备标识、资源标识、决策结果与时间戳是关联分析的基础。',
          '缺少请求标识时，只能靠时间窗口猜测，容易把不同请求混在一起。',
        ],
      },
    ],
    lab: {
      platform: 'EVE-NG',
      devices: ['Linux 虚拟机 gateway-01，运行反向代理与访问控制', 'Linux 虚拟机 idp-01，运行 FreeRADIUS 3.x', 'Linux 虚拟机 app-01，运行 Apache HTTP Server', 'Linux 虚拟机 audit-01，运行 rsyslog'],
      versions: '以合法取得且受支持的镜像版本为准',
      requirements: [
        '所有虚拟机位于隔离实验网络，使用合成账号与合成口令。',
        '若无法搭建 FreeRADIUS，可只做静态流程判读，按五段证据表逐项填写。',
        '不接入任何真实身份源，不导入真实用户数据。',
        '本课拓扑用于机制示意；实验地址以本实验列表为准，二者不要求逐节点相同。',
      ],
      addressing: [
        '用户侧 192.0.2.0/24，user-pc 使用 192.0.2.20。',
        '应用侧 198.51.100.0/24，app-01 使用 198.51.100.20。',
        '管理侧 203.0.113.0/24，idp-01 使用 203.0.113.10，audit-01 使用 203.0.113.30。',
      ],
      tasks: [
        {
          title: '完成一次认证',
          steps: [
            '在 idp-01 上创建合成用户 alice。',
            '从 user-pc 通过网关发起认证请求。',
            '在 idp-01 日志中确认认证成功。',
            '记录认证结果与请求标识。',
          ],
          observe: '确认认证成功后，用户尚未获得任何资源访问权限。',
        },
        {
          title: '制造授权失败',
          steps: [
            '在策略中要求设备必须为受管状态。',
            '让 user-pc 以未受管状态发起访问。',
            '观察网关返回的拒绝结果。',
            '在策略日志中定位拒绝原因。',
          ],
          observe: '区分认证成功事件与授权拒绝事件，确认两者发生在不同阶段。',
        },
        {
          title: '五段证据关联',
          steps: [
            '收集用户、网关、IdP、策略与应用五段日志。',
            '按请求标识检索同一条访问。',
            '按时间顺序排列各段结论。',
            '写出拒绝发生的具体环节。',
          ],
          observe: '确认同一请求在五段日志中的主体、资源与决策一致。',
        },
      ],
      commands: [
        {
          title: 'FreeRADIUS 认证测试',
          language: 'bash',
          code: `radtest alice 'LabPass-Example' 203.0.113.10 0 testing123`,
        },
        {
          title: '合成策略决策记录示例',
          language: 'json',
          code: `{
  "request_id": "req-demo-0001",
  "subject": "alice",
  "device": { "managed": false, "posture": "unknown" },
  "resource": "app-a",
  "decision": "deny",
  "reason": "device_posture_unmet"
}`,
        },
        {
          title: '应用侧访问测试',
          language: 'bash',
          code: `curl -k -i https://198.51.100.20/app-a
curl -k -i -H 'Authorization: Bearer demo-token' https://198.51.100.20/app-a`,
        },
      ],
      verification: [
        'IdP 日志显示认证成功，策略日志显示授权拒绝，两者时间接近但阶段不同。',
        '策略拒绝原因字段指向设备状态不满足，而不是凭据错误。',
        '补齐设备状态后，同一请求的决策变为允许。',
        '五段日志能按请求标识关联到同一次访问。',
      ],
      expected: [
        '认证成功不等于资源可访问。',
        '设备上下文缺失时，策略默认拒绝。',
        '令牌受众不匹配时，资源侧拒绝访问。',
      ],
      faults: [
        '删除设备状态属性，观察策略是否转为拒绝。',
        '把令牌受众改为其他应用，观察资源侧校验结果。',
      ],
      recovery: [
        '恢复设备状态上报后，确认策略重新允许。',
        '使用正确受众重新签发令牌，确认访问恢复。',
      ],
      status: 'guide-only',
      statusNote: '依据公开标准与厂商文档编写，尚未在指定平台实机执行。',
      sources: [
        { title: 'NIST SP 800-207 Zero Trust Architecture', url: 'https://csrc.nist.gov/publications/detail/sp/800-207/final' },
        { title: 'RFC 2865 Remote Authentication Dial In User Service', url: 'https://www.rfc-editor.org/rfc/rfc2865' },
        { title: 'RFC 6749 The OAuth 2.0 Authorization Framework', url: 'https://www.rfc-editor.org/rfc/rfc6749' },
        { title: 'EVE-NG How-To 文档', url: 'https://www.eve-ng.net/index.php/documentation/howtos/' },
      ],
    },
    challenges: [
      {
        id: 'trust-choice-authz',
        kind: 'choice',
        reviewStepIds: ['trust-step-authn', 'trust-step-policy'],
        prompt: '账号登录成功但访问应用被拒绝，最先应该区分什么？',
        hint: '认证与授权是两个阶段。',
        options: [
          { id: 'a', label: '认证失败还是授权失败', correct: true, explanation: '先确定拒绝发生在哪个阶段，才能选对日志与排查对象。' },
          { id: 'b', label: 'DNS 是否正确', explanation: 'DNS 问题通常表现为解析失败，而不是登录后拒绝。' },
          { id: 'c', label: '交换机端口速率', explanation: '端口速率与授权决策无直接关系。' },
        ],
        explanation: '认证成功只说明身份可信，资源访问由授权策略决定。',
      },
      {
        id: 'trust-open-logs',
        kind: 'open',
        reviewStepIds: ['trust-step-token', 'trust-step-audit'],
        prompt: '如何用日志区分“认证成功但授权失败”和“令牌无效”？分别需要哪些字段？',
        hint: '看认证事件、策略决策与令牌校验三段。',
        explanation: '认证成功会在 IdP 留下成功事件；授权失败会在策略日志留下拒绝原因；令牌无效会在资源侧留下签名、受众或时效校验失败记录。三段字段不同，可据此区分。',
      },
    ],
    summary: [
      '认证只回答身份，授权才决定能否访问资源。',
      '设备状态与上下文缺失会让策略默认拒绝。',
      '令牌需要校验签名、签发者、受众与有效期。',
      '审计日志按请求标识关联，才能定位拒绝发生的阶段。',
    ],
    misconceptions: [
      { wrong: '登录成功就应该能打开所有应用。', right: '资源访问由授权策略决定，认证成功只是前提。' },
      { wrong: 'RADIUS 返回 Access-Accept 就等于应用授权通过。', right: 'RADIUS 主要面向网络接入，应用级权限需由策略引擎判断。' },
      { wrong: '令牌只要没过期就一定有效。', right: '还要校验签名、签发者与受众是否匹配。' },
    ],
    sources: [
      { title: 'NIST SP 800-207 Zero Trust Architecture', url: 'https://csrc.nist.gov/publications/detail/sp/800-207/final', note: '零信任的决策与执行分离模型。' },
      { title: 'RFC 2865 Remote Authentication Dial In User Service', url: 'https://www.rfc-editor.org/rfc/rfc2865', note: 'RADIUS 认证与属性语义。' },
      { title: 'RFC 6749 The OAuth 2.0 Authorization Framework', url: 'https://www.rfc-editor.org/rfc/rfc6749', note: '授权框架与令牌基本概念。' },
      { title: 'RFC 7519 JSON Web Token', url: 'https://www.rfc-editor.org/rfc/rfc7519', note: '令牌声明与校验字段。' },
    ],
    publicationStatus: 'published',
  },
  {
    id: 'l5-cloud-desktop',
    title: '云桌面：控制面、会话面、数据面分开看',
    question: '桌面分配成功，画面为什么一直连不上？',
    level: 'L5',
    minutes: 50,
    goals: [
      '区分云桌面的接入面、控制面、会话面与数据面。',
      '解释桌面分配成功与会话建立成功的差别。',
      '判断显示协议端口与网关策略对连接的影响。',
      '按四段证据定位一次画面无法建立的问题。',
    ],
    prerequisites: ['l2-vlan-trunk', 'l4-ha-security'],
    topicIds: ['vdi', 'virtualization', 'tls', 'identity'],
    topologyId: 'topo-l5-vdi',
    steps: [
      {
        id: 'vdi-step-access',
        title: '接入面先过认证与网关',
        plainText: '瘦终端先连接安全网关，完成身份认证后才进入桌面访问流程。接入失败时，用户连桌面列表都看不到。',
        professionalText: '接入面通常包含 TLS 网关、身份认证与客户端校验。网关负责终结外部连接并把请求转发到内部服务。',
        focusNodeIds: ['thin-client', 'ssl-gw', 'lb'],
        focusEdgeIds: ['vdi-client-gw', 'vdi-gw-lb'],
        evidenceText: '在客户端与网关上确认 TLS 握手成功、认证通过、请求已转发到负载均衡。',
        directionHints: ['先看客户端到网关', '再看网关到负载均衡'],
      },
      {
        id: 'vdi-step-control',
        title: '控制面负责分配',
        plainText: '控制器决定把哪台虚拟机分配给哪个用户。分配成功只说明资源被选中，不代表显示通道已经建立。',
        professionalText: '控制器维护资源池、用户与虚拟机的映射，并下发连接参数。它会与身份目录交互，确认用户与桌面组的归属。',
        focusNodeIds: ['controller', 'lb', 'ad'],
        focusEdgeIds: ['vdi-ctrl-lb', 'vdi-ctrl-ad'],
        evidenceText: '在控制器日志中查看分配记录与连接参数，确认用户、虚拟机与协议端口已下发。',
        directionHints: ['先看分配是否成功', '再看连接参数是否完整'],
      },
      {
        id: 'vdi-step-session',
        title: '会话面建立显示通道',
        plainText: '分配完成后，客户端需要与虚拟机或会话网关建立显示协议连接。这一步失败时，用户看到的是黑屏或一直转圈。',
        professionalText: '显示协议通常使用独立端口，经会话网关转发。防火墙策略、NAT 映射或端口未放行都会让显示通道建立失败。',
        focusNodeIds: ['thin-client', 'ssl-gw', 'vm-host'],
        focusEdgeIds: ['vdi-client-gw', 'vdi-lb-host'],
        evidenceText: '在网关与宿主机上查看显示协议端口的连接状态与拒绝计数。',
        directionHints: ['确认显示端口已放行', '确认会话网关转发路径'],
      },
      {
        id: 'vdi-step-host',
        title: '虚拟机与宿主机',
        plainText: '虚拟机必须处于运行状态，宿主机要有足够资源。虚拟机未启动或资源不足时，显示通道也建立不起来。',
        professionalText: '宿主机提供 CPU、内存与虚拟显卡资源。虚拟机的运行状态、控制台可用性与资源余量决定会话能否启动。',
        focusNodeIds: ['vm-host', 'controller'],
        focusEdgeIds: ['vdi-ctrl-host', 'vdi-lb-host'],
        evidenceText: '在宿主机上确认虚拟机运行状态与资源余量，在控制器上确认目标虚拟机可达。',
        directionHints: ['先看虚拟机是否运行', '再看宿主机资源'],
      },
      {
        id: 'vdi-step-storage',
        title: '存储影响启动与使用',
        plainText: '存储故障有时不影响登录，却会让桌面卡死或无法打开文件。存储问题要分“启动阶段”和“使用阶段”分别看。',
        professionalText: '虚拟机镜像与用户数据通常位于共享存储。存储延迟升高会导致启动变慢，存储不可用会导致虚拟机无法启动或磁盘 I/O 失败。',
        focusNodeIds: ['vm-host', 'storage'],
        focusEdgeIds: ['vdi-host-storage'],
        evidenceText: '在宿主机上查看存储挂载状态与 I/O 延迟，在存储侧查看导出与连接数。',
        directionHints: ['先看挂载是否正常', '再看 I/O 延迟'],
      },
      {
        id: 'vdi-step-evidence',
        title: '三层证据链',
        plainText: '把接入、控制、显示、存储四段证据按同一用户会话串起来，才能判断“分配成功但连不上”卡在哪一段。',
        professionalText: '接入证据看 TLS 与认证，控制证据看分配记录，显示证据看协议端口与会话状态，存储证据看挂载与 I/O。四段缺一不可。',
        focusNodeIds: ['thin-client', 'controller', 'vm-host', 'storage'],
        focusEdgeIds: ['vdi-client-gw', 'vdi-ctrl-host', 'vdi-host-storage'],
        evidenceText: '按会话标识检索四段日志，记录每段的成功或失败结论。',
        directionHints: ['接入先确认', '控制再确认', '显示与存储分别确认'],
      },
    ],
    why: [
      {
        heading: '分配成功只是控制面结果',
        paragraphs: [
          '控制器把桌面分配给用户，只说明资源池里有可用虚拟机并完成了映射。',
          '真正把画面送到终端的是显示协议通道，它经过网关、负载均衡与宿主机，任何一段被阻断都会表现为连不上。',
        ],
        bullets: ['控制面负责选择', '会话面负责传输画面', '数据面负责读写存储'],
      },
      {
        heading: '为什么要把三层分开',
        paragraphs: [
          '把“连不上”笼统归因于云桌面平台，会让人反复重启控制器却找不到问题。',
          '按接入、控制、显示、存储分层验证，能快速缩小范围并给出可复现证据。',
        ],
      },
    ],
    theory: [
      {
        heading: '接入面',
        paragraphs: [
          '接入面处理终端到网关的连接，包括 TLS 握手、身份认证与客户端合规检查。',
          '接入成功后，网关把请求转发到内部负载均衡或控制器。',
        ],
        bullets: ['TLS 与认证', '网关转发', '客户端合规'],
      },
      {
        heading: '控制面',
        paragraphs: [
          '控制器维护桌面池、用户映射与虚拟机状态，并与身份目录交互。',
          '分配结果是连接参数，不是已经建立的显示会话。',
        ],
        bullets: ['桌面池', '用户映射', '连接参数下发'],
      },
      {
        heading: '会话面与数据面',
        paragraphs: [
          '会话面承载显示协议，通常使用独立端口并经网关转发。数据面承载虚拟机镜像与用户数据。',
          '存储问题可能只影响使用阶段，而显示端口问题会直接导致黑屏或连接超时。',
        ],
        bullets: ['显示协议端口', '共享存储', '两类故障现象不同'],
      },
    ],
    proTheory: [
      {
        heading: '显示协议的连接路径',
        paragraphs: [
          '客户端先获取连接参数，再向会话网关或宿主机发起显示协议连接。',
          '路径上的 NAT、防火墙与负载均衡都可能改变目标地址或端口，排障要以实际连接参数为准。',
        ],
      },
      {
        heading: '身份依赖的传导',
        paragraphs: [
          '控制器依赖身份目录确认用户与桌面组归属。目录不可用时，新的分配会失败，但已有会话可能继续。',
          '因此“部分用户能连、部分不能”常与目录查询或组映射有关。',
        ],
      },
      {
        heading: '存储的两个阶段',
        paragraphs: [
          '启动阶段需要读取虚拟机镜像，存储不可用会导致虚拟机无法启动。',
          '使用阶段需要读写用户数据，存储延迟升高会表现为桌面卡顿或文件打不开。',
        ],
        bullets: ['启动看镜像可用性', '使用看 I/O 延迟'],
      },
    ],
    lab: {
      platform: 'EVE-NG',
      devices: ['Linux 虚拟机 vdi-host-01，运行 KVM/libvirt', 'Linux 虚拟机 vdi-ctrl-01，模拟控制器服务', 'Linux 虚拟机 vdi-store-01，提供 NFS 存储', 'Linux 虚拟机 ad-01，提供 LDAP 目录', 'Linux 客户端一台模拟瘦终端'],
      versions: '以合法取得且受支持的镜像版本为准',
      requirements: [
        '所有虚拟机在隔离网络内运行，使用合成用户与合成桌面池。',
        '显示协议可用 VNC 或 RDP 作为受支持的实验替代，具体端口以所选软件文档为准。',
        '无法搭建虚拟化环境时，按静态判定卡填写四段预期与故障现象。',
        '本课拓扑用于机制示意；实验地址以本实验列表为准，二者不要求逐节点相同。',
      ],
      addressing: [
        '终端侧 192.0.2.0/24，客户端使用 192.0.2.30。',
        '控制侧 198.51.100.0/24，控制器使用 198.51.100.10，负载均衡使用 198.51.100.5。',
        '存储侧 203.0.113.0/24，存储使用 203.0.113.40。',
      ],
      tasks: [
        {
          title: '验证接入与控制',
          steps: [
            '从客户端连接网关并完成认证。',
            '在控制器日志中确认桌面分配记录。',
            '记录控制器下发的连接参数。',
            '确认参数中的目标地址与端口可达。',
          ],
          observe: '区分“分配成功”与“显示会话建立成功”两个事件。',
        },
        {
          title: '验证显示通道',
          steps: [
            '在宿主机上确认虚拟机处于运行状态。',
            '检查显示协议端口是否监听。',
            '从客户端发起显示连接。',
            '在网关与宿主机上查看连接状态。',
          ],
          observe: '确认显示端口在路径上未被防火墙或 NAT 阻断。',
        },
        {
          title: '验证存储',
          steps: [
            '在宿主机上确认存储挂载正常。',
            '读取虚拟机镜像并记录 I/O 延迟。',
            '模拟存储延迟升高。',
            '观察桌面启动与使用阶段的表现差异。',
          ],
          observe: '对比存储正常与异常时，登录阶段和使用阶段分别受到什么影响。',
        },
      ],
      commands: [
        {
          title: '查看虚拟机与显示端口',
          language: 'bash',
          code: `virsh list --all
virsh domstate vdi-01
virsh vncdisplay vdi-01
ss -lntp | grep -E '5900|3389|443'`,
        },
        {
          title: '从客户端验证控制面与显示面',
          language: 'bash',
          code: `curl -k -I https://198.51.100.5/
nc -vz 203.0.113.40 2049
nc -vz 198.51.100.10 443`,
        },
        {
          title: '核对存储挂载与延迟',
          language: 'bash',
          code: `mount | grep nfs
df -h /srv/vdi
time dd if=/dev/zero of=/srv/vdi/test.img bs=1M count=64 oflag=direct`,
        },
      ],
      verification: [
        '接入面显示 TLS 与认证成功，控制面显示桌面分配成功。',
        '显示协议端口在客户端到宿主机的路径上可达。',
        '宿主机显示虚拟机运行且资源余量充足。',
        '存储挂载正常时桌面可启动，延迟升高时使用阶段明显变慢。',
      ],
      expected: [
        '控制面分配成功但显示端口被阻断时，客户端持续转圈或黑屏。',
        '身份目录不可用时，新分配失败而部分已有会话仍可用。',
        '存储只读或延迟升高时，登录可能成功但文件操作失败。',
      ],
      faults: [
        '在网关策略中阻断显示协议端口，观察客户端表现。',
        '暂停存储服务，观察新桌面启动与已有桌面使用的差异。',
      ],
      recovery: [
        '恢复显示端口放行后，确认客户端可以建立画面。',
        '恢复存储服务并确认挂载后，重新测试桌面启动与文件读写。',
      ],
      status: 'guide-only',
      statusNote: '依据公开标准与厂商文档编写，尚未在指定平台实机执行。',
      sources: [
        { title: 'RFC 8446 The Transport Layer Security Protocol Version 1.3', url: 'https://www.rfc-editor.org/rfc/rfc8446' },
        { title: 'NIST SP 800-125 Guide to Security for Full Virtualization Technologies', url: 'https://csrc.nist.gov/publications/detail/sp/800-125/final' },
        { title: '远程桌面服务规划和设计', url: 'https://learn.microsoft.com/zh-cn/windows-server/remote/remote-desktop-services/rds-plan-and-design' },
        { title: 'EVE-NG How-To 文档', url: 'https://www.eve-ng.net/index.php/documentation/howtos/' },
      ],
    },
    challenges: [
      {
        id: 'vdi-choice-control',
        kind: 'choice',
        reviewStepIds: ['vdi-step-control', 'vdi-step-session'],
        prompt: '控制器显示桌面分配成功，但客户端一直黑屏，最应该先检查哪一段？',
        hint: '分配成功之后还有什么没有建立？',
        options: [
          { id: 'a', label: '控制面数据库', explanation: '分配已经成功，说明控制面至少完成了选择与映射。' },
          { id: 'b', label: '显示协议通道与端口', correct: true, explanation: '分配只下发参数，画面依赖显示协议连接建立。' },
          { id: 'c', label: '终端键盘布局', explanation: '键盘布局不影响画面建立。' },
        ],
        explanation: '控制面分配成功与会话面显示通道建立是两个独立阶段。',
      },
      {
        id: 'vdi-open-storage',
        kind: 'open',
        reviewStepIds: ['vdi-step-storage', 'vdi-step-evidence'],
        prompt: '存储故障只影响登录还是也会影响使用？分别说明判断依据。',
        hint: '启动阶段读镜像，使用阶段读写用户数据。',
        explanation: '存储不可用会影响虚拟机启动，表现为登录失败；存储延迟升高时虚拟机可能已启动，但文件读写与桌面操作明显变慢。判断依据是宿主机挂载状态、I/O 延迟与应用侧文件操作结果。',
      },
    ],
    summary: [
      '接入面负责 TLS 与认证，控制面负责桌面分配。',
      '分配成功不等于显示通道建立成功。',
      '显示协议端口与网关策略决定画面能否到达终端。',
      '存储故障要区分启动阶段与使用阶段。',
    ],
    misconceptions: [
      { wrong: '控制器显示分配成功就说明桌面可用。', right: '分配只是控制面结果，显示会话还要单独建立。' },
      { wrong: '存储故障一定导致无法登录。', right: '存储延迟升高时可能登录成功但使用卡顿，存储不可用才影响启动。' },
      { wrong: '云桌面连不上一定是网络问题。', right: '接入、控制、显示、存储任一段失败都会表现为连不上。' },
    ],
    sources: [
      { title: 'RFC 8446 The Transport Layer Security Protocol Version 1.3', url: 'https://www.rfc-editor.org/rfc/rfc8446', note: '接入面 TLS 握手基础。' },
      { title: 'NIST SP 800-125 Guide to Security for Full Virtualization Technologies', url: 'https://csrc.nist.gov/publications/detail/sp/800-125/final', note: '虚拟化安全与宿主机边界。' },
      { title: '远程桌面服务规划和设计', url: 'https://learn.microsoft.com/zh-cn/windows-server/remote/remote-desktop-services/rds-plan-and-design', note: '会话主机与连接参数概念。' },
      { title: 'EVE-NG How-To 文档', url: 'https://www.eve-ng.net/index.php/documentation/howtos/', note: '实验虚拟机与镜像准备。' },
    ],
    publicationStatus: 'published',
  },
  {
    id: 'l5-observability',
    title: '旁路观测：镜像、探针与业务路径不是同一条',
    question: '业务正常，为什么监控平台看不到流量？',
    level: 'L5',
    minutes: 50,
    goals: [
      '区分业务转发路径与镜像副本路径，说明镜像与采集器不参与业务转发。',
      '按 sw-access G0/0/1 双向镜像到 G0/0/23 说明源接口、观察口与方向。',
      '用源口、观察口与采集器逐段计数定位副本丢失，并区分业务丢包与副本丢包。',
      '说明单向/双向镜像、端口容量与五元组过滤对可见性的影响。',
      '说明 TLS 加密下只能看到元数据与握手信息，不声称抓取明文。',
      '用正常、故障、恢复三组证据证明业务仍通而观测缺失或恢复。',
    ],
    prerequisites: ['l2-vlan-trunk', 'l3-static-return'],
    topicIds: ['observability', 'port-mirroring', 'siem', 'switching'],
    topologyId: 'topo-l5-observability',
    steps: [
      {
        id: 'obs-step-path',
        title: '业务路径与观测路径分开',
        plainText: 'user-pc 192.0.2.10/24 以 192.0.2.1 为网关，经 sw-access G0/0/1 进入 VLAN10，再走上联到 fw 的 Trust 口 192.0.2.1/24，跨越到 DMZ 198.51.100.0/24，最后到达 app 198.51.100.10/24（网关 198.51.100.1）。这是业务路径。sw-access 在 G0/0/1 复制报文，从观察口 G0/0/23 送到 mirror 203.0.113.10，再到 collector 203.0.113.20 与 siem 203.0.113.30。这是旁路观测路径，mirror 与 collector 都不在业务转发路径上。',
        professionalText: '业务转发由 VLAN、MAC 表与路由决定：user-pc 到 sw-access 是二层，sw-access 到 fw 是跨网段，fw 到 app 在 DMZ 内完成转发。镜像由 observe-port 与 port-mirroring 决定：源口 G0/0/1 的报文被复制到 G0/0/23，副本不参与转发，也不改变原报文。业务路径与观测路径可以同时正常，也可以业务正常而观测完全缺失；判断可见性必须分别取证。',
        focusNodeIds: ['user-pc', 'sw-access', 'fw', 'app', 'mirror', 'collector', 'siem'],
        focusEdgeIds: ['obs-user-sw', 'obs-sw-fw', 'obs-fw-app', 'obs-sw-mirror', 'obs-mirror-col', 'obs-col-siem'],
        evidenceText: '业务侧从 user-pc 用 curl 访问 198.51.100.10 并 ping；观测侧在 sw-access 执行 display interface G0/0/1 与 display interface G0/0/23 对比计数，在 collector 上 tcpdump 过滤 192.0.2.10 与 198.51.100.10。先确认业务通，再确认副本到。',
        directionHints: ['先看业务转发路径', '再看镜像旁路路径', '最后分别确认业务与副本'],
      },
      {
        id: 'obs-step-mirror',
        title: '镜像源、观察口与方向',
        plainText: '镜像源是承载业务的 G0/0/1，目的是观察口 G0/0/23；本实验用 both，让 user 发出的请求（源口入方向）和返回 user 的响应（源口出方向）都被复制。mirror 与 collector 只接收副本，不在 user-pc 到 app 的转发路径上。',
        professionalText: 'observe-port 1 interface GigabitEthernet0/0/23 指定观察口；interface GigabitEthernet0/0/1 下 port-mirroring to observe-port 1 both 指定源口与双向。入方向复制进入源口的帧，出方向复制离开源口的帧，both 是两者之和。观察口只输出副本，不能同时承载业务；把业务口误配成观察口会影响转发，把空闲口当源口则没有副本。不同 VRP 版本关键字可能不同，以设备镜像支持为准。',
        focusNodeIds: ['sw-access', 'mirror'],
        focusEdgeIds: ['obs-user-sw', 'obs-sw-mirror'],
        evidenceText: 'display observe-port 1 与 display port-mirroring 核对源口、观察口与方向；display interface G0/0/23 确认副本计数增长，业务口 G0/0/1 计数同时正常增长。',
        directionHints: ['核对源接口', '核对观察接口', '核对 both 方向'],
      },
      {
        id: 'obs-step-collector',
        title: '采集器、SIEM 与盲点',
        plainText: 'mirror 在 203.0.113.10 接收 G0/0/23 送来的副本，collector 203.0.113.20 做抓包、过滤、归并与存储，siem 203.0.113.30 汇聚日志与事件。盲点可能在观察口或链路容量不足、collector 网卡或缓冲丢包、过滤规则过窄、磁盘写满、SIEM 入库延迟或索引失败。',
        professionalText: '镜像副本是二层帧的复制，mirror 的抓包网卡需要混杂模式；collector 可用 tcpdump 落 pcap，也可用流导出（RFC 7011）与 syslog（RFC 5424）补充。抓包看到的是副本视角，不等于业务设备本地统计；collector 与 SIEM 的时间要同步，否则同一条会话无法对齐。任何一段都可能让流量到了却没有记录。',
        focusNodeIds: ['mirror', 'collector', 'siem'],
        focusEdgeIds: ['obs-mirror-col', 'obs-col-siem'],
        evidenceText: '在 collector 上执行 ip -s link show 与 tcpdump -nn -c 50，确认收包与抓包计数；在 SIEM 上确认对应索引或事件有新增。',
        directionHints: ['先看采集器收包', '再看抓包文件', '最后看 SIEM 入库'],
      },
      {
        id: 'obs-step-direction',
        title: '单向/双向与五元组',
        plainText: 'both 能看到请求与响应；只做 inbound 时，采集器通常只看到 user 发往 app 的请求，看不到 app 返回 user 的响应。五元组过滤要写清源/目的地址、协议与端口；本实验可用 host 192.0.2.10 and host 198.51.100.10 加 tcp port 80/443 或 icmp，过滤条件写错会把业务流量自己滤掉。',
        professionalText: '方向是相对源接口定义的：inbound 复制进入 G0/0/1 的帧，outbound 复制离开 G0/0/1 的帧，both 覆盖两个方向。用户请求进入源口、响应离开源口，所以只配 inbound 会缺少响应侧。五元组是源 IP、目的 IP、协议、源端口、目的端口；BPF 过滤与设备 ACL 语法不同。NAT 会改写五元组，本实验不做 NAT；策略或过滤变更后要用新连接，不拿旧会话当证据。',
        focusNodeIds: ['sw-access', 'mirror', 'collector'],
        focusEdgeIds: ['obs-sw-mirror', 'obs-mirror-col'],
        evidenceText: '同一分钟内发起新的 curl 请求，分别用 both 与 inbound 抓包，对比请求与响应数量以及 TCP SYN/ACK 标志。',
        directionHints: ['先数请求', '再数响应', '最后核对五元组过滤'],
      },
      {
        id: 'obs-step-loss',
        title: '端口容量与丢副本',
        plainText: '镜像副本会占用观察口带宽。G0/0/1 双向合计流量超过 G0/0/23 或 collector 网卡能力时，交换机或主机先丢副本，业务报文仍按原路径转发。采集器缓冲、磁盘与过滤也会造成源口有、采集器少的数量差。',
        professionalText: '镜像没有对业务的背压：源口照常转发，副本在观察口出队列拥塞时被丢弃；collector 的 ring buffer、snaplen、磁盘写入与 BPF 也会丢。逐段比对 G0/0/1 收发计数、G0/0/23 发送计数、collector 网卡收包与 pcap 包数，第一处不匹配就是丢副本位置。业务丢包要看业务接口与端点，不与副本丢包混为一谈。',
        focusNodeIds: ['sw-access', 'mirror', 'collector'],
        focusEdgeIds: ['obs-sw-mirror', 'obs-mirror-col'],
        evidenceText: '在 sw-access 上对比 G0/0/1 与 G0/0/23 的计数，在 collector 上对比 ip -s link 与 tcpdump 统计；必要时在观察口方向造成过载，确认业务仍通而副本减少。',
        directionHints: ['从源口开始计数', '再看观察口', '最后看采集器'],
      },
      {
        id: 'obs-step-boundary',
        title: 'TLS 可见性边界与故障恢复',
        plainText: 'HTTPS 下镜像只能看到 IP、端口、TLS 握手包的大小与时序等元数据；应用数据是密文，没有会话密钥或端点侧解密能力就看不到明文。正常时业务与副本都在；故障可改错源口、只留 inbound 或 shutdown 观察口，业务仍通而观测缺失；恢复配置后业务与副本同时回来。',
        professionalText: 'TLS 记录层加密应用数据；TLS 1.3 还把大部分握手证书加密，通常只能看到连接元数据与流量特征，不能据此还原明文。镜像不是解密，抓包文件里 443 端口的内容仍是密文。故障判断要用业务正例作对照：业务请求成功、源口计数正常，而观察口无副本或 collector 无记录，说明问题在观测链路而不是业务转发。恢复后重复同一组证据，避免把缓存或旧 pcap 当作恢复。',
        focusNodeIds: ['sw-access', 'mirror', 'collector', 'siem'],
        focusEdgeIds: ['obs-sw-mirror', 'obs-mirror-col', 'obs-col-siem'],
        evidenceText: '业务侧每次新建 curl 连接并确认成功；观测侧对比源口、观察口与采集器计数，用 tcpdump -nn -v 查看 443 握手与包长，确认应用数据为密文；故障后业务仍通但副本消失，恢复配置后副本回来。',
        directionHints: ['先确认业务正例', '再看观测缺失', '最后恢复并复测'],
      },
    ],
    why: [
      {
        heading: '业务通不等于看得见',
        paragraphs: [
          '业务转发和镜像复制是两条独立路径。镜像配置错误、观察口故障或采集器过滤都会让监控平台看不到流量。',
          '旁路观测不参与转发，业务正常时它也可能完全缺失；这正是它容易被忽略的原因。',
        ],
        bullets: ['业务路径独立', '镜像路径独立', '观测故障不影响业务'],
      },
      {
        heading: '为什么要逐段计数',
        paragraphs: [
          '只看采集器有没有数据，无法判断副本是在交换机侧就没产生，还是中途丢了。',
          '对比源口、观察口与采集器收包计数，可以把问题锁定在具体一段，再用五元组过滤确认看到的是不是目标业务。',
        ],
      },
      {
        heading: '镜像看到的是密文',
        paragraphs: [
          '端口镜像复制的是链路报文，HTTPS 的应用数据仍按 TLS 加密。仅凭镜像和抓包不能得到登录密码、表单内容或业务明文。',
          '可见范围通常限于 IP、端口、握手元数据、包长与时序；需要明文时必须依靠端点侧可观测能力或合法密钥，而不是声称镜像能解密。',
        ],
      },
    ],
    theory: [
      {
        heading: '端口镜像的基本模型',
        paragraphs: [
          '镜像把指定源接口的报文复制到观察接口，源接口与观察接口可以在同一台设备上。',
          '镜像方向决定复制入方向、出方向还是双向报文；观察口只输出副本，不承担业务转发。',
        ],
        bullets: ['源接口', '观察接口', '镜像方向'],
      },
      {
        heading: '采集与汇总',
        paragraphs: [
          '采集器接收副本并进行解析、过滤与存储，SIEM 汇聚多源日志做关联分析。',
          '采集器网卡、缓冲与磁盘空间都会影响最终可见性；时间同步是会话关联的前提。',
        ],
      },
      {
        heading: '旁路与串联的边界',
        paragraphs: [
          '端口镜像不进入业务转发决策，观察口故障不会阻断业务。',
          '串联探针位于业务路径上，故障可能直接影响转发；两者不能用同一种故障预期判断。',
        ],
        bullets: ['旁路只复制', '串联在路径上', '故障影响不同'],
      },
      {
        heading: 'TLS 下的可见性',
        paragraphs: [
          'TLS 保护应用数据，镜像只能得到加密后的记录层字节。握手阶段的部分元数据可见，但不足以还原业务内容。',
          '把加密流量当成明文分析，会得出错误的“没有攻击”或“没有业务”结论。',
        ],
      },
    ],
    proTheory: [
      {
        heading: '镜像口拥塞与丢副本',
        paragraphs: [
          '观察口带宽小于源口双向总流量时，副本会在交换机侧被丢弃；镜像没有对业务的背压。',
          '业务流量仍然正常，但采集器看到的数量少于实际；需要按源口、观察口、采集器逐段计数确认丢在哪里。',
        ],
      },
      {
        heading: '抓包、流导出与日志的差别',
        paragraphs: [
          '报文抓取保留完整帧，适合协议细节；流导出（如 RFC 7011）只保留流统计；syslog（RFC 5424）记录事件与日志。',
          '三者互补但不能互相替代；只看其中一种，容易把“没有日志”误判为“没有流量”。',
        ],
      },
      {
        heading: '采集器的混杂模式与过滤',
        paragraphs: [
          '采集器网卡需要接收非本机目的的报文，通常要求混杂模式。',
          '过滤规则过窄会把需要的流量提前丢弃，表现为收到了但没记录；过滤表达式要用目标业务五元组核对。',
        ],
      },
      {
        heading: '时间同步与证据对齐',
        paragraphs: [
          '采集器与 SIEM 的时间必须同步，否则同一条会话在两侧的时间戳无法对齐。',
          '统一时间源与统一会话标识是关联分析的前提；恢复后要重新取一组同时间窗的证据。',
        ],
      },
    ],
    lab: {
      platform: 'eNSP',
      devices: [
        'S5700 交换机 1 台：sw-access，G0/0/1 接 user-pc，G0/0/2 上联 fw，G0/0/23 作观察口',
        'PC 1 台：user-pc 192.0.2.10/24，网关 192.0.2.1',
        'Server 1 台：app 198.51.100.10/24，网关 198.51.100.1，提供 HTTP/HTTPS 或 ICMP 测试',
        'Linux 观测主机 1 至 2 台：mirror 203.0.113.10 与 collector 203.0.113.20 可用两块网卡、两个网络命名空间或两台主机表示；抓包口接 sw-access G0/0/23',
        '可选防火墙/三层设备 1 台：fw，Trust 192.0.2.1/24、DMZ 198.51.100.1/24；无合法防火墙镜像时用支持静态路由的路由器完成跨网段转发，不把它当作安全策略实验',
      ],
      versions: 'eNSP S5700 以合法取得且受支持的镜像版本为准，镜像关键字以实际 VRP 为准',
      requirements: [
        '业务地址：user-pc 192.0.2.10/24、网关 192.0.2.1；sw-access 管理地址 192.0.2.2/24；fw 的 Trust 口 192.0.2.1/24、DMZ 口 198.51.100.1/24；app 198.51.100.10/24、网关 198.51.100.1。',
        '观测地址：mirror 203.0.113.10/24、collector 203.0.113.20/24、siem 203.0.113.30/24，位于隔离观测段。',
        '端口：sw-access G0/0/1 接 user-pc 并作为镜像源；G0/0/2 上联 fw；G0/0/23 作观察口并接 mirror 的抓包口。',
        '业务路径：user-pc → sw-access → fw → app；观测路径：G0/0/1 副本 → G0/0/23 → mirror → collector → siem。mirror 与 collector 不接在 user-pc 到 app 的转发路径上。',
        '镜像配置以本实验 S5700 版本为准：observe-port 1 interface GigabitEthernet0/0/23，interface GigabitEthernet0/0/1 下 port-mirroring to observe-port 1 both；若版本关键字不同，按设备实际语法替换。',
        'Linux 观测主机在隔离网络内只抓合成实验流量；collector 抓包网卡使用混杂模式，磁盘与缓冲足以容纳实验时长。',
        '可选防火墙只负责 Trust 到 DMZ 的跨网段转发；允许实验用 HTTP/HTTPS 或 ICMP，不给真实网络配置。',
        '不声称镜像捕获全量流量：观察口过载、采集器缓冲与过滤都会丢副本；也不声称镜像能解密 TLS。',
        '所有地址为合成实验地址；本课为 guide-only，命令与回显以合法镜像版本和实际平台为准。',
      ],
      addressing: [
        'user-pc · 192.0.2.10/24 · GW 192.0.2.1 · sw-access G0/0/1',
        'sw-access · Vlanif10 192.0.2.2/24 · 管理地址；G0/0/1 接 user-pc，G0/0/2 上联 fw，G0/0/23 观察口',
        'fw · Trust 192.0.2.1/24 · DMZ 198.51.100.1/24 · 业务跨网段转发',
        'app · 198.51.100.10/24 · GW 198.51.100.1 · DMZ 业务服务器',
        'mirror · 203.0.113.10/24 · 接收 G0/0/23 镜像副本的观测接入',
        'collector · 203.0.113.20/24 · 抓包、过滤、归并与存储',
        'siem · 203.0.113.30/24 · 日志与事件关联',
        '业务五元组 · 192.0.2.10 ↔ 198.51.100.10 · TCP 80/443 或 ICMP',
        '镜像副本 · sw-access G0/0/1 both → G0/0/23 → mirror → collector → siem',
      ],
      tasks: [
        {
          title: '建立业务与观测基线',
          steps: [
            '按地址表配置 user-pc、sw-access、fw、app，确认 user-pc 能访问 app 的 HTTP/HTTPS 或 ping 通 198.51.100.10。',
            '配置观测段的 mirror 203.0.113.10、collector 203.0.113.20、siem 203.0.113.30，确认抓包口与 G0/0/23 物理连通。',
            '在 sw-access 上 display interface G0/0/1 与 G0/0/23，记录业务口计数；此时未配置镜像，观察口应没有业务副本。',
            '在 collector 上启动 tcpdump 过滤 192.0.2.10 与 198.51.100.10，确认基线抓不到业务副本，业务仍然正常。',
          ],
          observe: '先证明业务正例成立、观测尚未建立；这样后续看到副本才不是把业务流量误当成镜像。',
        },
        {
          title: '配置 G0/0/1 到 G0/0/23 的双向镜像',
          steps: [
            '在 sw-access 执行 observe-port 1 interface GigabitEthernet0/0/23 指定观察口。',
            '在 interface GigabitEthernet0/0/1 下执行 port-mirroring to observe-port 1 both。',
            '在 collector 上启动 tcpdump -i eth1 -nn -c 100 host 192.0.2.10 and host 198.51.100.10。',
            '从 user-pc 新建一次 curl 访问 198.51.100.10，确认抓包同时出现请求与响应。',
            '在 sw-access 上 display interface G0/0/23，确认观察口发送计数增长；display observe-port 1 核对配置。',
          ],
          observe: '双向镜像下请求与响应都出现，业务始终正常；mirror 与 collector 不参与该业务转发。',
        },
        {
          title: '单向/双向与五元组过滤对比',
          steps: [
            '在 collector 上分别用 both 与 inbound 两种配置重复抓包，每次从 user-pc 发起新的 curl 请求。',
            '用 tcpdump -nn -v 对比 TCP SYN、SYN-ACK 与后续数据包，确认仅 inbound 时缺少响应侧。',
            '把 BPF 过滤改为 host 192.0.2.10 and tcp port 80（或实际测试端口），确认只留下目标业务。',
            '恢复 both 并保留正确五元组过滤，确认请求与响应都完整。',
          ],
          observe: '方向决定副本覆盖请求还是响应，五元组决定副本里留下哪条业务；两者都错会同时造成缺失与误判。',
        },
        {
          title: '故障：错源口、仅 inbound、关闭观察口',
          steps: [
            '在 G0/0/1 下 undo port-mirroring to observe-port 1 both，改到空闲的 GigabitEthernet0/0/22 上执行 port-mirroring to observe-port 1 both，模拟源口选错。',
            '从 user-pc 新建访问，确认业务仍然成功，而 collector 抓不到该业务副本。',
            '恢复 G0/0/1 的 both，再改为仅 inbound 或仅 outbound，确认业务仍通但抓包缺少一侧。',
            '执行 interface GigabitEthernet0/0/23 与 shutdown，确认业务仍通、观察口副本停止；版本不支持 shutdown 观察口时改用 undo observe-port 1，并记录实际行为。',
            '可选：让 collector 的 BPF 过滤过窄或写入慢盘，确认网卡计数增长但 pcap 记录减少。',
          ],
          observe: '所有故障都保持业务正例；观测缺失来自镜像源、方向或观察口，而不是业务转发路径。',
        },
        {
          title: '恢复、TLS 边界与证据闭环',
          steps: [
            '恢复 G0/0/1 的 port-mirroring to observe-port 1 both，undo shutdown G0/0/23，确认观察口计数与 collector 抓包重新出现。',
            '从 user-pc 新建 curl 访问 HTTP 与 HTTPS，确认业务成功；在 HTTPS 抓包里核对只看到 IP、端口、握手与包长，应用数据为密文。',
            '在 collector 上对比 ip -s link 与 pcap 包数，在 sw-access 上对比 G0/0/1 与 G0/0/23 计数，记录第一处数量差。',
            '在 SIEM 上确认对应时间窗有事件或索引写入；没有时说明是采集器到 SIEM 段的问题，不归因业务。',
            '把正常、三种故障与恢复写成同一组证据，确认业务始终可用而观测按配置出现或消失。',
          ],
          observe: '恢复要看业务与副本两条路径同时回来；TLS 只能证明元数据可见，不能把密文写成明文结论。',
        },
      ],
      commands: [
        {
          title: 'sw-access 完整镜像配置：G0/0/1 both → G0/0/23（S5700/VRP）',
          language: 'text',
          code: `system-view
sysname SW-ACCESS
vlan 10
 quit
interface Vlanif10
 ip address 192.0.2.2 255.255.255.0
 quit
interface GigabitEthernet0/0/1
 port link-type access
 port default vlan 10
 quit
interface GigabitEthernet0/0/2
 port link-type access
 port default vlan 10
 quit
observe-port 1 interface GigabitEthernet0/0/23
interface GigabitEthernet0/0/1
 port-mirroring to observe-port 1 both
 quit
display observe-port 1
display port-mirroring
display interface GigabitEthernet0/0/1
display interface GigabitEthernet0/0/23`,
        },
        {
          title: '镜像故障与恢复：错源口、仅 inbound、关闭观察口（S5700/VRP）',
          language: 'text',
          code: `system-view
interface GigabitEthernet0/0/1
 undo port-mirroring to observe-port 1 both
 quit
interface GigabitEthernet0/0/22
 port-mirroring to observe-port 1 both
 quit
display port-mirroring

system-view
interface GigabitEthernet0/0/22
 undo port-mirroring to observe-port 1 both
 quit
interface GigabitEthernet0/0/1
 port-mirroring to observe-port 1 inbound
 quit
display port-mirroring

system-view
interface GigabitEthernet0/0/23
 shutdown
 quit
display interface GigabitEthernet0/0/23

system-view
interface GigabitEthernet0/0/23
 undo shutdown
 quit
interface GigabitEthernet0/0/1
 undo port-mirroring to observe-port 1 inbound
 port-mirroring to observe-port 1 both
 quit
display observe-port 1
display port-mirroring`,
        },
        {
          title: 'Linux 观测主机：抓包口、混杂模式与业务过滤（bash）',
          language: 'bash',
          code: `sudo ip addr add 203.0.113.20/24 dev eth1
sudo ip link set eth1 up
sudo ip link set eth1 promisc on
ip -s link show eth1
sudo tcpdump -i eth1 -nn -e -c 100 'host 192.0.2.10 and host 198.51.100.10'
sudo tcpdump -i eth1 -nn -w /tmp/obs-business.pcap 'host 192.0.2.10 or host 198.51.100.10'
sudo tcpdump -i eth1 -nn -v 'host 192.0.2.10 and host 198.51.100.10 and tcp port 443'`,
        },
        {
          title: '业务测试服务与新连接请求（bash，占位地址）',
          language: 'bash',
          code: `sudo python3 -m http.server 80 --bind 198.51.100.10
curl -v --max-time 5 http://198.51.100.10/
curl -vk --max-time 5 https://198.51.100.10/
ping -c 4 198.51.100.10
openssl req -x509 -newkey rsa:2048 -nodes -keyout /tmp/obs-web.key -out /tmp/obs-web.crt -days 1 -subj "/CN=198.51.100.10"
sudo openssl s_server -accept 198.51.100.10:443 -cert /tmp/obs-web.crt -key /tmp/obs-web.key -www`,
        },
        {
          title: '逐段计数与 TLS 可见性核对（bash）',
          language: 'bash',
          code: `ip -s link show eth1
sudo tcpdump -i eth1 -nn -c 20 -w /tmp/obs-tls.pcap 'host 192.0.2.10 and host 198.51.100.10 and tcp port 443'
tcpdump -nn -r /tmp/obs-tls.pcap -c 20
tcpdump -nn -r /tmp/obs-tls.pcap -A -c 5`,
        },
      ],
      verification: [
        '业务正例：user-pc 访问 app 的 HTTP/HTTPS 与 ICMP 成功，配置镜像前后都成功。',
        '镜像正例：G0/0/23 观察口出现 G0/0/1 的双向副本，collector 抓包同时包含请求与响应。',
        '五元组正例：过滤 192.0.2.10 与 198.51.100.10 后只保留目标业务；过滤错误时抓包为空但观察口计数仍增长。',
        '故障一：源口改为空闲 G0/0/22 后业务仍通，collector 抓不到业务副本。',
        '故障二：仅 inbound 或仅 outbound 时业务仍通，但抓包缺少响应或请求一侧。',
        '故障三：shutdown G0/0/23 或移除 observe-port 后业务仍通，观察口副本与采集记录停止。',
        '恢复：源口与 both 恢复、观察口 undo shutdown 后，业务与双向副本同时回来；用新连接复测。',
        'TLS：HTTPS 抓包可见 IP、端口、握手与包长，应用数据仍是密文；不声称解密或看到明文。',
        '逐段计数：源口、观察口、collector 收包与 pcap 包数能定位第一处数量差，业务丢包与副本丢包分开记录。',
        '本课为 guide-only，未在指定平台实机执行；命令、关键字与计数回显以合法镜像版本为准。',
      ],
      expected: [
        '正常时业务通、双向副本完整；mirror 与 collector 不在转发路径上。',
        '仅 inbound 时只看到请求侧，响应侧缺失，业务仍正常。',
        '源口选错或观察口关闭时，业务仍然可用而观测完全缺失。',
        '观察口或 collector 过载时，采集到的副本少于业务实际，业务本身不受影响。',
        'TLS 抓包只能看到元数据与密文，不能据此还原应用层内容。',
        '采集器过滤过窄时，网卡计数增长但 pcap 与 SIEM 记录为空。',
      ],
      faults: [
        '把镜像源从 G0/0/1 改到空闲 G0/0/22，观察采集器是否还能看到业务流量，同时确认业务仍通。',
        '把 both 改为仅 inbound 或仅 outbound，观察请求与响应数量差异，同时确认业务仍通。',
        'shutdown 观察口 G0/0/23 或移除 observe-port 1，观察业务是否中断以及观测是否停止。',
        '把 collector 的 BPF 过滤写窄或写错，观察网卡计数与 pcap 记录的差异。',
      ],
      recovery: [
        '恢复 G0/0/1 的 port-mirroring to observe-port 1 both，确认观察口与 collector 重新收到双向副本。',
        'undo shutdown G0/0/23 并重新确认 observe-port 1 绑定，业务保持连通、观测恢复。',
        '恢复正确五元组过滤，用新 curl 或 ping 请求复测，确认请求与响应都出现。',
        '恢复后重复业务正例、观测正例与 TLS 边界检查，确认不是旧 pcap 或缓存造成的假恢复。',
      ],
      status: 'guide-only',
      statusNote: '2026-11-29 V0.5 升级；依据公开标准与厂商文档编写，尚未在指定平台实机执行；不声称全量捕获或解密 TLS。',
      sources: [
        { title: 'RFC 7011 Specification of the IP Flow Information Export Protocol', url: 'https://www.rfc-editor.org/rfc/rfc7011', note: '流观测与导出模型。' },
        { title: 'RFC 5424 The Syslog Protocol', url: 'https://www.rfc-editor.org/rfc/rfc5424', note: '日志采集与传输格式。' },
        { title: 'NIST SP 800-92 Guide to Computer Security Log Management', url: 'https://csrc.nist.gov/publications/detail/sp/800-92/final', note: '日志管理与关联实践。' },
        { title: '华为企业技术支持', url: 'https://info.support.huawei.com/', note: '交换机端口镜像配置入口。' },
      ],
    },
    challenges: [
      {
        id: 'obs-choice-down',
        kind: 'choice',
        reviewStepIds: ['obs-step-boundary'],
        prompt: '业务访问一直正常，但 sw-access 的观察口 G0/0/23 被 shutdown 后监控平台不再有新数据。按本课证据应怎样判断？',
        hint: '端口镜像与采集器是否参与业务转发决策？',
        options: [
          { id: 'a', label: '业务随之中断，先恢复观察口再查业务', explanation: '端口镜像只复制报文，不进入业务转发决策；观察口故障不会改变业务路径。' },
          { id: 'b', label: '业务正常，观测中断；问题在镜像或采集链路，不在业务转发', correct: true, explanation: '旁路观测故障只影响可见性；先确认业务正例仍成立，再沿观察口、collector 与 SIEM 找缺失。' },
          { id: 'c', label: '业务变慢但不断，说明镜像仍在工作', explanation: '观察口故障不会改变业务转发路径，也不代表副本仍在产生。' },
        ],
        explanation: '端口镜像属于旁路复制，观察口 shutdown 后业务仍按原路径转发；监控缺失要沿观察口、collector 与 SIEM 逐段查，而不是归因业务中断。',
      },
      {
        id: 'obs-open-three-breaks',
        kind: 'open',
        reviewStepIds: ['obs-step-mirror', 'obs-step-loss'],
        prompt: '业务通但监控平台没有日志，列出三个可能的断点及各自的验证方法。',
        hint: '从镜像源、镜像方向、观察口、采集器、SIEM 五个环节想。',
        explanation: '可能断点包括镜像源选错或方向只配了单侧、观察口或链路故障、采集器过滤或缓冲丢副本、SIEM 入库失败。验证方法是先用业务正例确认转发正常，再逐段对比 G0/0/1 源口计数、G0/0/23 观察口计数、collector 网卡与 pcap 计数、SIEM 索引；同时核对五元组过滤是否把目标业务滤掉。',
      },
    ],
    summary: [
      '业务转发路径与镜像副本路径相互独立。',
      '镜像要核对源接口 G0/0/1、观察口 G0/0/23 与 both 方向；mirror 与 collector 不在转发路径上。',
      '单向镜像只能看到一侧，五元组过滤决定副本里留下哪条业务。',
      '观察口容量不足或采集器缓冲不足会丢副本，业务本身不受影响。',
      '采集器与 SIEM 都可能让已到达的流量不可见，逐段计数才能定位。',
      'TLS 下只能看到元数据与握手，镜像不能解密应用数据。',
      '故障后业务仍通而观测缺失，恢复要同时确认业务正例与副本回来。',
    ],
    misconceptions: [
      { wrong: '业务正常就说明镜像配置正确。', right: '镜像路径独立，业务正常时镜像仍可能完全没产生副本。' },
      { wrong: '观察口 Down 会中断业务。', right: '端口镜像不参与转发，观察口故障只影响观测。' },
      { wrong: '采集器收到包就一定能在 SIEM 看到。', right: '采集器过滤、缓冲与 SIEM 入库都可能丢失数据。' },
      { wrong: '只配 inbound 也能还原完整会话。', right: 'inbound 只复制进入源口的请求侧，响应离开源口属于 outbound，需要 both 才完整。' },
      { wrong: '端口镜像能捕获全部流量。', right: '观察口容量、采集器缓冲与过滤都会丢副本，镜像不保证全量。' },
      { wrong: '抓到 HTTPS 包就能看到明文内容。', right: '镜像复制的是 TLS 密文，最多看到 IP、端口、握手元数据与包长，不能还原应用数据。' },
    ],
    sources: [
      { title: 'RFC 7011 Specification of the IP Flow Information Export Protocol', url: 'https://www.rfc-editor.org/rfc/rfc7011', note: '流观测与导出模型。' },
      { title: 'RFC 5424 The Syslog Protocol', url: 'https://www.rfc-editor.org/rfc/rfc5424', note: '日志采集与传输格式。' },
      { title: 'NIST SP 800-92 Guide to Computer Security Log Management', url: 'https://csrc.nist.gov/publications/detail/sp/800-92/final', note: '日志管理与关联实践。' },
      { title: '华为企业技术支持', url: 'https://info.support.huawei.com/', note: '交换机端口镜像配置入口。' },
    ],
    publicationStatus: 'published',
  },
  {
    id: 'l5-data-continuity',
    title: '跨域交换与灾备：回执、数据新鲜度和 RPO',
    question: '接口返回成功，数据为什么还是旧的？',
    level: 'L5',
    minutes: 55,
    goals: [
      '区分跨域任务受理、数据落库与复制完成三个阶段。',
      '解释摘要校验在完整性判断中的作用。',
      '说明 RPO 与 RTO 的差别以及复制延迟的影响。',
      '用校验值与复制位点证明主备数据是否一致。',
    ],
    prerequisites: ['l4-mpls-vpn'],
    topicIds: ['cross-domain', 'disaster-recovery', 'replication', 'integrity'],
    topologyId: 'topo-l5-data',
    steps: [
      {
        id: 'data-step-src',
        title: '源域应用与网关',
        plainText: '源域应用产生数据后，先交给源侧网关。网关负责打包、计算摘要并提交交换任务。',
        professionalText: '源侧网关把待交换数据封装为任务，附加摘要与元数据。提交成功只代表任务被受理，不代表目标已写入。',
        focusNodeIds: ['src-app', 'src-gw'],
        focusEdgeIds: ['data-app-srcgw'],
        evidenceText: '在源侧网关查看任务编号、摘要值与提交时间。',
        directionHints: ['先看任务是否生成', '再看摘要是否计算'],
      },
      {
        id: 'data-step-gate',
        title: '受控交换与闸门',
        plainText: '跨域网关按策略检查任务，决定是否允许通过。单向交换只允许数据从源域流向目标域。',
        professionalText: '跨域交换通常包含内容检查、格式校验与审批。闸门是策略执行点，可能因格式或策略拒绝任务。',
        focusNodeIds: ['src-gw', 'gate', 'dst-gw'],
        focusEdgeIds: ['data-srcgw-gate', 'data-gate-dstgw'],
        evidenceText: '在闸门日志中确认任务通过或拒绝，以及拒绝原因。',
        directionHints: ['看审批状态', '看方向是否被允许'],
      },
      {
        id: 'data-step-stage',
        title: '暂存区不是数据库',
        plainText: '数据通过闸门后先落到目标域暂存区。暂存成功只说明文件到了，不代表已经写入业务数据库。',
        professionalText: '暂存区用于隔离交换与入库两个阶段，便于重试与校验。入库程序从暂存区读取、校验摘要后再提交数据库。',
        focusNodeIds: ['dst-gw', 'stage'],
        focusEdgeIds: ['data-dstgw-stage'],
        evidenceText: '对比暂存区文件数量与摘要值，确认文件完整到达。',
        directionHints: ['先看文件是否到达', '再看摘要是否一致'],
      },
      {
        id: 'data-step-commit',
        title: '数据库提交',
        plainText: '入库程序把暂存数据写入主库。提交成功后，主库才拥有新数据。',
        professionalText: '入库包含解析、事务提交与错误回滚。部分失败可能留下不完整数据，需要幂等与重试机制。',
        focusNodeIds: ['stage', 'db-primary'],
        focusEdgeIds: ['data-stage-db'],
        evidenceText: '在主库查询本次任务对应的记录与提交时间，确认事务已提交。',
        directionHints: ['看记录是否存在', '看事务是否提交'],
      },
      {
        id: 'data-step-repl',
        title: '复制延迟与新鲜度',
        plainText: '主库写入后还要复制到备库。复制有延迟，读备库时可能读到旧数据。',
        professionalText: '异步复制下，备库落后主库一段时间。RPO 描述可容忍的数据丢失量，复制延迟直接影响实际 RPO。',
        focusNodeIds: ['db-primary', 'db-standby'],
        focusEdgeIds: ['data-db-repl'],
        evidenceText: '在主库查看当前位点，在备库查看已应用位点，计算两者差距。',
        directionHints: ['先看主库位点', '再看备库位点'],
      },
      {
        id: 'data-step-receipt',
        title: '回执不等于落库',
        plainText: '接口返回 202 只表示任务已受理。要确认数据可用，必须继续核对落库与复制两个阶段。',
        professionalText: '202 Accepted 是受理语义，不是完成语义。完整证据链应包含任务受理、闸门通过、暂存校验、数据库提交与复制位点。',
        focusNodeIds: ['src-app', 'stage', 'db-primary', 'db-standby'],
        focusEdgeIds: ['data-app-srcgw', 'data-stage-db', 'data-db-repl'],
        evidenceText: '按任务编号串联五段证据，确认每一段都有明确结论。',
        directionHints: ['受理只是第一步', '落库与复制要分别确认'],
      },
    ],
    why: [
      {
        heading: '成功回执的含义',
        paragraphs: [
          '接口返回成功往往只表示请求被接收并进入处理队列。真正写入数据库可能发生在几秒甚至几分钟后。',
          '把受理当成完成，会让查询方在数据尚未落库时读到旧值。',
        ],
        bullets: ['202 表示受理', '落库是独立阶段', '复制又是下一阶段'],
      },
      {
        heading: 'RPO 与 RTO 不是一回事',
        paragraphs: [
          'RPO 描述灾难发生时最多丢失多少数据，RTO 描述业务恢复需要多长时间。',
          '复制延迟越大，实际可达到的 RPO 越差。灾备演练要同时测量两者。',
        ],
      },
    ],
    theory: [
      {
        heading: '跨域交换的三个阶段',
        paragraphs: [
          '第一阶段是任务受理与打包，第二阶段是闸门检查与传输，第三阶段是暂存、校验与入库。',
          '每个阶段都应有独立的状态与证据，不能用一个成功标志概括。',
        ],
        bullets: ['受理', '交换', '入库'],
      },
      {
        heading: '摘要与完整性',
        paragraphs: [
          '摘要把任意长度内容映射为固定长度值，内容改变则摘要改变。',
          '摘要用于发现传输损坏或篡改，但不能证明来源身份，身份需要签名。',
        ],
      },
      {
        heading: '复制与 RPO',
        paragraphs: [
          '异步复制下备库落后主库，落后时间决定可能丢失的数据量。',
          '同步复制可以降低 RPO，但会增加主库写入延迟。',
        ],
        bullets: ['异步复制有延迟', '同步复制增加写入开销', 'RPO 由复制方式决定'],
      },
    ],
    proTheory: [
      {
        heading: '幂等与重试',
        paragraphs: [
          '跨域任务可能因超时重试，入库必须按任务编号做幂等处理，避免重复写入。',
          '幂等键应来自源侧任务标识，而不是随机生成。',
        ],
      },
      {
        heading: '复制位点与一致性证明',
        paragraphs: [
          '主库的日志位点与备库已应用位点可以直接比较，位点一致说明备库已追上。',
          '仅比较行数不足以保证一致，还要比较校验值或关键字段。',
        ],
        bullets: ['位点比较', '校验值比较', '行数只是粗判'],
      },
      {
        heading: '回执语义与状态机',
        paragraphs: [
          '任务状态机应区分受理、传输中、已暂存、已入库、已复制。',
          '对外只返回“成功”会掩盖中间失败，应按阶段暴露状态。',
        ],
      },
    ],
    lab: {
      platform: 'Linux 隔离虚拟机',
      devices: ['Linux 虚拟机 src-gw-01，模拟源域网关', 'Linux 虚拟机 dst-gw-01，模拟目标域网关', '两台虚拟机之间的隔离虚拟网络', '本地文件与校验工具'],
      versions: '以合法取得且受支持的镜像版本为准',
      requirements: [
        '两台虚拟机位于隔离网络，仅传输合成测试文件。',
        '使用 sha256sum 校验文件完整性，使用 rsync 模拟受控传输。',
        '该实验替代跨域闸门，仅演示暂存、校验与复制延迟，不对应任何真实交换设备。',
        '本课拓扑用于机制示意；实验地址以本实验列表为准，二者不要求逐节点相同。',
      ],
      addressing: [
        '源域 192.0.2.0/24，src-gw-01 使用 192.0.2.10。',
        '目标域 198.51.100.0/24，dst-gw-01 使用 198.51.100.10。',
        '管理侧 203.0.113.0/24，管理终端使用 203.0.113.20。',
      ],
      tasks: [
        {
          title: '生成并校验源文件',
          steps: [
            '在源域生成一个合成数据文件。',
            '计算文件的 SHA-256 摘要并记录。',
            '把文件放入待发送目录。',
            '确认源侧摘要与文件大小。',
          ],
          observe: '记录源文件摘要，作为后续完整性比对基线。',
        },
        {
          title: '传输到暂存区',
          steps: [
            '使用 rsync 把文件传到目标域暂存目录。',
            '在目标域重新计算摘要。',
            '对比源侧与目标侧摘要。',
            '确认文件已完整到达暂存区。',
          ],
          observe: '确认暂存成功不等于数据库已更新。',
        },
        {
          title: '模拟入库与复制延迟',
          steps: [
            '把暂存文件导入模拟数据库表。',
            '在模拟主库记录当前位点。',
            '延迟一段时间后再更新模拟备库。',
            '对比主备位点与记录内容。',
          ],
          observe: '记录主备位点差距，理解复制延迟如何影响数据新鲜度。',
        },
      ],
      commands: [
        {
          title: '摘要计算与校验',
          language: 'bash',
          code: `sha256sum payload.bin
sha256sum payload.bin > payload.sha256
sha256sum -c payload.sha256`,
        },
        {
          title: '受控传输与暂存',
          language: 'bash',
          code: `rsync -av --checksum payload.bin dst-gw-01:/srv/stage/
ssh dst-gw-01 'sha256sum /srv/stage/payload.bin'`,
        },
        {
          title: '复制延迟观察示例',
          language: 'bash',
          code: `psql -h 198.51.100.10 -U app -c "SELECT now() - pg_last_xact_replay_timestamp() AS lag;"
psql -h 198.51.100.10 -U app -c "SELECT count(*) FROM demo_task;"`,
        },
        {
          title: '任务回执示例',
          language: 'json',
          code: `{
  "task_id": "demo-0001",
  "accepted": true,
  "staged": true,
  "stored": false,
  "sha256": "示例摘要值",
  "note": "受理与落库为不同阶段"
}`,
        },
      ],
      verification: [
        '源文件与暂存文件的 SHA-256 摘要一致。',
        '暂存完成后模拟数据库尚未出现新记录。',
        '入库后主库可查询到任务编号对应记录。',
        '备库位点落后主库时，查询备库得到旧数据。',
      ],
      expected: [
        '摘要一致但数据库未更新时，数据仍不可用。',
        '复制延迟期间读取备库会得到旧值。',
        '文件被篡改一个字节后摘要立即变化。',
      ],
      faults: [
        '修改暂存文件一个字节，重新校验摘要。',
        '暂停模拟复制，观察备库位点停止前进。',
      ],
      recovery: [
        '重新传输正确文件后，确认摘要恢复一致并可入库。',
        '恢复复制后等待备库位点追上主库，再验证查询结果。',
      ],
      status: 'guide-only',
      statusNote: '依据公开标准与厂商文档编写，尚未在指定平台实机执行。',
      sources: [
        { title: 'RFC 7231 HTTP/1.1 Semantics and Content', url: 'https://www.rfc-editor.org/rfc/rfc7231' },
        { title: 'NIST SP 800-34 Contingency Planning Guide for Federal Information Systems', url: 'https://csrc.nist.gov/publications/detail/sp/800-34/rev-1/final' },
        { title: '国家标准全文公开系统', url: 'https://openstd.samr.gov.cn/bzgk/gb/index' },
        { title: 'EVE-NG How-To 文档', url: 'https://www.eve-ng.net/index.php/documentation/howtos/' },
      ],
    },
    challenges: [
      {
        id: 'data-choice-202',
        kind: 'choice',
        reviewStepIds: ['data-step-receipt'],
        prompt: '接口返回 202 Accepted，说明什么？',
        hint: '202 是完成还是受理？',
        options: [
          { id: 'a', label: '数据已经写入主库', explanation: '202 不保证落库，只表示请求被受理。' },
          { id: 'b', label: '请求已被受理，处理可能尚未完成', correct: true, explanation: '受理语义与完成语义不同，落库与复制需要另行确认。' },
          { id: 'c', label: '数据已经复制到备库', explanation: '复制发生在落库之后，202 不覆盖该阶段。' },
        ],
        explanation: '202 表示受理，不表示处理完成，更不表示备库已同步。',
      },
      {
        id: 'data-open-consistency',
        kind: 'open',
        reviewStepIds: ['data-step-commit', 'data-step-repl'],
        prompt: '如何证明主备数据一致？给出至少两种证据并说明局限。',
        hint: '位点、摘要、行数分别能说明什么？',
        explanation: '可以比较主备复制位点，直接说明备库是否追上；也可以比较关键表的校验值或摘要。行数一致只是粗判，无法发现内容差异。位点一致也不能替代业务层校验。',
      },
    ],
    summary: [
      '跨域任务分为受理、交换、暂存、入库、复制多个阶段。',
      '202 回执只表示受理，不代表落库。',
      '摘要用于完整性校验，不用于身份认证。',
      'RPO 与 RTO 分别描述数据丢失容忍度与恢复时间。',
    ],
    misconceptions: [
      { wrong: '接口返回成功就说明数据已落库。', right: '成功可能只是受理，落库与复制是后续阶段。' },
      { wrong: '摘要一致就说明数据可信。', right: '摘要只能发现内容变化，来源身份需要签名验证。' },
      { wrong: '主备行数一致就说明数据完全一致。', right: '行数一致无法发现字段内容差异，需要校验值或位点比较。' },
    ],
    sources: [
      { title: 'RFC 7231 HTTP/1.1 Semantics and Content', url: 'https://www.rfc-editor.org/rfc/rfc7231', note: '202 Accepted 的受理语义。' },
      { title: 'HTTP 状态码 202 Accepted', url: 'https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Status/202', note: '202 的通俗说明。' },
      { title: 'NIST SP 800-34 Contingency Planning Guide for Federal Information Systems', url: 'https://csrc.nist.gov/publications/detail/sp/800-34/rev-1/final', note: '灾备与恢复目标概念。' },
      { title: '国家标准全文公开系统', url: 'https://openstd.samr.gov.cn/bzgk/gb/index', note: '灾难恢复相关国家标准检索入口。' },
    ],
    publicationStatus: 'published',
  },
  {
    id: 'l5-signature',
    title: '证书、签名与验签：内容没变，为什么验签失败',
    question: '文件能下载、TLS 也正常，为什么签名校验仍失败？',
    level: 'L5',
    minutes: 50,
    goals: [
      '区分摘要、签名、证书与信任锚四个概念。',
      '说明证书链校验中有效期、用途与主体的作用。',
      '用 OpenSSL 完成签名、篡改与验签的完整流程。',
      '判断验签失败应优先检查哪一类条件。',
    ],
    prerequisites: ['l5-zero-trust'],
    topicIds: ['pki', 'digital-signature', 'openssl', 'tls'],
    topologyId: 'topo-l5-signature',
    steps: [
      {
        id: 'sig-step-digest',
        title: '摘要先压缩内容',
        plainText: '签名并不直接对整份文件加密，而是先对文件计算摘要，再对摘要做签名。内容变一个字节，摘要就会变。',
        professionalText: '摘要算法把任意长度输入映射为固定长度输出，具备抗碰撞特性。签名操作作用于摘要，而不是原始内容。',
        focusNodeIds: ['signer', 'doc-store'],
        focusEdgeIds: ['sig-signer-store'],
        evidenceText: '对同一文件计算摘要，修改一个字节后再次计算，比较两次结果。',
        directionHints: ['先算原文摘要', '再算篡改后摘要'],
      },
      {
        id: 'sig-step-sign',
        title: '签名使用私钥',
        plainText: '签名者用私钥对摘要签名，任何人用对应公钥都能验证。私钥只留在签名者一侧。',
        professionalText: '非对称签名中，私钥用于生成签名，公钥用于验证。签名值绑定摘要与私钥，内容改变后原签名不再匹配。',
        focusNodeIds: ['signer', 'hsm'],
        focusEdgeIds: ['sig-signer-hsm'],
        evidenceText: '确认签名操作使用的是签名者私钥，且私钥未离开受控环境。',
        directionHints: ['看私钥来源', '看签名算法'],
      },
      {
        id: 'sig-step-chain',
        title: '证书链与信任锚',
        plainText: '验证者不只知道公钥，还要确认这个公钥属于谁。证书链从签名者证书一路验证到受信任的根。',
        professionalText: '证书链校验包括签名验证、有效期、基本用途与主体名称。信任锚是验证者预先信任的根证书。',
        focusNodeIds: ['verifier', 'ca', 'ra'],
        focusEdgeIds: ['sig-verifier-ca', 'sig-ra-ca'],
        evidenceText: '在验证者上构建证书链，确认每一级签名与有效期都可验证。',
        directionHints: ['从叶子到根', '逐级校验签名'],
      },
      {
        id: 'sig-step-roles',
        title: 'RA、CA 与 HSM 的职责',
        plainText: 'RA 负责受理与身份核验，CA 负责签发证书，HSM 负责保护密钥。三者分工让签发流程可审计。',
        professionalText: 'RA 收集申请并核验身份，CA 根据策略签发证书，HSM 在受控边界内执行密钥操作。职责分离降低单点失守风险。',
        focusNodeIds: ['ra', 'ca', 'hsm'],
        focusEdgeIds: ['sig-signer-ra', 'sig-ra-ca', 'sig-ca-hsm'],
        evidenceText: '查看签发记录中的申请、核验与签发三个环节是否可追溯。',
        directionHints: ['先看申请', '再看核验', '最后看签发'],
      },
      {
        id: 'sig-step-verify',
        title: '验签失败先查什么',
        plainText: '验签失败可能来自内容变化、签名值错误、公钥不匹配，也可能来自证书过期或用途不符。先确认内容摘要，再检查证书条件，并分清签名命令与证书校验命令。',
        professionalText: 'openssl dgst -sha256 -verify 只重算摘要并验证签名数学关系，不检查证书有效期、用途或证书链。证书有效期、用途与链要另用 openssl verify 或 openssl x509 -purpose 检查。两类检查都通过，才能说明内容来源可信且证书当时可用。',
        focusNodeIds: ['verifier', 'doc-store', 'ca'],
        focusEdgeIds: ['sig-verifier-store', 'sig-verifier-ca'],
        evidenceText: '分别运行 dgst 验签与 openssl verify、openssl x509 -purpose，记录签名数学结果与证书条件，定位第一处失败。',
        directionHints: ['先内容后签名', '再单独校验证书链', 'dgst 不查有效期'],
      },
      {
        id: 'sig-step-boundary',
        title: '传输成功不等于内容可信',
        plainText: 'TLS 保护的是传输通道，签名保护的是内容来源与完整性。文件能下载、TLS 正常，都不能替代业务签名校验。',
        professionalText: 'TLS 证书用于证明服务端身份并加密通道，业务签名用于证明文件由谁签发且未被修改。两者证书、密钥与用途都不同。',
        focusNodeIds: ['signer', 'verifier', 'doc-store'],
        focusEdgeIds: ['sig-signer-store', 'sig-verifier-store'],
        evidenceText: '对比 TLS 证书主体与业务签名证书主体，确认二者不是同一套信任关系。',
        directionHints: ['先分清 TLS 证书', '再分清业务签名证书'],
      },
    ],
    why: [
      {
        heading: '为什么 TLS 正常仍验签失败',
        paragraphs: [
          'TLS 只保证你与服务器之间的通道是加密且服务端身份可信的。它不保证服务器上的文件没有被替换。',
          '业务签名校验的是文件本身与签发者，和传输通道是两套独立机制。',
        ],
        bullets: ['TLS 保护通道', '签名保护内容', '两者证书不同'],
      },
      {
        heading: '验签失败不是单一原因',
        paragraphs: [
          '内容被修改、签名值与文件不匹配、公钥不属于该签名者，会让 openssl dgst 验签失败；证书过期或用途不符则由 openssl verify 或 openssl x509 -purpose 报出。',
          'dgst 只验证签名数学关系，不读取证书有效期或证书链。Verified OK 只代表签名与内容、公钥匹配，不代表证书仍在有效期或用途正确。',
        ],
      },
    ],
    theory: [
      {
        heading: '摘要与签名',
        paragraphs: [
          '摘要把内容压缩为固定长度值，签名用私钥对摘要运算。',
          '验证者用公钥验证签名，并自行重算摘要，两者都匹配才算通过。',
          'openssl dgst -sha256 -verify 只完成这一步，不检查证书有效期、用途与链。',
        ],
        bullets: ['摘要抗碰撞', '私钥签名', '公钥验证', 'dgst 不校验证书有效期'],
      },
      {
        heading: '证书与信任锚',
        paragraphs: [
          '证书把公钥与主体绑定，并由上级 CA 签名。验证者沿证书链向上直到信任锚。',
          '链上任一级过期、用途不符或签名无效，整条链都不能通过。',
        ],
        bullets: ['主体与公钥绑定', '逐级签名', '信任锚预先配置'],
      },
      {
        heading: '签名与加密的区别',
        paragraphs: [
          '签名使用私钥生成、公钥验证，目的是来源认证与完整性。加密使用公钥加密、私钥解密，目的是保密性。',
          '同一套密钥可以参与两种操作，但目的与验证方式不同。',
        ],
        bullets: ['签名不提供保密性', '加密不证明来源', '用途字段要区分'],
      },
    ],
    proTheory: [
      {
        heading: '证书用途与扩展',
        paragraphs: [
          '证书的基本用途约束它可以用于签名还是加密。用途不符时，即使签名数学上正确也应拒绝。',
          '扩展密钥用途进一步限定场景，例如仅用于 TLS 服务端认证。',
          'openssl dgst 不读取证书用途；要确认用途，使用 openssl x509 -in signer.crt -noout -purpose 或让 openssl verify 按用途校验。',
        ],
      },
      {
        heading: '密钥保护与 HSM',
        paragraphs: [
          '签名私钥泄露等同于身份被冒用。HSM 在受控边界内执行签名，私钥不以明文导出。',
          '密钥生命周期包括生成、使用、轮换与销毁，每一步都要有审计。',
        ],
        bullets: ['私钥不出边界', '操作留痕', '定期轮换'],
      },
      {
        heading: '时间与吊销',
        paragraphs: [
          '证书有效期之外不能使用。吊销状态还需要通过 CRL 或 OCSP 检查。',
          '只检查有效期不检查吊销，会接受已被撤销的证书。',
        ],
      },
    ],
    lab: {
      platform: 'Linux 隔离虚拟机',
      devices: ['Linux 隔离主机，运行 OpenSSL 3.0.13', 'signer 与 verifier 角色用同一主机上的临时目录模拟', '运行结束自动清理临时合成文件与密钥'],
      versions: 'OpenSSL 3.0.13',
      requirements: [
        '使用 OpenSSL 3.0.13，签名算法为 RSA-2048 与 SHA-256。',
        '所有密钥与证书仅用于隔离实验，运行结束即丢弃，不写入任何真实私钥。',
        '文件为合成文本，不包含任何真实数据。',
        '签名验证与证书链检查分开执行，不把 dgst 的结果当作有效期结论。',
        '本课拓扑用于机制示意；实验地址以本实验列表为准，二者不要求逐节点相同。',
      ],
      addressing: [
        '脚本全部在本机临时目录完成，不需要网络地址。',
        '若扩展为双机演示，可用 192.0.2.0/24 与 198.51.100.0/24 作为 RFC 5737 文档示例网段。',
      ],
      tasks: [
        {
          title: '生成密钥与自签名证书',
          steps: [
            '在隔离主机临时目录生成 RSA-2048 私钥。',
            '生成自签名证书并设置主体名称与 365 天有效期。',
            '导出证书中的公钥为 signer.pub。',
            '记录证书主体与有效期。',
          ],
          observe: '确认私钥只留在临时目录，验签只使用 signer.pub。',
        },
        {
          title: '签名与验签',
          steps: [
            '对合成文件计算 SHA-256 摘要并生成签名。',
            '使用 signer.pub 对原文验签。',
            '确认输出 Verified OK。',
            '用 sha256sum 记录原文与篡改文件摘要。',
          ],
          observe: '确认签名文件与原文、公钥三者匹配时验签通过。',
        },
        {
          title: '篡改、错误公钥与证书有效期',
          steps: [
            '复制一份文件并追加一个字节。',
            '用原签名对新文件验签，记录 bad signature。',
            '用另一对 RSA-2048 密钥的公钥验签，记录 invalid padding 或 data too large for modulus。',
            '运行 openssl verify -CAfile signer.crt signer.crt，记录 signer.crt: OK。',
            '用 -attime 模拟当前时间加 370 天，记录 certificate has expired。',
          ],
          observe: '区分 dgst 的签名数学验证与 openssl verify 的证书链、有效期校验。',
        },
      ],
      commands: [
        {
          title: '生成密钥、证书与签名',
          language: 'bash',
          code: `openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out signer.key
openssl req -new -x509 -key signer.key -sha256 -days 365 -subj "/CN=Demo Signer/O=Example Lab" -out signer.crt
openssl dgst -sha256 -sign signer.key -out payload.sig payload.bin`,
        },
        {
          title: '验签与篡改验证',
          language: 'bash',
          code: `openssl dgst -sha256 -verify <(openssl x509 -in signer.crt -pubkey -noout) -signature payload.sig payload.bin
cp payload.bin payload-tampered.bin
printf 'x' >> payload-tampered.bin
openssl dgst -sha256 -verify <(openssl x509 -in signer.crt -pubkey -noout) -signature payload.sig payload-tampered.bin`,
        },
        {
          title: '查看证书信息',
          language: 'bash',
          code: `openssl x509 -in signer.crt -noout -subject -issuer -dates
openssl x509 -in signer.crt -noout -text | grep -A1 "Key Usage"`,
        },
        {
          title: '当前证书校验与用途查看',
          language: 'bash',
          code: `openssl verify -CAfile signer.crt signer.crt
openssl x509 -in signer.crt -noout -purpose`,
        },
        {
          title: '模拟 +370 天后的证书过期检查',
          language: 'bash',
          code: `openssl verify -CAfile signer.crt -attime $(( $(date +%s) + 370 * 86400 )) signer.crt`,
        },
      ],
      verification: [
        '原文与签名文件匹配时，openssl dgst -sha256 -verify 输出 Verified OK。',
        '修改文件一个字节后，dgst 输出 Verification failure 与 bad signature。',
        '使用另一对密钥的公钥时，dgst 输出 Verification failure 与 invalid padding（或 data too large for modulus）。',
        'openssl verify -CAfile signer.crt signer.crt 输出 signer.crt: OK。',
        'openssl verify -CAfile signer.crt -attime <当前时间+370天> signer.crt 输出 error 10 at 0 depth lookup: certificate has expired。',
        'dgst 的 Verified OK 不包含有效期、用途或链结论，必须由 openssl verify 与 openssl x509 -purpose 单独给出。',
      ],
      expected: [
        '内容变化会导致摘要变化，原签名不再匹配，dgst 输出 Verification failure。',
        '公钥不匹配时验签失败，与内容是否完整无关。',
        '签名数学正确不代表证书有效：dgst 不检查有效期，openssl verify -attime 才会报告 certificate has expired。',
        '证书链检查通过只说明当前时间下有效期与链成立，用途仍需 openssl x509 -purpose 或按用途调用 openssl verify 确认。',
      ],
      faults: [
        '替换为另一对密钥生成的公钥，观察 dgst 报 invalid padding 或 data too large for modulus。',
        '误以为 dgst 会检查证书过期：dgst 仍可能输出 Verified OK，过期只能由 openssl verify -attime 发现。',
        '使用用途不符的证书时，dgst 不会报错，需用 openssl x509 -purpose 或按用途调用 openssl verify。',
      ],
      recovery: [
        '恢复原文与正确公钥后，dgst 验签重新输出 Verified OK。',
        '签名验证通过后，仍需单独运行 openssl verify 检查有效期与链，并用 openssl x509 -purpose 检查用途。',
      ],
      status: 'verified',
      checkedAt: '2026-11-28',
      statusNote: '已在 Linux 隔离环境用 OpenSSL 3.0.13 执行，原文验签成功、篡改和错误公钥失败、+370 天证书链检查显示过期；未在 eNSP/EVE-NG 执行。',
      sources: [
        { title: 'RFC 8017 PKCS #1 RSA Cryptography Specifications Version 2.2', url: 'https://www.rfc-editor.org/rfc/rfc8017' },
        { title: 'RFC 5280 Internet X.509 Public Key Infrastructure Certificate and CRL Profile', url: 'https://www.rfc-editor.org/rfc/rfc5280' },
        { title: 'OpenSSL dgst 手册', url: 'https://openssl.org/docs/man3.1/man1/openssl-dgst.html' },
        { title: '国家标准全文公开系统', url: 'https://openstd.samr.gov.cn/bzgk/gb/index' },
      ],
    },
    challenges: [
      {
        id: 'sig-choice-first',
        kind: 'choice',
        reviewStepIds: ['sig-step-digest', 'sig-step-verify'],
        prompt: '验签失败时，最先应该核对哪一项？',
        hint: '签名是对什么做的运算？',
        options: [
          { id: 'a', label: '文件内容是否与签名时一致', correct: true, explanation: '签名绑定摘要，内容变化是最直接的原因。' },
          { id: 'b', label: '服务器磁盘型号', explanation: '磁盘型号与签名校验无关。' },
          { id: 'c', label: 'TLS 会话是否复用', explanation: 'TLS 会话复用不影响业务签名。' },
        ],
        explanation: '先确认内容与签名是否对应，再检查公钥、证书链与用途。',
      },
      {
        id: 'sig-open-tls-vs-signature',
        kind: 'open',
        reviewStepIds: ['sig-step-chain', 'sig-step-boundary'],
        prompt: 'TLS 证书与业务签名证书是不是同一件事？说明它们在信任关系中的作用。',
        hint: '一个保护通道，一个保护内容。',
        explanation: '不是同一件事。TLS 证书证明服务端身份并参与通道加密，业务签名证书证明文件签发者与完整性。两者证书、密钥、用途与信任链都独立。',
      },
    ],
    summary: [
      '签名作用于摘要，内容变化会直接导致验签失败。',
      'openssl dgst 只验证签名数学关系，证书有效期、用途与链需用 openssl verify 或 openssl x509 -purpose 单独校验。',
      '证书链校验包括签名、有效期、用途与主体。',
      '私钥用于签名，公钥用于验证，私钥应受 HSM 保护。',
      'TLS 保护传输通道，签名保护内容来源与完整性。',
    ],
    misconceptions: [
      { wrong: 'TLS 正常就说明文件可信。', right: 'TLS 只保护通道，文件本身仍需业务签名校验。' },
      { wrong: '签名正确就说明证书一定有效。', right: '证书还要校验有效期、用途、主体与吊销状态。' },
      { wrong: 'dgst 验签通过就说明证书未过期且用途正确。', right: 'dgst 只验证签名数学关系，有效期、用途与链要用 openssl verify 或 openssl x509 -purpose 单独检查。' },
      { wrong: '签名和加密是同一件事。', right: '签名证明来源与完整性，加密提供保密性，目的不同。' },
    ],
    sources: [
      { title: 'RFC 8017 PKCS #1 RSA Cryptography Specifications Version 2.2', url: 'https://www.rfc-editor.org/rfc/rfc8017', note: 'RSA 签名与填充方案。' },
      { title: 'RFC 5280 Internet X.509 Public Key Infrastructure Certificate and CRL Profile', url: 'https://www.rfc-editor.org/rfc/rfc5280', note: '证书链、有效期与用途。' },
      { title: 'RFC 5652 Cryptographic Message Syntax', url: 'https://www.rfc-editor.org/rfc/rfc5652', note: '签名内容封装标准。' },
      { title: 'OpenSSL dgst 手册', url: 'https://openssl.org/docs/man3.1/man1/openssl-dgst.html', note: '摘要与签名命令参考。' },
      { title: 'OpenSSL x509 手册', url: 'https://openssl.org/docs/man3.1/man1/openssl-x509.html', note: '证书查看与校验。' },
    ],
    publicationStatus: 'published',
  },
]