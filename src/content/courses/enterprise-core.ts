import type { Course } from '../../domain/types'

export const enterpriseCoreCourses: Course[] = [
  {
    id: 'l3-bgp-basics',
    title: 'BGP 基础与路由策略：邻居 Up 了，路由为什么没来？',
    question: 'BGP 邻居 Established，目标前缀为什么仍不在路由表？',
    level: 'L3',
    minutes: 55,
    goals: [
      '说明企业边界 AS 65010 与上游 AS 65020 的设备角色，以及 eBGP 直连邻居与 TCP 179 的关系。',
      '解释 network 依赖本地 RIB 精确匹配，邻居 Established 不代表前缀已生成、已发送或已安装。',
      '区分 BGP 表、IP 路由表与 AS_PATH、NEXT_HOP，说明只有 best 路由进入转发。',
      '用 ip-prefix 与 route-policy 控制出方向，只允许业务前缀，说明管理前缀留在本地而上游不可见。',
      '用删除 network 与 shutdown 业务接口两个故障定位第一处缺失，并验证双向回程恢复。',
    ],
    prerequisites: ['l3-ospf-convergence'],
    topicIds: ['bgp', 'routing-policy', 'as-path', 'next-hop'],
    topologyId: 'topo-l3-bgp',
    steps: [
      {
        id: 'bgp-step-roles',
        title: 'AS 与设备角色：先确认谁在哪个自治系统',
        plainText: 'pc-a 与 srv-b 是业务端点，ent-r1 是企业边界路由器，isp-r2 是上游路由器。ent-r1 在 AS 65010，isp-r2 在 AS 65020，两边通过一条直连链路交换 IPv4 单播路由。',
        professionalText: 'eBGP 用于不同自治系统之间交换 IPv4 单播路由，邻居由对端接口地址和对方 AS 号共同确定。本课 ent-r1 的 G0/0/1 203.0.113.1/30 与 isp-r2 的 G0/0/0 203.0.113.2/30 直连，AS 65010 与 AS 65020 构成一条 eBGP 边界。pc-a 与 srv-b 不运行 BGP，只把流量交给各自的默认网关。',
        focusNodeIds: ['pc-a', 'ent-r1', 'isp-r2', 'srv-b'],
        focusEdgeIds: ['bgp-pc-r1', 'bgp-r1-r2', 'bgp-r2-srv'],
        evidenceText: '在 ent-r1 与 isp-r2 上查看接口地址与 BGP 邻居配置，确认 AS 号、对端地址和直连链路一一对应。',
        directionHints: ['先看端点与默认网关', '再看两台路由器的 AS 与直连接口', '最后看 eBGP 邻居指向谁'],
      },
      {
        id: 'bgp-step-ebgp',
        title: '建立 eBGP 邻居：TCP 179 先通',
        plainText: '两台路由器用 TCP 179 建立 BGP 会话。ent-r1 指向 203.0.113.2、声明对方 AS 65020；isp-r2 指向 203.0.113.1、声明对方 AS 65010。两边地址与 AS 号都匹配后，邻居才进入 Established。',
        professionalText: 'eBGP 邻居默认使用直连接口的地址建立 TCP 会话，目的端口为 179。邻居状态从 Idle、Connect/Active 推进到 OpenSent、OpenConfirm，最后 Established；AS 号不匹配、地址不可达或 TCP 179 被阻断会停在中间状态。本课两端直连，源地址就是接口地址，不需要多跳或更新源地址配置。',
        focusNodeIds: ['ent-r1', 'isp-r2'],
        focusEdgeIds: ['bgp-r1-r2'],
        evidenceText: '在两端执行 display bgp peer，确认 State 为 Established，并核对 Peer、AS 与 Local AS。',
        directionHints: ['先确认直连地址可达', '再核对双方 AS 号', '最后看会话是否 Established'],
      },
      {
        id: 'bgp-step-network-rib',
        title: 'network 依赖本地 RIB：不是写一行就宣告',
        plainText: 'ent-r1 用 network 宣告 192.0.2.0/24 与 203.0.113.100/32。只有本地 IP 路由表里存在与掩码完全一致的前缀时，network 才会生成 BGP 路由。业务接口 shutdown 后直连路由消失，network 也随之失效。',
        professionalText: 'BGP 的 network 命令把本地 RIB 中已存在的前缀引入 BGP 表，前缀与掩码必须精确匹配；它不会凭配置凭空产生路由。本课 192.0.2.0/24 来自 ent-r1 G0/0/0 的直连，203.0.113.100/32 来自 LoopBack1。接口 down 或直连路由被删除时，本地 RIB 条目消失，BGP 向邻居撤回对应前缀。',
        focusNodeIds: ['ent-r1', 'pc-a', 'srv-b'],
        focusEdgeIds: ['bgp-pc-r1', 'bgp-r1-r2'],
        evidenceText: '在 ent-r1 上对比 display ip routing-table 与 display bgp routing-table，确认两条 network 前缀在本地 RIB 中存在，并在 BGP 表中由本地始发。',
        directionHints: ['先看本地 RIB 是否有精确前缀', '再看 BGP 表是否生成', '最后看邻居是否收到'],
      },
      {
        id: 'bgp-step-tables',
        title: 'BGP 表、IP 路由表、AS_PATH 与 NEXT_HOP',
        plainText: 'BGP 表里有一条路由，不代表它已经进入 IP 路由表。只有标记为最优的路由才会安装，安装后还要有可达的下一跳。isp-r2 从 ent-r1 收到的 192.0.2.0/24，AS_PATH 为 65010，NEXT_HOP 为 203.0.113.1。',
        professionalText: 'BGP 表保存候选路由与属性，IP 路由表保存最终参与转发的条目；BGP best 路由在与其他协议比较后安装。eBGP 收到的路由会在 AS_PATH 前加入对端 AS，AS_PATH 含本 AS 号时被丢弃以防环。eBGP 的 NEXT_HOP 默认为对端接口地址，下一跳不可达时路由不会优选或安装。',
        focusNodeIds: ['ent-r1', 'isp-r2'],
        focusEdgeIds: ['bgp-r1-r2'],
        evidenceText: '在 isp-r2 上查看 192.0.2.0/24 的 AS_PATH 与 NEXT_HOP，再对照 IP 路由表是否安装；在 ent-r1 上对 198.51.100.0/24 做同样检查。',
        directionHints: ['BGP 表看候选与属性', 'IP 路由表看最终转发', 'AS_PATH 防环，NEXT_HOP 决定可达性'],
      },
      {
        id: 'bgp-step-rib-policy',
        title: '选优与路由策略：local-pref 只在本 AS 生效',
        plainText: 'ent-r1 用 ip-prefix 和 route-policy 控制发给 isp-r2 的前缀，只放行 192.0.2.0/24，因此管理前缀 203.0.113.100/32 留在 ent-r1 的 BGP 表里，isp-r2 看不到。BGP 选优先看本地实现的 weight，再看 local-pref，然后才比较 AS_PATH 等属性。',
        professionalText: '在本课平台，weight 是本地有效的厂商实现属性，值越大越优，不会传给邻居；local-preference 是标准路径属性，默认 100，值越大越优，只在本地 AS 内传播，eBGP 更新不携带它。出方向路由策略只决定发送哪些前缀，不改变本地选优结果。把 AS_PATH 最短当成唯一依据，会忽略更靠前的 weight 与 local-pref；iBGP 的传播边界在 proTheory 展开。',
        focusNodeIds: ['ent-r1', 'isp-r2'],
        focusEdgeIds: ['bgp-r1-r2'],
        evidenceText: '在 ent-r1 上查看 BGP 表两条本地前缀，在 isp-r2 上确认只有 192.0.2.0/24；再检查 route-policy 的 node 与 ip-prefix 匹配范围。',
        directionHints: ['先看本地 BGP 表有几条', '再看出方向策略放行哪条', '最后看邻居收到什么'],
      },
      {
        id: 'bgp-step-return-fault',
        title: '双向回程与两个故障：邻居 Up 仍可能断业务',
        plainText: 'PC 到 Server 要通，去程和回程都要有路由。故障一：ent-r1 删除 network 192.0.2.0/24，isp-r2 撤回该前缀，PC 到 Server 断。故障二：ent-r1 shutdown G0/0/0，直连前缀消失，network 失效，isp-r2 撤回；BGP 会话走 G0/0/1，邻居本实验预期仍 Established。',
        professionalText: '端到端业务要求 ent-r1 有 198.51.100.0/24、isp-r2 有 192.0.2.0/24，并且两端下一跳可达。删除 network 只影响本地始发的前缀；shutdown 业务接口会同时移除直连路由与由 network 引入的 BGP 路由，但不断开走另一接口的 BGP TCP 会话。排障按本地 RIB、本地 BGP 表、邻居收到的路由、对端 RIB、回程的顺序取证，邻居状态与业务可达是两个结论。',
        focusNodeIds: ['pc-a', 'ent-r1', 'isp-r2', 'srv-b'],
        focusEdgeIds: ['bgp-pc-r1', 'bgp-r1-r2', 'bgp-r2-srv'],
        evidenceText: '故障前后分别在两端查看 BGP 邻居、BGP 表与 IP 路由表，并用 PC 与 Server 双向 ping 验证；确认邻居 Established 与业务可达分开判断。',
        directionHints: ['先看本地 RIB 与 network', '再看邻居是否收到或撤回', '最后验证回程与双向 ping'],
      },
    ],
    why: [
      {
        heading: '邻居 Up 只说明会话建好',
        paragraphs: [
          'BGP 邻居进入 Established，表示 TCP 连接、版本与能力协商完成。它不证明 network 已生成前缀、出方向策略已放行、对端已把路由装进 RIB，也不证明回程存在。',
          '把会话状态直接当成业务状态，是 BGP 排障里最常见的误判。',
        ],
      },
      {
        heading: '本课的最小判断链',
        paragraphs: [
          '先看 ent-r1 本地 RIB 是否有精确前缀，再看 ent-r1 BGP 表是否本地始发，再看出方向策略是否放行，随后看 isp-r2 的 BGP 表与 IP 路由表，最后验证回程。',
          '这条链条把“路由为什么没来”拆成可逐段核对的事实，避免一上来就改动选优属性。',
        ],
      },
    ],
    theory: [
      {
        heading: 'eBGP 会话与 AS 边界',
        paragraphs: [
          'BGP 使用 TCP 179，eBGP 邻居由对端地址和对方 AS 号确定；两端 AS 号必须与配置一致。',
          'eBGP 收到的路由会在 AS_PATH 前加入对端 AS，AS_PATH 包含本 AS 号时丢弃，用于防止环路。',
          '本课 ent-r1 与 isp-r2 直连，BGP 源地址就是接口地址，不需要多跳配置。',
        ],
        bullets: ['TCP 179 建立会话', 'AS 号匹配才 Established', 'AS_PATH 承担防环'],
      },
      {
        heading: 'network、RIB 与 BGP 表',
        paragraphs: [
          'network 把本地 RIB 中已存在的精确前缀引入 BGP 表；本地没有该前缀时，配置不会产生路由。',
          'BGP 表保存候选与属性，只有 best 路由安装到 IP 路由表；下一跳不可达时不会安装。',
          '本课 ent-r1 的 192.0.2.0/24 来自 G0/0/0 直连，203.0.113.100/32 来自 LoopBack1；isp-r2 的 198.51.100.0/24 来自 G0/0/1 直连。',
        ],
      },
      {
        heading: '出方向策略与双向回程',
        paragraphs: [
          '路由策略分方向：出方向决定向邻居发送哪些前缀，入方向决定接收哪些前缀；两者都不等于本地选优。',
          '端到端要同时满足去程与回程：isp-r2 需有 192.0.2.0/24 指向 ent-r1，ent-r1 需有 198.51.100.0/24 指向 isp-r2。',
          '本课出方向只放行业务前缀，管理前缀被过滤，用来说明“本地有、邻居没有”。',
        ],
        bullets: ['出方向控制发送', '入方向控制接收', '回程是独立条件'],
      },
    ],
    proTheory: [
      {
        heading: '标准选优顺序与厂商差异',
        paragraphs: [
          'BGP 选优按属性逐级比较：最高 weight、最高 local-preference、本地始发、最短 AS_PATH、最低 ORIGIN 类型、最低 MED、eBGP 优先于 iBGP、到下一跳的最小 IGP metric，再按 router-id 与 peer 地址打破平局。',
          'weight 是厂商本地实现，不传递；MED 的比较范围在厂商间存在差异；最老路由等步骤也因实现不同而变化。本课把 weight 与 local-pref 放在 AS_PATH 之前，不把某一家实现当成全部 BGP 规则。',
          'local-preference 只在本地 AS 内传播，eBGP 更新不携带；用 ent-r1 的 local-pref 影响 isp-r2 的选路属于方向错误。',
        ],
        bullets: ['weight 本地有效', 'local-pref 本 AS 内有效', 'MED 比较范围看实现'],
      },
      {
        heading: 'iBGP 的边界（只作进阶）',
        paragraphs: [
          'iBGP 在同一 AS 内运行，默认不把从 iBGP 学到的路由再发给其他 iBGP 邻居，需要全互联或路由反射（RFC 4456）解决扩展问题。',
          'iBGP 默认保留 NEXT_HOP，常需 next-hop-self 或底层 IGP 保证下一跳可达；iBGP 要求底层 IGP 先通。',
          '本课只有一条 eBGP，iBGP 不参与配置，理解这些边界即可。',
        ],
      },
      {
        heading: 'eBGP 策略与安全边界',
        paragraphs: [
          'RFC 8212 要求 eBGP 在没有显式策略时默认不发布、不接收，生产部署要明确前缀过滤与最大前缀限制。',
          '本课用 ip-prefix 与 route-policy 只放行业务前缀，是出方向策略的最小示例；入方向过滤、TTL 安全与最大前缀属于生产加固项。',
          '不同 VRP 版本的 route-policy 默认行为与 display 字段存在差异，实验结果以实际版本输出为准。',
        ],
      },
    ],
    lab: {
      platform: 'eNSP',
      devices: [
        '2 台 AR 系列路由器：ent-r1、isp-r2',
        '1 台 PC：pc-a',
        '1 台 Server：srv-b，可用 PC 按服务器地址模拟',
        '实验主机一台，用于记录配置与 display 输出',
      ],
      versions: '以合法取得且受支持的 VRP 镜像版本为准',
      requirements: [
        '按图接线：pc-a 接 ent-r1 G0/0/0；ent-r1 G0/0/1 接 isp-r2 G0/0/0；isp-r2 G0/0/1 接 srv-b。',
        'ent-r1 使用 AS 65010，isp-r2 使用 AS 65020；两端建立直连 eBGP，目的端口 TCP 179。',
        'pc-a 使用 192.0.2.10/24，默认网关 192.0.2.1；srv-b 使用 198.51.100.10/24，默认网关 198.51.100.1。',
        'ent-r1 G0/0/0 为 192.0.2.1/24，G0/0/1 为 203.0.113.1/30，LoopBack1 为 203.0.113.100/32。',
        'isp-r2 G0/0/0 为 203.0.113.2/30，G0/0/1 为 198.51.100.1/24。',
        'ent-r1 用 network 引入 192.0.2.0/24 与 203.0.113.100/32；isp-r2 用 network 引入 198.51.100.0/24。',
        'ent-r1 配置 ip-prefix 与 route-policy，出方向只允许 192.0.2.0/24；isp-r2 只应看到业务前缀，管理前缀留在 ent-r1 本地 BGP 表。',
        '全部地址取自 RFC 5737 文档网段，实验不接真实网络，不使用真实组织、地区或厂商内部信息。',
        '实验不配置 iBGP、BFD 或 FRR；iBGP 与选优细节只在 proTheory 说明。',
        '平台差异：route-policy 未匹配默认拒绝；display 字段与状态码随版本变化，回显以实际设备为准。',
      ],
      addressing: [
        'pc-a · 以太网口 · 192.0.2.10/24 · 默认网关 192.0.2.1（ent-r1 G0/0/0），业务端点',
        'ent-r1 · G0/0/0 · 192.0.2.1/24 · 接 pc-a，业务 LAN 192.0.2.0/24',
        'ent-r1 · G0/0/1 · 203.0.113.1/30 · 接 isp-r2 G0/0/0，eBGP 源地址与下一跳',
        'ent-r1 · LoopBack1 · 203.0.113.100/32 · 管理前缀，network 进 BGP 后被出方向策略过滤',
        'ent-r1 · BGP · AS 65010 · router-id 203.0.113.100，peer 203.0.113.2 as-number 65020',
        'ent-r1 · network · 192.0.2.0/24 与 203.0.113.100/32 · 依赖本地 RIB 精确匹配',
        'ent-r1 · ip-prefix BIZ · permit 192.0.2.0/24 · 供出方向 route-policy 匹配',
        'ent-r1 · route-policy EXPORT-ONLY-BIZ · permit node 10，if-match ip-prefix BIZ · 出方向仅放行业务前缀',
        'isp-r2 · G0/0/0 · 203.0.113.2/30 · 接 ent-r1 G0/0/1，eBGP 对端地址',
        'isp-r2 · G0/0/1 · 198.51.100.1/24 · 接 srv-b，Server LAN 198.51.100.0/24',
        'isp-r2 · BGP · AS 65020 · router-id 203.0.113.2，peer 203.0.113.1 as-number 65010',
        'isp-r2 · network · 198.51.100.0/24 · 依赖 G0/0/1 直连 RIB',
        'srv-b · 以太网口 · 198.51.100.10/24 · 默认网关 198.51.100.1（isp-r2 G0/0/1），业务端点',
        '业务正例 · pc-a 到 srv-b · 192.0.2.10 → 198.51.100.10 · 去程经 ent-r1→isp-r2，回程经 isp-r2→ent-r1',
        '管理前缀证据 · isp-r2 的 BGP 表 · 只有 192.0.2.0/24，没有 203.0.113.100/32 · 出方向策略仅放行业务前缀',
      ],
      tasks: [
        {
          title: '建立接口、LoopBack 与直连',
          steps: [
            '为 pc-a 配置 192.0.2.10/24 与网关 192.0.2.1；为 srv-b 配置 198.51.100.10/24 与网关 198.51.100.1。',
            '在 ent-r1 配置 G0/0/0 192.0.2.1/24、G0/0/1 203.0.113.1/30、LoopBack1 203.0.113.100/32。',
            '在 isp-r2 配置 G0/0/0 203.0.113.2/30、G0/0/1 198.51.100.1/24。',
            '执行 display ip routing-table，确认 ent-r1 有 192.0.2.0/24 与 203.0.113.100/32 直连，isp-r2 有 198.51.100.0/24 直连。',
          ],
          observe: '两条 network 前缀必须在本地 RIB 中先出现；LoopBack1 是管理前缀，业务 LAN 是 192.0.2.0/24。',
        },
        {
          title: '建立 eBGP 并引入本地前缀',
          steps: [
            '在 ent-r1 创建 BGP 65010，配置 router-id 203.0.113.100，peer 203.0.113.2 as-number 65020。',
            '在 ent-r1 执行 network 192.0.2.0 255.255.255.0 与 network 203.0.113.100 255.255.255.255。',
            '在 isp-r2 创建 BGP 65020，配置 router-id 203.0.113.2，peer 203.0.113.1 as-number 65010，并 network 198.51.100.0 255.255.255.0。',
            '在两端执行 display bgp peer，确认邻居 Established；执行 display bgp routing-table 与 display ip routing-table，记录本地始发和接收的前缀。',
          ],
          observe: 'ent-r1 的 BGP 表应有两条本地 network 前缀和一条来自 isp-r2 的 198.51.100.0/24；isp-r2 此时应收到 192.0.2.0/24 与 203.0.113.100/32 两条。',
        },
        {
          title: '加出方向策略，验证只通告业务前缀',
          steps: [
            '在 ent-r1 配置 ip ip-prefix BIZ index 10 permit 192.0.2.0 24。',
            '配置 route-policy EXPORT-ONLY-BIZ permit node 10，if-match ip-prefix BIZ。',
            '在 BGP 的 ipv4-family unicast 下对 peer 203.0.113.2 调用 route-policy EXPORT-ONLY-BIZ export。',
            '在 isp-r2 上确认 BGP 表只剩 192.0.2.0/24，没有 203.0.113.100/32；在 ent-r1 上确认本地 BGP 表仍保留管理前缀。',
          ],
          observe: '出方向策略只改变发送内容，不删除 ent-r1 本地 BGP 条目；管理前缀仍可被本地管理面使用，只是不向上游通告。',
        },
        {
          title: '验证双向业务与回程',
          steps: [
            '在 pc-a 执行 ping 198.51.100.10，确认到 srv-b 成功。',
            '在 srv-b 执行 ping 192.0.2.10，确认回程成功。',
            '在 ent-r1 执行 ping -a 192.0.2.1 198.51.100.10，在 isp-r2 执行 ping -a 198.51.100.1 192.0.2.10，分别验证两个方向。',
            '在两端记录 BGP 表、IP 路由表与 AS_PATH、NEXT_HOP，作为后续故障对照。',
          ],
          observe: '去程依赖 ent-r1 的 198.51.100.0/24，回程依赖 isp-r2 的 192.0.2.0/24；两侧都要有路由。',
        },
        {
          title: '故障一：删除 network，观察撤回',
          steps: [
            '在 ent-r1 执行 undo network 192.0.2.0 255.255.255.0。',
            '在 ent-r1 查看 BGP 表与 IP 路由表，确认本地 network 前缀消失；在 isp-r2 查看 BGP 表，确认 192.0.2.0/24 被撤回。',
            '执行 pc-a 到 srv-b 的 ping，确认业务失败；记录邻居仍为 Established。',
            '重新执行 network 192.0.2.0 255.255.255.0，等待邻居重新学习，确认前缀回来且双向 ping 恢复。',
          ],
          observe: '删除 network 不改变邻居状态，只撤回本地始发前缀；恢复 network 后依赖本地 RIB 仍存在这一前提。',
        },
        {
          title: '故障二：shutdown 业务接口，观察本地 RIB 前缀消失',
          steps: [
            '在 ent-r1 执行 interface GigabitEthernet0/0/0 与 shutdown。',
            '在 ent-r1 查看 IP 路由表，确认 192.0.2.0/24 直连消失；查看 BGP 表，确认 network 不再产生该前缀。',
            '在 isp-r2 查看 BGP 表与 IP 路由表，确认 192.0.2.0/24 被撤回；确认 ent-r1 与 isp-r2 的 BGP 邻居本实验预期仍 Established，因为 TCP 会话走 G0/0/1。',
            '执行 undo shutdown，等待接口 Up、直连路由恢复、network 重新生成，再确认 isp-r2 重新收到前缀并恢复双向 ping。',
          ],
          observe: '业务接口 shutdown 会同时断 PC 链路和本地直连路由，但不断开走 G0/0/1 的 BGP 会话；这是“邻居 Up、业务断”的直接证据。',
        },
      ],
      commands: [
        {
          title: 'ent-r1 完整配置：接口、LoopBack1、network、eBGP 与出方向策略（VRP）',
          language: 'text',
          code: `system-view
sysname ent-r1
interface GigabitEthernet0/0/0
 ip address 192.0.2.1 255.255.255.0
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.1 255.255.255.252
 quit
interface LoopBack1
 ip address 203.0.113.100 255.255.255.255
 quit
ip ip-prefix BIZ index 10 permit 192.0.2.0 24
route-policy EXPORT-ONLY-BIZ permit node 10
 if-match ip-prefix BIZ
 quit
bgp 65010
 router-id 203.0.113.100
 peer 203.0.113.2 as-number 65020
 network 192.0.2.0 255.255.255.0
 network 203.0.113.100 255.255.255.255
 ipv4-family unicast
  peer 203.0.113.2 enable
  peer 203.0.113.2 route-policy EXPORT-ONLY-BIZ export
  quit
 quit
display bgp peer
display bgp routing-table
display ip routing-table`,
        },
        {
          title: 'isp-r2 完整配置：接口、network 与 eBGP（VRP）',
          language: 'text',
          code: `system-view
sysname isp-r2
interface GigabitEthernet0/0/0
 ip address 203.0.113.2 255.255.255.252
 quit
interface GigabitEthernet0/0/1
 ip address 198.51.100.1 255.255.255.0
 quit
bgp 65020
 router-id 203.0.113.2
 peer 203.0.113.1 as-number 65010
 network 198.51.100.0 255.255.255.0
 ipv4-family unicast
  peer 203.0.113.1 enable
  quit
 quit
display bgp peer
display bgp routing-table
display ip routing-table`,
        },
        {
          title: '终端地址配置（PC 与 Server，按图设置静态地址与网关）',
          language: 'text',
          code: `pc-a
  IP 地址 192.0.2.10
  子网掩码 255.255.255.0
  默认网关 192.0.2.1

srv-b
  IP 地址 198.51.100.10
  子网掩码 255.255.255.0
  默认网关 198.51.100.1`,
        },
        {
          title: '故障一：删除 network 与恢复（ent-r1，VRP）',
          language: 'text',
          code: `system-view
bgp 65010
 undo network 192.0.2.0 255.255.255.0
 quit
display bgp routing-table
display ip routing-table
display bgp peer

system-view
bgp 65010
 network 192.0.2.0 255.255.255.0
 quit
display bgp routing-table
display ip routing-table`,
        },
        {
          title: '故障二：shutdown 业务接口与恢复（ent-r1 G0/0/0，VRP）',
          language: 'text',
          code: `system-view
interface GigabitEthernet0/0/0
 shutdown
 quit
display ip routing-table
display bgp routing-table
display bgp peer

system-view
interface GigabitEthernet0/0/0
 undo shutdown
 quit
display ip routing-table
display bgp routing-table
display bgp peer`,
        },
        {
          title: '双向回程证据命令（PC、Server 与两台路由器）',
          language: 'text',
          code: `pc-a ping 198.51.100.10
srv-b ping 192.0.2.10

ent-r1 ping -a 192.0.2.1 198.51.100.10
isp-r2 ping -a 198.51.100.1 192.0.2.10

ent-r1 display bgp routing-table
ent-r1 display ip routing-table
isp-r2 display bgp routing-table
isp-r2 display ip routing-table`,
        },
      ],
      verification: [
        'ent-r1 与 isp-r2 的 display bgp peer 均显示 Established，Peer 分别为 203.0.113.2 与 203.0.113.1，AS 分别为 65020 与 65010。',
        'ent-r1 的 BGP 表包含本地始发的 192.0.2.0/24 与 203.0.113.100/32，以及从 isp-r2 收到的 198.51.100.0/24；后者 AS_PATH 为 65020，NEXT_HOP 为 203.0.113.2。',
        'isp-r2 的 BGP 表只包含从 ent-r1 收到的 192.0.2.0/24，AS_PATH 为 65010，NEXT_HOP 为 203.0.113.1；没有 203.0.113.100/32。',
        'ent-r1 的 IP 路由表安装 198.51.100.0/24（BGP），isp-r2 的 IP 路由表安装 192.0.2.0/24（BGP）；两侧直连前缀同时存在。',
        '双向业务：pc-a ping 198.51.100.10 成功，srv-b ping 192.0.2.10 成功；ent-r1 源 192.0.2.1 到 198.51.100.10 与 isp-r2 源 198.51.100.1 到 192.0.2.10 均成功。',
        '故障一：ent-r1 删除 network 后，本地 BGP 表该前缀消失，isp-r2 撤回 192.0.2.0/24，pc-a 到 srv-b 失败；邻居保持 Established；恢复 network 后前缀与业务回来。',
        '故障二：ent-r1 shutdown G0/0/0 后，本地直连 192.0.2.0/24 消失，network 不再产生，isp-r2 撤回；ent-r1 与 isp-r2 的 BGP 邻居本实验预期仍 Established，因为 TCP 会话走 G0/0/1；恢复接口后业务回来。',
        '管理前缀：ent-r1 的 BGP 表保留 203.0.113.100/32，isp-r2 不可见；原因是出方向 route-policy 只 permit 192.0.2.0/24。',
        'iBGP、BFD、FRR 未配置；本课只验证 eBGP 与出方向策略。',
      ],
      expected: [
        '基础配置完成后，ent-r1 与 isp-r2 的 eBGP 邻居为 Established，PC 与 Server 双向可达。',
        'isp-r2 只学到业务前缀 192.0.2.0/24，学不到管理前缀 203.0.113.100/32；ent-r1 本地 BGP 表两条都在。',
        '删除 network 后，isp-r2 撤回 192.0.2.0/24，业务中断，邻居仍 Established；恢复 network 后业务恢复。',
        'shutdown ent-r1 G0/0/0 后，本地 RIB 的 192.0.2.0/24 消失，network 失效，isp-r2 撤回；BGP 会话走 G0/0/1，本实验预期邻居仍 Established。',
        '两个故障都说明：邻居状态、BGP 表状态与业务可达是三个层次，恢复要等接口 Up 与路由重新生成。',
        '平台差异：display 输出的状态码、字段名与等待时间以实际 VRP 版本为准，本课不写虚构回显。',
      ],
      faults: [
        '故障一（ent-r1，BGP 65010，删除本地始发前缀）：在 BGP 视图执行 undo network 192.0.2.0 255.255.255.0；预期 ent-r1 BGP 表该前缀消失，isp-r2 收到撤回并从 BGP 表与 IP 路由表移除 192.0.2.0/24，pc-a 到 srv-b 失败，邻居保持 Established；恢复时重新执行 network 192.0.2.0 255.255.255.0。',
        '故障二（ent-r1，接口 G0/0/0 接 pc-a，shutdown）：执行 interface GigabitEthernet0/0/0 与 shutdown；预期本地直连 192.0.2.0/24 从 RIB 消失，network 不再产生该前缀，isp-r2 撤回，pc-a 物理链路断开；ent-r1 与 isp-r2 的 BGP 邻居本实验预期仍 Established，因为 TCP 会话走 G0/0/1。恢复时执行 undo shutdown，等待接口 Up、直连路由恢复与 network 重新生成。',
      ],
      recovery: [
        '故障一恢复：在 ent-r1 重新配置 network 192.0.2.0 255.255.255.0，确认本地 RIB 仍有 192.0.2.0/24 直连；等待 isp-r2 重新学习，检查其 BGP 表与 IP 路由表恢复 192.0.2.0/24，再执行双向 ping。',
        '故障二恢复：在 ent-r1 G0/0/0 执行 undo shutdown，确认接口 Up 与直连 192.0.2.0/24 回到 RIB；network 重新生成 BGP 路由，等待 isp-r2 收到；检查两端 BGP 表、IP 路由表与双向 ping。',
        '恢复判断顺序：接口状态、本地直连路由、本地 BGP 表、邻居收到的路由、对端 IP 路由表、双向 ping；只看到邻居 Established 不宣布业务恢复。',
      ],
      status: 'guide-only',
      statusNote: '依据公开标准与厂商文档编写，尚未在指定平台实机执行。',
      sources: [
        { title: 'RFC 4271 A Border Gateway Protocol 4 (BGP-4)', url: 'https://www.rfc-editor.org/rfc/rfc4271' },
        { title: 'RFC 5737 IPv4 Address Blocks Reserved for Documentation', url: 'https://www.rfc-editor.org/rfc/rfc5737' },
        { title: '华为企业技术支持', url: 'https://info.support.huawei.com/' },
      ],
    },
    challenges: [
      {
        id: 'bgp-choice-first-check',
        kind: 'choice',
        reviewStepIds: ['bgp-step-network-rib', 'bgp-step-tables'],
        prompt: 'BGP 邻居 Established，但 isp-r2 没有 192.0.2.0/24，第一步先查什么？',
        hint: '先确认前缀在本地是否存在，再看它有没有被发出去。',
        options: [
          {
            id: 'a',
            label: '先把 ent-r1 的 local-preference 调到 200，让路由更优',
            explanation: 'local-pref 只在本地 AS 内生效，eBGP 不传给 isp-r2；前缀没有生成或没有放行时，调 local-pref 不解决“没来”的问题。',
          },
          {
            id: 'b',
            label: '先查 ent-r1 的 IP 路由表是否有 192.0.2.0/24 精确前缀，再查 network 是否生成 BGP 路由、出方向策略是否放行',
            correct: true,
            explanation: 'network 依赖本地 RIB；本地 RIB 没有前缀时 BGP 不会生成，出方向策略也可能过滤。按本地 RIB、BGP 表、邻居的顺序查，能定位第一处缺失。',
          },
          {
            id: 'c',
            label: '先比较两条路径的 AS_PATH 长度，选最短的一条',
            explanation: 'AS_PATH 只是选优中的一环，且在 weight 与 local-pref 之后；当前问题是前缀没有到达 isp-r2，比较路径长度没有输入。',
          },
        ],
        explanation: '正确顺序是本地 RIB 精确前缀、ent-r1 BGP 表是否本地始发、出方向 ip-prefix 与 route-policy 是否放行、isp-r2 的 BGP 表与 IP 路由表、回程。邻居 Established 只说明会话成功。',
      },
      {
        id: 'bgp-open-export-policy',
        kind: 'open',
        reviewStepIds: ['bgp-step-rib-policy', 'bgp-step-return-fault'],
        prompt: '请设计 ent-r1 的出方向 route-policy：只允许业务 192.0.2.0/24 通告给 isp-r2，管理 LoopBack1 203.0.113.100/32 留在本地；说明 AS_PATH 在 eBGP 中如何变化，以及回程需要什么证据。',
        hint: 'ip-prefix 精确匹配加 route-policy 默认拒绝；出方向策略不改变本地 BGP 表；回程看 isp-r2 的 192.0.2.0/24。',
        explanation: 'ip-prefix 只 permit 192.0.2.0 24，route-policy 的 node 10 用 if-match 匹配，未匹配默认拒绝；ent-r1 的 BGP 表仍保留 203.0.113.100/32，但 isp-r2 收不到。eBGP 向 isp-r2 发送时在 AS_PATH 前加入 65010，isp-r2 看到 192.0.2.0/24 的 AS_PATH 为 65010、NEXT_HOP 为 203.0.113.1。回程要求 isp-r2 的 RIB 有 192.0.2.0/24 指向 ent-r1，并用 srv-b 到 192.0.2.10 的 ping 与 pc-a 到 198.51.100.10 的 ping 双向验证。',
      },
    ],
    summary: [
      'ent-r1 在 AS 65010，isp-r2 在 AS 65020，两者通过直连 eBGP 交换路由；PC 与 Server 只做端点。',
      '邻居 Established 只代表 TCP 与能力协商完成，不代表前缀已生成、已发送或已安装。',
      'network 依赖本地 RIB 精确匹配；接口 down 或直连消失时，network 失效并向邻居撤回。',
      'BGP 表是候选与属性，IP 路由表是最终转发；AS_PATH 防环，NEXT_HOP 决定可达性。',
      'weight 是厂商本地实现，local-pref 在本地 AS 内有效；eBGP 不传 local-pref，AS_PATH 不是唯一主备依据。',
      '出方向策略只放行业务前缀，管理前缀留在本地 BGP 表；isp-r2 只看到业务前缀。',
      '删除 network 与 shutdown 业务接口两个故障都验证了邻居 Up 与业务可达分离，恢复要按接口、RIB、BGP 表、回程的顺序确认。',
    ],
    misconceptions: [
      { wrong: 'BGP 邻居 Established 就说明路由已经学到并可用。', right: 'Established 只说明会话成功；前缀生成依赖本地 RIB，发送依赖策略，安装依赖 best 与下一跳，回程还要对端有路由。' },
      { wrong: '配置了 network 就一定会向邻居宣告。', right: 'network 只在本地 RIB 存在精确前缀时生成 BGP 路由；接口 down 或直连消失时不会宣告。' },
      { wrong: 'BGP 表里有路由就一定会转发。', right: '只有 best 路由安装到 IP 路由表并具备可达下一跳才参与转发。' },
      { wrong: '在 ent-r1 调 local-preference 能影响 isp-r2 的选路。', right: 'local-preference 只在本地 AS 内传播，eBGP 更新不携带；影响对端要通过对端自己的策略。' },
      { wrong: 'AS_PATH 最短的路径一定最优。', right: '选优在 AS_PATH 之前还比较 weight、local-pref 与本地始发等；厂商实现还有差异。' },
      { wrong: 'BGP 邻居还 Up，业务中断一定是 BGP 问题。', right: '邻居走 G0/0/1，业务走 G0/0/0；接口 shutdown 会让本地 RIB 前缀消失，而 BGP 会话仍 Established。' },
    ],
    sources: [
      { title: 'RFC 4271 A Border Gateway Protocol 4 (BGP-4)', url: 'https://www.rfc-editor.org/rfc/rfc4271', note: 'BGP-4 会话、路径属性与决策过程。' },
      { title: 'RFC 4271 §5.1.2 AS_PATH', url: 'https://www.rfc-editor.org/rfc/rfc4271#section-5.1.2', note: 'AS_PATH 的构成与防环语义。' },
      { title: 'RFC 4271 §5.1.3 NEXT_HOP', url: 'https://www.rfc-editor.org/rfc/rfc4271#section-5.1.3', note: 'NEXT_HOP 属性与可达性。' },
      { title: 'RFC 4271 §5.1.5 LOCAL_PREF', url: 'https://www.rfc-editor.org/rfc/rfc4271#section-5.1.5', note: 'LOCAL_PREF 只在本地 AS 内传播。' },
      { title: 'RFC 1997 BGP Communities Attribute', url: 'https://www.rfc-editor.org/rfc/rfc1997', note: 'BGP 团体属性，可用于扩展策略表达。' },
      { title: 'RFC 4456 BGP Route Reflection', url: 'https://www.rfc-editor.org/rfc/rfc4456', note: 'iBGP 全互联扩展的路由反射方案。' },
      { title: 'RFC 8212 Default EBGP Route Propagation Behavior without Policies', url: 'https://www.rfc-editor.org/rfc/rfc8212', note: 'eBGP 默认拒绝与显式策略要求。' },
      { title: 'RFC 5737 IPv4 Address Blocks Reserved for Documentation', url: 'https://www.rfc-editor.org/rfc/rfc5737', note: '本课 192.0.2.0/24、198.51.100.0/24、203.0.113.0/24 的来源。' },
      { title: '华为企业技术支持', url: 'https://info.support.huawei.com/', note: 'VRP 上 BGP、ip-prefix 与 route-policy 配置入口。' },
    ],
    publicationStatus: 'published',
  },
  {
    id: 'l4-wan-dual-uplink',
    title: '企业双出口：主链路断了，回程为什么没切？',
    question: '去程切到备链路，业务为什么仍然中断？',
    level: 'L4',
    minutes: 60,
    goals: [
      '画出分支、双 ISP、总部之间的四条链路与四个 AS，说明每条 eBGP 会话的地址与路由来源。',
      '解释 local-preference 只在本地 AS 生效，分支侧控制去程、总部侧控制回程。',
      '区分出站与入站控制手段，说明 AS_PATH 长度相同不能替代主备设计。',
      '用 branch-r 与 hq-r 两侧的 BGP 表与 IP 路由表证明主用与备用路径。',
      '用 shutdown 主链路验证两个方向切到备链路，并说明 BFD 与 FRR 的前置条件。',
    ],
    prerequisites: ['l3-bgp-basics', 'l3-static-return'],
    topicIds: ['bgp', 'wan', 'local-preference', 'dual-uplink'],
    topologyId: 'topo-l4-wan',
    steps: [
      {
        id: 'wan-step-paths',
        title: '双路径与业务端点：先画清四条链路',
        plainText: 'branch-pc 访问 app-srv 有两条路径：经 isp-a 或经 isp-b。branch-r 与 hq-r 各自连接两家 ISP，四个 AS 分别是 65010、65100、65200、65300。先确认每条链路两端的接口与地址，后面才谈主备。',
        professionalText: '本课是单分支、单总部的双出口示意：branch-r 用 G0/0/1 接 isp-a、G0/0/2 接 isp-b；hq-r 用 G0/0/1 接 isp-a、G0/0/2 接 isp-b，G0/0/0 接总部 LAN。两条路径都具备完整的 eBGP 会话与业务端点，主备由策略决定，不由链路数量决定。',
        focusNodeIds: ['branch-pc', 'branch-r', 'isp-a', 'isp-b', 'hq-r', 'app-srv'],
        focusEdgeIds: ['wan-pc-r', 'wan-r-ispa', 'wan-r-ispb', 'wan-ispa-hq', 'wan-ispb-hq', 'wan-hq-srv'],
        evidenceText: '在 branch-r 与 hq-r 上查看接口地址与直连状态，确认四条链路与图中地址一一对应。',
        directionHints: ['先看两个业务端点', '再看分支与总部的四条上行', '最后确认两家 ISP 的转发位置'],
      },
      {
        id: 'wan-step-ebgp',
        title: '四段 eBGP：路由从哪里来',
        plainText: 'branch-r 与 isp-a、isp-b 各建一条 eBGP；hq-r 与 isp-a、isp-b 也各建一条。branch-r 用 network 宣告 192.0.2.0/24，hq-r 用 network 宣告 198.51.100.0/24；ISP 只转发，不宣告客户前缀。',
        professionalText: '四条 eBGP 会话分别是 65010 与 65100、65010 与 65200、65300 与 65100、65300 与 65200。branch-r 与 hq-r 的 network 依赖各自本地 RIB 的直连 LAN；ISP 从一端学到客户前缀后，通过另一条 eBGP 传给对端，并在 AS_PATH 前加入自己的 AS。',
        focusNodeIds: ['branch-r', 'isp-a', 'isp-b', 'hq-r'],
        focusEdgeIds: ['wan-r-ispa', 'wan-r-ispb', 'wan-ispa-hq', 'wan-ispb-hq'],
        evidenceText: '在 branch-r 与 hq-r 上查看 BGP 表：branch-r 应看到 198.51.100.0/24 的两条来源，hq-r 应看到 192.0.2.0/24 的两条来源，AS_PATH 分别包含 65100 或 65200 与 65010。',
        directionHints: ['先确认四条会话 Established', '再看两端 network 的前缀', '最后核对 AS_PATH 与 NEXT_HOP'],
      },
      {
        id: 'wan-step-local-pref',
        title: '出口主备：local-pref 只在本地 AS 生效',
        plainText: 'branch-r 从 isp-a 收到的 HQ 路由设置 local-preference 200，从 isp-b 收到的设置 100，于是分支去 HQ 走 A。local-pref 越大越优，但只在 branch-r 所在的 AS 65010 内有效，不会传给 isp-a 或 isp-b。',
        professionalText: 'local-preference 是标准路径属性，默认 100，值越大越优，只在本地 AS 内传播；eBGP 更新不携带它。branch-r 的入方向 route-policy 作用于从两家 ISP 收到的 HQ 前缀，决定分支的出站方向。两条路径的 AS_PATH 长度相同，不能靠长度区分主备；选优在 local-pref 之前还有厂商本地的 weight。',
        focusNodeIds: ['branch-r', 'isp-a', 'isp-b'],
        focusEdgeIds: ['wan-r-ispa', 'wan-r-ispb'],
        evidenceText: '在 branch-r 上查看 198.51.100.0/24 的两条 BGP 路由，确认经 A 的 local-preference 为 200 且为 best，经 B 的为 100；IP 路由表只有一条指向 A。',
        directionHints: ['先看两条候选的 local-pref', '再看 best 标记', '最后看 IP 路由表的下一跳'],
      },
      {
        id: 'wan-step-return',
        title: '回程独立：总部侧也要有自己的策略',
        plainText: '分支去 HQ 走 A，不等于 HQ 回分支也走 A。HQ 从 isp-a 收到的分支路由有自己的 local-preference；只在 branch-r 上配置，HQ 侧看不到任何变化。',
        professionalText: 'hq-r 对从 isp-a 收到的 192.0.2.0/24 设置 local-preference 200，对从 isp-b 收到的设置 100，回程才会稳定走 A。local-pref 不跨 eBGP 传递，因此分支侧的 200 不会出现在 HQ 的 BGP 表。影响对端入站选路的常见手段是 AS_PATH prepend 或 community，本课只做本地优先实验。',
        focusNodeIds: ['branch-r', 'isp-a', 'isp-b', 'hq-r'],
        focusEdgeIds: ['wan-r-ispa', 'wan-r-ispb', 'wan-ispa-hq', 'wan-ispb-hq'],
        evidenceText: '先只配 branch-r，查看 hq-r 的 BGP 表中两条 192.0.2.0/24 的 local-preference 都为默认 100；再配 hq-r 的策略，确认经 A 的变为 200 且为 best。',
        directionHints: ['先只看分支侧策略的效果', '再看总部侧两条候选', '最后确认两侧各自 best'],
      },
      {
        id: 'wan-step-failure',
        title: '主链路故障：备链路接管与 BFD/FRR 边界',
        plainText: 'shutdown branch-r 的 G0/0/1 后，branch-r 与 isp-a 的 eBGP 会话断开，分支去 HQ 只剩经 B 的路径；isp-a 撤回分支前缀，hq-r 的回程也只剩经 B。两个方向都切到备链路，业务恢复。图中主高亮指向 B 备路径；isp-a 在这里是撤回对象，不表示可达。',
        professionalText: '本课故障是 branch-r 接 isp-a 的物理接口 shutdown，直连 eBGP 会话随接口 down 而断开，ISP-A 向 HQ 撤回 192.0.2.0/24，HQ 的 BGP 表与 IP 路由表随之切到 B。此时 A 只作为故障观察对象和撤回证据出现，实际业务路径是高亮的 B：branch-r→isp-b→hq-r→app-srv。BFD 可以更快发现链路故障，FRR 可以在备路径预安装的前提下缩短转发中断，两者都需要两端支持、会话配置与平台能力，本课不配置也不承诺毫秒级收敛。',
        focusNodeIds: ['branch-r', 'isp-b', 'hq-r', 'app-srv'],
        focusEdgeIds: ['wan-r-ispb', 'wan-ispb-hq', 'wan-hq-srv'],
        evidenceText: '故障后先在 branch-r 确认 G0/0/1 Down、与 isp-a 的会话 Down 且 A 路径已被撤回，同时确认与 isp-b 的会话 Established、B 路径为 best；再在 hq-r 确认经 B 的分支前缀为 best，IP 路由表下一跳指向 isp-b；最后用 branch-pc 到 app-srv 与 hq-r 源 198.51.100.1 到 192.0.2.10 的双向 ping 验证高亮的 B 路径可达。',
        directionHints: ['先看 B 备路径高亮', '再看 A 是否已撤回', '最后验证双向经 B 可达'],
      },
      {
        id: 'wan-step-evidence',
        title: '证据与恢复：两侧都要看',
        plainText: '恢复 branch-r G0/0/1 后，等待两条 eBGP 会话回到 Established，branch-r 会重新收到经 A 的 HQ 路由，hq-r 也会重新收到经 A 的分支路由；local-preference 200 让 A 重新成为 best。',
        professionalText: '恢复时按接口 Up、eBGP 会话 Established、BGP 表出现两条候选、local-preference 比较、IP 路由表回到 A、双向 ping 的顺序确认。只看到一侧恢复就宣布业务恢复，会漏掉回程仍走旧路径或策略未生效的情况。',
        focusNodeIds: ['branch-pc', 'branch-r', 'isp-a', 'isp-b', 'hq-r', 'app-srv'],
        focusEdgeIds: ['wan-pc-r', 'wan-r-ispa', 'wan-r-ispb', 'wan-ispa-hq', 'wan-ispb-hq', 'wan-hq-srv'],
        evidenceText: '恢复后记录 branch-r 与 hq-r 两侧的 BGP 表、IP 路由表与双向 ping；确认 A 路径的 local-preference 为 200 且为 best，B 路径保留为备。',
        directionHints: ['先等接口与会话恢复', '再看两侧 BGP 表与 best', '最后用双向 ping 收尾'],
      },
    ],
    why: [
      {
        heading: '双出口不等于自动冗余',
        paragraphs: [
          '两条链路都插上、都有 eBGP，业务仍会只走一条，两个方向还会走不同链路。主备需要显式策略，回程需要单独验证。',
          '只看分支侧路由表，会漏掉总部侧仍把回程发往失效方向的情况。',
        ],
      },
      {
        heading: '本课要建立的双向判断链',
        paragraphs: [
          '先确认业务端点与两条路径，再确认四条 eBGP 与前缀来源，然后在 branch-r 与 hq-r 各自检查 local-pref 与 best，最后用双向 ping 与故障切换验证。',
          '这条链条把“回程为什么没切”拆成两侧各自的选路事实，避免只改一处策略就宣布完成。',
        ],
      },
    ],
    theory: [
      {
        heading: '双路径与四个 AS',
        paragraphs: [
          '本课四个 AS：分支 65010、ISP-A 65100、ISP-B 65200、总部 65300。branch-r 与 hq-r 分别和两家 ISP 建立 eBGP，ISP 只转发客户前缀。',
          '两条路径都可用，主备由 branch-r 与 hq-r 的本地选路策略决定。',
        ],
        bullets: ['四条 eBGP 会话', '两个 ISP 各自转发', '主备由策略决定'],
      },
      {
        heading: 'local-preference 与 AS_PATH',
        paragraphs: [
          'local-preference 默认 100，值越大越优，只在本地 AS 内传播，eBGP 更新不携带。branch-r 设置 200 与 100 决定分支出站，hq-r 设置 200 与 100 决定总部出站。',
          'AS_PATH 记录经过的 AS 序列，用于防环与选优；两条路径的 AS_PATH 长度相同，不能靠长度区分主备。',
        ],
      },
      {
        heading: '去程、回程与非对称',
        paragraphs: [
          '去程是 branch-pc 经 branch-r、ISP、hq-r 到 app-srv；回程方向相反，由 hq-r 的选路决定。',
          '只在一侧配置 local-pref，另一侧仍按自己的 BGP 表选路，会出现去程走 A、回程走 B 的非对称；业务是否可用取决于两侧路径与策略。',
        ],
        bullets: ['去程看分支出站', '回程看总部出站', '非对称要两侧取证'],
      },
    ],
    proTheory: [
      {
        heading: '主备与双活的取舍',
        paragraphs: [
          '主备实现简单，备路径平时不承载业务；双活需要流量分担、会话同步与回程一致性设计。本课只做主备。',
          '主备也不等于备路径一定可用：备路径的 BGP 会话、前缀、下一跳与策略都要单独验证。',
        ],
      },
      {
        heading: 'BFD 与 FRR 的前置条件',
        paragraphs: [
          'BFD 需要两端支持并建立会话，还要与 BGP 或静态路由联动；FRR 需要备路径预安装与平台支持。两者缩短故障发现与切换时间，不改变 BGP 选优与回程策略。',
          '本课不配置 BFD 与 FRR，不写毫秒级收敛结论；实际收敛时间与平台、定时器、路由规模有关。',
        ],
      },
      {
        heading: '入站控制的常见手段与边界',
        paragraphs: [
          'local-pref 控制本 AS 出站；影响对端入站的常见手段是 AS_PATH prepend 与 community，作用范围与运营商策略有关。',
          '本课只验证本地优先，运营商专线与真实 SLA 不在实验范围；图中 ISP 是合成逻辑角色。',
        ],
      },
      {
        heading: '非对称与有状态设备',
        paragraphs: [
          '双出口与非对称路径会给有状态设备、uRPF 与 NAT 带来额外条件；本课端点是无状态测试，不覆盖这些生产条件。',
          '故障切换后要同时检查正向与反向路径，避免会话表或回程策略把流量送回失效方向。',
        ],
      },
    ],
    lab: {
      platform: 'eNSP',
      devices: [
        '4 台 AR 系列路由器：branch-r、isp-a、isp-b、hq-r 按图接线，全部承担图中转发',
        '1 台 PC：branch-pc',
        '1 台 Server：app-srv，可用 PC 按服务器地址模拟',
        '实验主机一台，用于记录配置与 display 输出',
      ],
      versions: '以合法取得且受支持的 VRP 镜像版本为准',
      requirements: [
        '按图接线：branch-pc 接 branch-r G0/0/0；branch-r G0/0/1 接 isp-a G0/0/0；branch-r G0/0/2 接 isp-b G0/0/0；isp-a G0/0/1 接 hq-r G0/0/1；isp-b G0/0/1 接 hq-r G0/0/2；hq-r G0/0/0 接 app-srv。',
        'AS 规划：分支 65010、ISP-A 65100、ISP-B 65200、总部 65300；共四条 eBGP 会话。',
        'branch-pc 使用 192.0.2.10/24，默认网关 192.0.2.1；app-srv 使用 198.51.100.10/24，默认网关 198.51.100.1。',
        'branch-r G0/0/0 为 192.0.2.1/24，G0/0/1 为 203.0.113.1/30，G0/0/2 为 203.0.113.5/30。',
        'isp-a G0/0/0 为 203.0.113.2/30，G0/0/1 为 203.0.113.9/30；isp-b G0/0/0 为 203.0.113.6/30，G0/0/1 为 203.0.113.13/30。',
        'hq-r G0/0/1 为 203.0.113.10/30，G0/0/2 为 203.0.113.14/30，G0/0/0 为 198.51.100.1/24。',
        'branch-r 用 network 宣告 192.0.2.0/24；hq-r 用 network 宣告 198.51.100.0/24；ISP 不配置 network，只通过 eBGP 转发客户前缀。',
        'branch-r 与 hq-r 各自配置入方向 route-policy：从 ISP-A 收到的路由设置 local-preference 200，从 ISP-B 收到的设置 100。',
        '本实验使用 4 台 AR，按图完成四条 eBGP 链路，不额外增加冷备设备或链路。',
        '全部地址取自 RFC 5737 文档网段，实验不接真实网络，不声称真实运营商或专线实测。',
        '实验不配置 BFD 与 FRR；它们的前置条件只在 proTheory 说明，不写毫秒级收敛。',
        '平台差异：route-policy 未匹配默认拒绝；本实验 ISP 只发送客户前缀，策略作用于该前缀；生产环境应加精确匹配与默认拒绝。display 字段与状态码随版本变化，回显以实际设备为准。',
      ],
      addressing: [
        'branch-pc · 以太网口 · 192.0.2.10/24 · 默认网关 192.0.2.1（branch-r G0/0/0），分支业务端点',
        'branch-r · G0/0/0 · 192.0.2.1/24 · 接 branch-pc，分支 LAN 192.0.2.0/24',
        'branch-r · G0/0/1 · 203.0.113.1/30 · 接 isp-a G0/0/0，主上行 eBGP 源地址',
        'branch-r · G0/0/2 · 203.0.113.5/30 · 接 isp-b G0/0/0，备上行 eBGP 源地址',
        'branch-r · BGP · AS 65010 · router-id 192.0.2.1，peer 203.0.113.2 as-number 65100、peer 203.0.113.6 as-number 65200',
        'branch-r · network · 192.0.2.0/24 · 依赖 G0/0/0 直连 RIB',
        'branch-r · route-policy LP-FROM-A · 从 ISP-A 收到的 HQ 路由 apply local-preference 200 · 分支去程主用 A',
        'branch-r · route-policy LP-FROM-B · 从 ISP-B 收到的 HQ 路由 apply local-preference 100 · 分支去程备用 B',
        'isp-a · G0/0/0 · 203.0.113.2/30 · 接 branch-r G0/0/1',
'isp-a · G0/0/1 · 203.0.113.9/30 · 接 hq-r G0/0/1',
        'isp-b · G0/0/0 · 203.0.113.6/30 · 接 branch-r G0/0/2',
        'isp-b · G0/0/1 · 203.0.113.13/30 · 接 hq-r G0/0/2',
        'isp-b · BGP · AS 65200 · router-id 203.0.113.6，peer 203.0.113.5 as-number 65010、peer 203.0.113.14 as-number 65300，不配置 network',
        'hq-r · G0/0/1 · 203.0.113.10/30 · 接 isp-a G0/0/1',
        'hq-r · G0/0/2 · 203.0.113.14/30 · 接 isp-b G0/0/1',
        'hq-r · G0/0/0 · 198.51.100.1/24 · 接 app-srv，总部 LAN 198.51.100.0/24',
        'hq-r · BGP · AS 65300 · router-id 198.51.100.1，peer 203.0.113.9 as-number 65100、peer 203.0.113.13 as-number 65200',
        'hq-r · network · 198.51.100.0/24 · 依赖 G0/0/0 直连 RIB',
        'hq-r · route-policy LP-FROM-A · 从 ISP-A 收到的分支路由 apply local-preference 200 · 总部回程主用 A',
        'hq-r · route-policy LP-FROM-B · 从 ISP-B 收到的分支路由 apply local-preference 100 · 总部回程备用 B',
        'app-srv · 以太网口 · 198.51.100.10/24 · 默认网关 198.51.100.1（hq-r G0/0/0），总部业务端点',
        '正常路径 · branch-pc → app-srv · 去程 A，回程 A · branch-r 与 hq-r 的 local-preference 200 均为 best',
        '故障路径 · branch-r G0/0/1 shutdown · 去程 B，回程 B · ISP-A 撤回分支前缀，hq-r 只剩经 isp-b 的路由',
      ],
      tasks: [
        {
          title: '建立接口与业务 LAN',
          steps: [
            '为 branch-pc 配置 192.0.2.10/24 与网关 192.0.2.1；为 app-srv 配置 198.51.100.10/24 与网关 198.51.100.1。',
            '在 branch-r 配置 G0/0/0 192.0.2.1/24、G0/0/1 203.0.113.1/30、G0/0/2 203.0.113.5/30。',
            '在 isp-a 配置 G0/0/0 203.0.113.2/30、G0/0/1 203.0.113.9/30；在 isp-b 配置 G0/0/0 203.0.113.6/30、G0/0/1 203.0.113.13/30。',
            '在 hq-r 配置 G0/0/1 203.0.113.10/30、G0/0/2 203.0.113.14/30、G0/0/0 198.51.100.1/24。',
            '在四台路由器上查看 display ip routing-table，确认直连网段与图中一致。',
          ],
          observe: '四条路由器间链路与两个业务网段都要先出现直连；后续 eBGP 依赖这些直连地址。',
        },
        {
          title: '建立四条 eBGP 并引入两端 LAN',
          steps: [
            'branch-r 创建 BGP 65010，peer 203.0.113.2 as-number 65100、peer 203.0.113.6 as-number 65200，network 192.0.2.0 255.255.255.0。',
            'isp-a 创建 BGP 65100，peer 203.0.113.1 as-number 65010、peer 203.0.113.10 as-number 65300；isp-b 创建 BGP 65200，peer 203.0.113.5 as-number 65010、peer 203.0.113.14 as-number 65300。',
            'hq-r 创建 BGP 65300，peer 203.0.113.9 as-number 65100、peer 203.0.113.13 as-number 65200，network 198.51.100.0 255.255.255.0。',
            '在四台路由器上执行 display bgp peer，确认四条会话 Established；在 branch-r 与 hq-r 上查看 BGP 表，确认各收到两条对端 LAN 路由。',
          ],
          observe: 'branch-r 看到 198.51.100.0/24 经 A 与经 B 两条；hq-r 看到 192.0.2.0/24 经 A 与经 B 两条；此时 local-preference 都为默认 100，best 由后续比较决定。',
        },
        {
          title: '配置两侧入方向 local-preference 并核对主备',
          steps: [
            '在 branch-r 配置 route-policy LP-FROM-A 与 LP-FROM-B，分别 apply local-preference 200 与 100，并对 peer 203.0.113.2 与 203.0.113.6 以 import 方向调用。',
            '在 hq-r 配置同名的 LP-FROM-A 与 LP-FROM-B，分别 apply 200 与 100，并对 peer 203.0.113.9 与 203.0.113.13 以 import 方向调用。',
            '在 branch-r 查看 198.51.100.0/24 的两条 BGP 路由，确认经 A 的 local-preference 为 200 且为 best，经 B 的为 100；在 hq-r 查看 192.0.2.0/24，确认经 A 的 200 为 best，经 B 的 100。',
            '在两端查看 display ip routing-table，确认去程与回程的下一跳都指向 ISP-A 侧。',
          ],
          observe: '两侧策略独立生效：branch-r 的 200 只影响分支出站，hq-r 的 200 只影响总部出站；local-pref 不跨 eBGP 传递。',
        },
        {
          title: '先只配分支侧的对照观察',
          steps: [
            '在实验记录中先移除 hq-r 的两个 import route-policy 调用，保留 branch-r 的配置。',
            '在 branch-r 确认去程仍走 A；在 hq-r 查看 192.0.2.0/24 的两条路由，确认 local-preference 都为默认 100。',
            '记录 hq-r 的 best 由后续选优步骤决定，说明分支侧的 200 没有出现在总部。',
            '恢复 hq-r 的两个 import route-policy 调用，确认回程重新由 local-preference 200 选出 A。',
          ],
          observe: '这一步解释“去程切了、回程没切”的一个来源：只控制一侧时，另一侧的 BGP 表与选路完全不受影响。',
        },
        {
          title: '验证双向业务与正常路径',
          steps: [
            '在 branch-pc 执行 ping 198.51.100.10，确认到 app-srv 成功。',
            '在 branch-r 执行 ping -a 192.0.2.1 198.51.100.10，在 hq-r 执行 ping -a 198.51.100.1 192.0.2.10，分别验证两个方向。',
            '在 branch-r 与 hq-r 上记录 BGP 表、IP 路由表、AS_PATH、NEXT_HOP 与 local-preference。',
            '确认 branch-r 的 198.51.100.0/24 与 hq-r 的 192.0.2.0/24 都是经 A 的 best，B 保留为备。',
          ],
          observe: '正常状态要同时有两侧 best、两侧 IP 路由表与双向 ping；只看到一侧走 A 不足以说明双向主备已成立。',
        },
        {
          title: '故障：shutdown 主链路并恢复',
          steps: [
            '在 branch-r 执行 interface GigabitEthernet0/0/1 与 shutdown。',
            '在 branch-r 查看 BGP 邻居与 BGP 表，确认与 isp-a 的会话 Down，198.51.100.0/24 只剩经 B 的路径；查看 IP 路由表，确认下一跳指向 isp-b。',
            '在 hq-r 查看 BGP 表与 IP 路由表，确认从 isp-a 收到的 192.0.2.0/24 被撤回，只剩经 B 的路径；hq-r 与 isp-a 的会话仍 Established，因为 ISP-A 到 HQ 的链路未断。',
            '执行 branch-pc 到 app-srv 与 hq-r 源 198.51.100.1 到 192.0.2.10 的双向 ping，确认经 B 可用。',
            '执行 undo shutdown，等待 branch-r 与 isp-a 的会话回到 Established；确认两侧 BGP 表重新出现经 A 的路由且 local-preference 200 为 best，IP 路由表回到 A，双向 ping 恢复。',
          ],
          observe: '故障时两个方向都切到 B；恢复后 A 重新成为 best。若只检查 branch-r，会漏掉 hq-r 回程是否已切换。',
        },
      ],
      commands: [
        {
          title: 'branch-r 完整配置：双上行、network、eBGP 与入方向 local-preference（VRP）',
          language: 'text',
          code: `system-view
sysname branch-r
interface GigabitEthernet0/0/0
 ip address 192.0.2.1 255.255.255.0
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.1 255.255.255.252
 quit
interface GigabitEthernet0/0/2
 ip address 203.0.113.5 255.255.255.252
 quit
route-policy LP-FROM-A permit node 10
 apply local-preference 200
 quit
route-policy LP-FROM-B permit node 10
 apply local-preference 100
 quit
bgp 65010
 router-id 192.0.2.1
 peer 203.0.113.2 as-number 65100
 peer 203.0.113.6 as-number 65200
 network 192.0.2.0 255.255.255.0
 ipv4-family unicast
  peer 203.0.113.2 enable
  peer 203.0.113.2 route-policy LP-FROM-A import
  peer 203.0.113.6 enable
  peer 203.0.113.6 route-policy LP-FROM-B import
  quit
 quit
display bgp peer
display bgp routing-table
display ip routing-table`,
        },
        {
          title: 'isp-a 完整配置：两个 eBGP 邻居，不配置 network（VRP）',
          language: 'text',
          code: `system-view
sysname isp-a
interface GigabitEthernet0/0/0
 ip address 203.0.113.2 255.255.255.252
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.9 255.255.255.252
 quit
bgp 65100
 router-id 203.0.113.2
 peer 203.0.113.1 as-number 65010
 peer 203.0.113.10 as-number 65300
 ipv4-family unicast
  peer 203.0.113.1 enable
  peer 203.0.113.10 enable
  quit
 quit
display bgp peer
display bgp routing-table
display ip routing-table`,
        },
        {
          title: 'isp-b 完整配置：两个 eBGP 邻居，不配置 network（VRP）',
          language: 'text',
          code: `system-view
sysname isp-b
interface GigabitEthernet0/0/0
 ip address 203.0.113.6 255.255.255.252
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.13 255.255.255.252
 quit
bgp 65200
 router-id 203.0.113.6
 peer 203.0.113.5 as-number 65010
 peer 203.0.113.14 as-number 65300
 ipv4-family unicast
  peer 203.0.113.5 enable
  peer 203.0.113.14 enable
  quit
 quit
display bgp peer
display bgp routing-table
display ip routing-table`,
        },
        {
          title: 'hq-r 完整配置：双上行、network、eBGP 与入方向 local-preference（VRP）',
          language: 'text',
          code: `system-view
sysname hq-r
interface GigabitEthernet0/0/1
 ip address 203.0.113.10 255.255.255.252
 quit
interface GigabitEthernet0/0/2
 ip address 203.0.113.14 255.255.255.252
 quit
interface GigabitEthernet0/0/0
 ip address 198.51.100.1 255.255.255.0
 quit
route-policy LP-FROM-A permit node 10
 apply local-preference 200
 quit
route-policy LP-FROM-B permit node 10
 apply local-preference 100
 quit
bgp 65300
 router-id 198.51.100.1
 peer 203.0.113.9 as-number 65100
 peer 203.0.113.13 as-number 65200
 network 198.51.100.0 255.255.255.0
 ipv4-family unicast
  peer 203.0.113.9 enable
  peer 203.0.113.9 route-policy LP-FROM-A import
  peer 203.0.113.13 enable
  peer 203.0.113.13 route-policy LP-FROM-B import
  quit
 quit
display bgp peer
display bgp routing-table
display ip routing-table`,
        },
        {
          title: '终端地址配置（PC 与 Server，按图设置静态地址与网关）',
          language: 'text',
          code: `branch-pc
  IP 地址 192.0.2.10
  子网掩码 255.255.255.0
  默认网关 192.0.2.1

app-srv
  IP 地址 198.51.100.10
  子网掩码 255.255.255.0
  默认网关 198.51.100.1`,
        },
        {
          title: '只配分支侧的对照：查看总部 local-preference 仍为默认 100（VRP）',
          language: 'text',
          code: `system-view
bgp 65300
 ipv4-family unicast
  undo peer 203.0.113.9 route-policy LP-FROM-A import
  undo peer 203.0.113.13 route-policy LP-FROM-B import
  quit
 quit
display bgp routing-table
display ip routing-table

system-view
bgp 65300
 ipv4-family unicast
  peer 203.0.113.9 route-policy LP-FROM-A import
  peer 203.0.113.13 route-policy LP-FROM-B import
  quit
 quit
display bgp routing-table`,
        },
        {
          title: '故障：shutdown branch-r G0/0/1 与恢复（VRP）',
          language: 'text',
          code: `system-view
interface GigabitEthernet0/0/1
 shutdown
 quit
display bgp peer
display bgp routing-table
display ip routing-table

system-view
interface GigabitEthernet0/0/1
 undo shutdown
 quit
display bgp peer
display bgp routing-table
display ip routing-table`,
        },
        {
          title: '双向业务与回程证据命令（PC、Server、branch-r 与 hq-r）',
          language: 'text',
          code: `branch-pc ping 198.51.100.10
app-srv ping 192.0.2.10

branch-r ping -a 192.0.2.1 198.51.100.10
hq-r ping -a 198.51.100.1 192.0.2.10

branch-r display bgp routing-table
branch-r display ip routing-table
hq-r display bgp routing-table
hq-r display ip routing-table
isp-a display bgp routing-table
isp-b display bgp routing-table`,
        },
      ],
      verification: [
        '四台路由器的相关 display bgp peer 均为 Established：branch-r 与 isp-a、isp-b；hq-r 与 isp-a、isp-b。',
        '正常时 branch-r 的 BGP 表有 198.51.100.0/24 经 A（local-preference 200，best）与经 B（100，非 best）；hq-r 的 BGP 表有 192.0.2.0/24 经 A（200，best）与经 B（100，非 best）。',
        'branch-r 的 IP 路由表 198.51.100.0/24 下一跳指向 isp-a；hq-r 的 IP 路由表 192.0.2.0/24 下一跳指向 isp-a。',
        'AS_PATH：branch-r 经 A 看到 65100 65300，经 B 看到 65200 65300；hq-r 经 A 看到 65100 65010，经 B 看到 65200 65010。',
        '双向业务：branch-pc ping 198.51.100.10 成功，app-srv ping 192.0.2.10 成功；branch-r 源 192.0.2.1 与 hq-r 源 198.51.100.1 的 ping 均成功。',
        '只配分支侧的对照：hq-r 的 192.0.2.0/24 两条路由 local-preference 都为默认 100，说明分支侧的 200 不跨 eBGP 传递；恢复 hq-r 策略后经 A 的变为 200。',
        '故障：branch-r G0/0/1 shutdown 后，branch-r 与 isp-a 的会话 Down，branch-r 只剩经 B 的 HQ 前缀；isp-a 撤回分支前缀，hq-r 只剩经 B 的分支前缀，IP 路由表下一跳指向 isp-b；双向 ping 经 B 成功。',
        '恢复：undo shutdown 后等待会话 Established，两侧 BGP 表重新出现经 A 的路由且 local-preference 200 为 best，IP 路由表回到 A，双向 ping 恢复。',
        'BFD 与 FRR 未配置；本课不给出收敛毫秒数，收敛时间以实际平台与配置为准。',
      ],
      expected: [
        '正常状态：去程 branch-pc 经 A 到 app-srv，回程 app-srv 经 A 到 branch-pc；两侧 BGP 表都有 A 与 B 两条候选，A 的 local-preference 为 200。',
        '只配 branch-r 时，branch-r 去程走 A；hq-r 的回程不受影响，其 192.0.2.0/24 两条候选 local-preference 都为默认 100。',
        '主链路故障：branch-r G0/0/1 shutdown 后，branch-r 去程切到 B，ISP-A 向 HQ 撤回分支前缀，hq-r 回程切到 B，双向业务经 B 恢复。',
        '恢复：接口 Up、会话重新 Established 后，两侧重新出现经 A 的路由，local-preference 200 让 A 重新成为 best，双向业务回到 A。',
        '本课不声称真实运营商、专线或 SLA 实测；图中两家 ISP 是合成逻辑角色。',
        '平台差异：display 字段、状态码与等待时间以实际 VRP 版本为准；本课不写虚构回显。',
      ],
      faults: [
        '主链路故障（branch-r，接口 G0/0/1 接 isp-a）：执行 interface GigabitEthernet0/0/1 与 shutdown；预期 branch-r 与 isp-a 的 eBGP 会话 Down，branch-r 只剩经 isp-b 的 HQ 前缀，ISP-A 撤回 192.0.2.0/24，hq-r 只剩经 isp-b 的分支前缀；branch-r 与 hq-r 的双向业务经 B 成功；hq-r 与 isp-a 的会话仍 Established，因为 ISP-A 到 HQ 的链路未断。恢复时执行 undo shutdown，等待 branch-r 与 isp-a 会话重新 Established。',
        '单侧策略缺失对照（hq-r，BGP 65300）：移除 hq-r 对 ISP-A 与 ISP-B 的 import route-policy 调用，保留 branch-r 的 200 与 100；预期 branch-r 去程仍走 A，hq-r 的 192.0.2.0/24 两条候选 local-preference 都为默认 100，回程 best 由后续选优步骤决定；恢复 hq-r 的策略调用后，经 A 的候选变为 200。该对照说明 local-pref 不跨 eBGP 传递，只控制本 AS 出站。',
      ],
      recovery: [
        '主链路恢复：在 branch-r G0/0/1 执行 undo shutdown，确认接口 Up 与直连地址恢复；等待 branch-r 与 isp-a 的 eBGP 会话重新 Established，确认 branch-r 的 BGP 表重新出现 198.51.100.0/24 经 A 且 local-preference 200 为 best，IP 路由表下一跳回到 isp-a。',
        '回程恢复：在 hq-r 确认从 isp-a 重新收到 192.0.2.0/24，local-preference 200 为 best，IP 路由表下一跳回到 isp-a；执行 branch-pc 到 app-srv 与 app-srv 到 branch-pc 的双向 ping。',
        '单侧策略恢复：在 hq-r 恢复对 203.0.113.9 与 203.0.113.13 的 import route-policy 调用，确认两条候选 local-preference 分别为 200 与 100，A 为 best。',
        '恢复判断顺序：接口状态、eBGP 会话、两侧 BGP 表、两侧 IP 路由表、双向 ping；一侧恢复不代表业务恢复。',
      ],
      status: 'guide-only',
      statusNote: '依据公开标准与厂商文档编写，尚未在指定平台实机执行。',
      sources: [
        { title: 'RFC 4271 A Border Gateway Protocol 4 (BGP-4)', url: 'https://www.rfc-editor.org/rfc/rfc4271' },
        { title: 'RFC 5737 IPv4 Address Blocks Reserved for Documentation', url: 'https://www.rfc-editor.org/rfc/rfc5737' },
        { title: '华为企业技术支持', url: 'https://info.support.huawei.com/' },
      ],
    },
    challenges: [
      {
        id: 'wan-choice-direction-control',
        kind: 'choice',
        reviewStepIds: ['wan-step-local-pref', 'wan-step-return'],
        prompt: '分支去总部的路径与总部回分支的路径，分别由哪一侧的什么配置决定？',
        hint: 'local-pref 只在本地 AS 内传播，eBGP 不携带。',
        options: [
          {
            id: 'a',
            label: 'branch-r 设置 local-preference 200 后，hq-r 的回程也会自动走 A',
            explanation: 'local-pref 不跨 eBGP 传递；branch-r 的设置只影响分支自己的出站选路，hq-r 的回程由 hq-r 自己的 BGP 表决定。',
          },
          {
            id: 'b',
            label: '分支去总部由 branch-r 对 HQ 路由的 local-preference 与选优决定；总部回分支由 hq-r 对分支路由的 local-preference 与选优决定，两侧独立配置',
            correct: true,
            explanation: '去程是 branch-r 的出站方向，回程是 hq-r 的出站方向；两侧各自在入方向策略中设置 local-preference，才能形成双向主备。',
          },
          {
            id: 'c',
            label: '两条路径的 AS_PATH 长度相同，所以主备由 AS_PATH 自动决定',
            explanation: 'AS_PATH 长度相同无法区分主备；选优在 local-pref 之后才比较 AS_PATH，主备应显式用 local-preference 等属性设计。',
          },
        ],
        explanation: '去程由 branch-r 控制，回程由 hq-r 控制；local-pref 只在本 AS 生效，eBGP 不传递。只配一侧会出现去程与回程不对称。',
      },
      {
        id: 'wan-open-dual-evidence',
        kind: 'open',
        reviewStepIds: ['wan-step-failure', 'wan-step-evidence'],
        prompt: '主链路 G0/0/1 故障后业务仍不通，请给出双向证据链与恢复步骤：分支侧看什么、总部侧看什么、如何确认回程已切到备链路。',
        hint: '接口、eBGP 会话、BGP 表 best、IP 路由表、双向 ping；两侧都要看。',
        explanation: '分支侧看 G0/0/1 状态、与 isp-a 的 peer 状态、BGP 表是否只剩经 B 的 HQ 前缀、IP 路由表下一跳是否指向 isp-b。总部侧看与 isp-a 的 peer 是否仍 Established（ISP-A 到 HQ 的链路未断）、BGP 表是否撤回经 A 的分支前缀、只剩经 B 的路由、IP 路由表下一跳指向 isp-b。再用 branch-pc ping app-srv 与 hq-r 源 198.51.100.1 ping 192.0.2.10 双向验证。恢复时 undo shutdown G0/0/1，等待 peer Established、两侧 BGP 表重新出现经 A 的路由且 local-preference 200 为 best、IP 路由表回 A，再复测双向。',
      },
    ],
    summary: [
      '四条链路与四个 AS：branch 65010、ISP-A 65100、ISP-B 65200、HQ 65300；ISP 只转发客户前缀。',
      'branch-r 与 hq-r 各自 network 自己的 LAN；分支前缀与总部前缀通过两家 ISP 的 eBGP 传播。',
      'branch-r 与 hq-r 各自用入方向 local-preference 200 与 100 控制出站；local-pref 只在本地 AS 生效，eBGP 不传递。',
      '正常时双向走 A；只配一侧会出现非对称，回程要单独看 hq-r 的 BGP 表与 IP 路由表。',
      '主链路 G0/0/1 shutdown 后，branch-r 去程切 B，ISP-A 撤回分支前缀，hq-r 回程切 B；恢复后 A 重新成为 best。',
      'BFD 与 FRR 需要两端支持、会话与备路径预安装等前置条件，本课不配置，不承诺毫秒级收敛。',
      '证据顺序：接口、peer、两侧 BGP 表、两侧 IP 路由表、双向 ping；两侧都看才算业务恢复。',
    ],
    misconceptions: [
      { wrong: '两条上行都 Up，双出口就自动主备。', right: '主备需要显式的 local-preference 或等价策略；两条链路都在时，选路由属性比较决定。' },
      { wrong: '在 branch-r 设 local-preference 200，hq-r 的回程也会跟着走 A。', right: 'local-pref 只在本地 AS 内传播，eBGP 更新不携带；hq-r 的回程由 hq-r 自己的 BGP 表决定。' },
      { wrong: '两条路径 AS_PATH 长度相同，主备由 AS_PATH 自动决定。', right: '长度相同无法区分主备；主备应在 local-preference 等更靠前的属性上显式设计。' },
      { wrong: 'eBGP 邻居之间会传递 local-preference。', right: 'local-preference 只在本地 AS 内有效，eBGP 更新不携带，因此不能靠一侧策略影响另一侧。' },
      { wrong: '看到 branch-r 去程切到 B 就说明业务已恢复。', right: '回程由 hq-r 决定；hq-r 的 BGP 表与 IP 路由表也要切到 B，才能双向恢复。' },
      { wrong: '配置 BFD 就一定毫秒级切换。', right: 'BFD 需要两端支持与联动配置，FRR 需要备路径预安装；收敛时间与平台、定时器、路由规模有关，本课不配置也不承诺毫秒数。' },
    ],
    sources: [
      { title: 'RFC 4271 A Border Gateway Protocol 4 (BGP-4)', url: 'https://www.rfc-editor.org/rfc/rfc4271', note: 'BGP-4 路径属性、决策过程与 eBGP 会话。' },
      { title: 'RFC 4271 §5.1.5 LOCAL_PREF', url: 'https://www.rfc-editor.org/rfc/rfc4271#section-5.1.5', note: 'LOCAL_PREF 只在本地 AS 内传播。' },
      { title: 'RFC 1997 BGP Communities Attribute', url: 'https://www.rfc-editor.org/rfc/rfc1997', note: 'BGP 团体属性，入站控制的扩展手段。' },
      { title: 'RFC 5880 Bidirectional Forwarding Detection (BFD)', url: 'https://www.rfc-editor.org/rfc/rfc5880', note: 'BFD 检测协议，proTheory 中说明前置条件。' },
      { title: 'RFC 5737 IPv4 Address Blocks Reserved for Documentation', url: 'https://www.rfc-editor.org/rfc/rfc5737', note: '本课 192.0.2.0/24、198.51.100.0/24、203.0.113.0/24 的来源。' },
      { title: '华为企业技术支持', url: 'https://info.support.huawei.com/', note: 'VRP 上 BGP、route-policy 与 local-preference 配置入口。' },
    ],
    publicationStatus: 'published',
  },
]