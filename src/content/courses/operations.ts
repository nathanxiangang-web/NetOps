import type { Course } from '../../domain/types'

export const operationsCourses: Course[] = [
  {
    id: 'l3-ipv6-dual-stack',
    title: 'IPv6 寻址与双栈互联：为什么 IPv4 通、IPv6 不通？',
    question: '同一个接口已经配了 IPv4，为什么 IPv6 仍然 ping 不通？',
    level: 'L3',
    minutes: 55,
    goals: [
      '说明同一接口双栈地址与 /64 前缀的关系，区分 IPv4 与 IPv6 两套独立的路由与转发。',
      '解释全局单播、链路本地地址与 NDP 的 NS/NA 如何共同完成邻居发现与地址解析。',
      '区分 RA/SLAAC、DHCPv6 与静态地址的适用边界，不把 IPv6 当成 IPv4 的长地址版本。',
      '用接口表、路由表、邻居表与 ping ipv6 证据定位 IPv6 单向不通。',
      '说明移除 IPv6 回程时 IPv4 仍通的原因，并完成恢复与复测。',
    ],
    prerequisites: ['l3-static-return'],
    topicIds: ['ipv6', 'dual-stack', 'ndp', 'ra-slaac'],
    topologyId: 'topo-l3-ipv6',
    steps: [
      {
        id: 'ipv6-step-dual-stack',
        title: '一个接口，两套地址',
        plainText:
          'PC-A 的网卡同时有 192.0.2.10/24 和 2001:db8:10::10/64，R-A 的 G0/0/0 同时有 192.0.2.1/24 和 2001:db8:10::1/64。IPv4 与 IPv6 是两套独立的地址与转发，IPv4 配好不代表 IPv6 也配好。',
        professionalText:
          '双栈接口同时启用 IPv4 与 IPv6 协议栈，两种地址各自拥有独立的邻居表、路由表和转发缓存。IPv6 单播地址按作用域分为全局单播与链路本地；本课 2001:db8:10::/64 是全局单播前缀，fe80::/10 是每个启用 IPv6 的接口自动形成的链路本地前缀。IPv6 不使用广播，链路层地址解析由 NDP 的 NS/NA 完成。',
        focusNodeIds: ['pc-a', 'r-a'],
        focusEdgeIds: ['ipv6-pc-ra'],
        evidenceText:
          '在 R-A 上执行 display ipv6 interface GigabitEthernet0/0/0，确认接口同时存在 2001:db8:10::1/64、自动生成的 fe80:: 链路本地地址，且 IPv6 协议为 Up；在 PC-A 上确认双栈地址与两个默认网关。',
        directionHints: ['先确认接口双栈是否都启用', '再确认全局地址与链路本地地址', '最后核对主机两个默认网关'],
      },
      {
        id: 'ipv6-step-address-types',
        title: '全局地址、链路本地与 NDP',
        plainText:
          'PC-A 要访问 2001:db8:20::10，先要知道第一跳的链路层地址。IPv6 用 NS/NA 做地址解析：PC-A 发 NS 询问 2001:db8:10::1 的 MAC，R-A 用 NA 回答。这个解析结果进入邻居表。',
        professionalText:
          'NDP 由 ICMPv6 承载，NS（Type 135）与 NA（Type 136）完成地址解析和邻居不可达检测，RS（Type 133）与 RA（Type 134）完成路由器发现、前缀通告与默认路由下发。链路本地地址只在单条链路上有效，不能跨路由器转发；全局地址用于跨网段通信。每个接口加入 solicited-node 组播组，NS 发往该组播地址而不是广播。',
        focusNodeIds: ['r-a', 'pc-a'],
        focusEdgeIds: ['ipv6-pc-ra'],
        evidenceText:
          '在 R-A 上执行 display ipv6 neighbors，确认 2001:db8:10::10 或 PC-A 的链路本地地址对应的链路层地址存在；在 PC-A 上查看 IPv6 邻居缓存。',
        directionHints: ['先看 NS/NA 是否完成', '再看邻居表是否有对端', '最后看全局地址是否在同前缀内'],
      },
      {
        id: 'ipv6-step-ra-slaac',
        title: 'RA、SLAAC 与 DHCPv6 的边界',
        plainText:
          '路由器可以周期性发送 RA，告诉主机本链路的前缀、默认路由和一些标志。主机用 RA 前缀加自己的接口标识生成地址，这叫 SLAAC；DHCPv6 则可由服务器分配地址或只下发 DNS 等参数。本课的最小实验用静态地址与静态网关，不强制启用 RA。',
        professionalText:
          'RA 携带前缀信息、默认路由器生存时间与 M/O 等标志。M 置位表示主机通过 DHCPv6 获取地址，O 置位表示通过 DHCPv6 获取其他配置；A 标志控制该前缀是否可用于 SLAAC。SLAAC 要求前缀长度为 /64，主机生成接口标识后还要做重复地址检测。DHCPv6 有状态分配地址，无状态只下发参数，二者与 RA 可以配合，但配置必须一致，否则主机可能拿到互相矛盾的地址或网关。',
        focusNodeIds: ['r-a', 'pc-a'],
        focusEdgeIds: ['ipv6-pc-ra'],
        evidenceText:
          '若选择静态方式，确认 PC-A 的 IPv6 地址与网关都是手工配置，且没有同时收到会覆盖它们的 RA；若做 RA 进阶，在 R-A 上查看 RA 发送配置，在 PC-A 上确认地址来源与前缀。',
        directionHints: ['先确认地址来源是静态还是自动', '再看 RA 的 M/O/A 标志', '最后确认 DHCPv6 是否参与'],
      },
      {
        id: 'ipv6-step-static-return',
        title: 'IPv4 与 IPv6 各自选路',
        plainText:
          'R-A 要去 2001:db8:20::/64，需要一条 IPv6 静态路由指向 R-B 的 2001:db8:12::2；R-B 要回 2001:db8:10::/64，需要一条 IPv6 静态路由指向 R-A 的 2001:db8:12::1。IPv4 的两条静态路由是另外两张表里的条目，互不替代。',
        professionalText:
          'IPv6 路由表与 IPv4 路由表分开维护，目的前缀、下一跳与出接口都按地址族独立解析。本课 R-A 的 IPv4 去程是 198.51.100.0/24 via 203.0.113.2，IPv6 去程是 2001:db8:20::/64 via 2001:db8:12::2；R-B 的 IPv4 回程是 192.0.2.0/24 via 203.0.113.1，IPv6 回程是 2001:db8:10::/64 via 2001:db8:12::1。使用链路本地地址作下一跳时，必须同时指定出接口；使用全局地址作下一跳时只写地址即可，具体写法随设备实现。',
        focusNodeIds: ['r-a', 'r-b', 'srv-b'],
        focusEdgeIds: ['ipv6-ra-rb', 'ipv6-rb-srv'],
        evidenceText:
          '在 R-A 与 R-B 上分别执行 display ipv6 routing-table 与 display ip routing-table，逐条核对 IPv6 与 IPv4 的目的前缀、下一跳和出接口。',
        directionHints: ['先看 IPv6 去程是否指向 R-B', '再看 IPv6 回程是否指向 R-A', '最后单独核对 IPv4 两张表'],
      },
      {
        id: 'ipv6-step-fault',
        title: 'IPv4 通、IPv6 不通的故障',
        plainText:
          '在 R-B 上删除 2001:db8:10::/64 的 IPv6 回程，PC-A 访问 198.51.100.10 仍然成功，访问 2001:db8:20::10 失败。原因不是链路坏了，而是 IPv6 的回程路由单独缺失，IPv4 路由表没有变化。',
        professionalText:
          'IPv4 与 IPv6 的转发平面相互独立，删除 IPv6 回程只影响 IPv6 路由表。PC-A 的 IPv4 请求仍按 192.0.2.0/24 与 R-B 的 IPv4 回程返回；IPv6 请求能到达 SRV-B，但 SRV-B 的回复在 R-B 找不到 2001:db8:10::/64，回程断掉。若把回程前缀写错，例如误写成 2001:db8:10::/48，也会因为不匹配而表现为同类失败；不要用一次 IPv4 ping 成功推断 IPv6 也正常。',
        focusNodeIds: ['r-b', 'r-a', 'srv-b'],
        focusEdgeIds: ['ipv6-rb-srv', 'ipv6-ra-rb'],
        evidenceText:
          '故障前后在 R-B 上对比 display ipv6 routing-table，确认 2001:db8:10::/64 是否存在；同时在 PC-A 上分别 ping 198.51.100.10 与 2001:db8:20::10，记录 IPv4 正例与 IPv6 反例。',
        directionHints: ['先确认 IPv4 正例仍成立', '再看 IPv6 回程条目是否消失', '最后区分去程与回程'],
      },
      {
        id: 'ipv6-step-evidence',
        title: '用三类证据恢复',
        plainText:
          '恢复时先把 2001:db8:10::/64 的 IPv6 回程加回 R-B，再看 R-B 的 IPv6 路由表、R-A 与 R-B 的邻居表、以及两端的 ping ipv6。只看到 ping 失败不够，要把接口、邻居、路由三层证据放在一起。',
        professionalText:
          '恢复顺序是接口地址与协议状态、邻居解析、路由表条目、端到端探测。display ipv6 interface 确认地址与前缀，display ipv6 neighbors 确认下一跳的链路层地址已解析，display ipv6 routing-table 确认回程前缀与下一跳，ping ipv6 只作为最终验证。若使用 link-local 下一跳，还要核对静态路由是否带出接口，否则设备可能无法确定邻接关系。',
        focusNodeIds: ['pc-a', 'r-a', 'r-b', 'srv-b'],
        focusEdgeIds: ['ipv6-pc-ra', 'ipv6-ra-rb', 'ipv6-rb-srv'],
        evidenceText:
          '在 R-B 恢复静态路由后，依次检查 display ipv6 routing-table、display ipv6 neighbors，再从 PC-A 执行 ping 2001:db8:20::10，并复测 IPv4 的 198.51.100.10。',
        directionHints: ['先恢复路由条目', '再确认邻居解析', '最后做双栈对照复测'],
      },
    ],
    why: [
      {
        heading: '为什么 IPv4 通不代表 IPv6 通',
        paragraphs: [
          'IPv4 与 IPv6 各自维护地址、邻居、路由与转发状态。同一台设备上 IPv4 路由正确，只说明 IPv4 的选路与回程成立，不能证明 IPv6 的前缀、NDP 或回程也正确。',
          '本课的故障只删除 R-B 的 IPv6 回程，IPv4 的 192.0.2.0/24 回程仍然存在，所以出现“IPv4 通、IPv6 不通”的典型现象。',
        ],
      },
      {
        heading: '为什么 /64 与回程要单独看',
        paragraphs: [
          '/64 是 SLAAC 生成接口标识的前提，也是本课所有 IPv6 网段的前缀长度。前缀长度不一致会让主机与路由器的网段判断错位。',
          'IPv6 同样需要双向路由。去程到达 SRV-B 并不等于回程能回到 2001:db8:10::/64；回程缺失时，表现与 IPv4 单向超时完全一样。',
        ],
      },
    ],
    theory: [
      {
        heading: '双栈与地址作用域',
        paragraphs: [
          '双栈接口同时运行 IPv4 与 IPv6，两种协议各自有独立的地址表、邻居表与路由表。',
          'IPv6 全局单播地址用于跨网段通信，链路本地地址 fe80::/10 只在单条链路上有效；每个启用 IPv6 的接口都会形成链路本地地址。',
          'IPv6 没有广播，地址解析与路由器发现都依赖 ICMPv6 承载的 NDP。',
        ],
        bullets: ['IPv4 与 IPv6 路由表独立', '全局地址跨网段，链路本地只在本链路', 'NDP 用组播而不是广播'],
      },
      {
        heading: 'NDP 的 NS/NA 与邻居表',
        paragraphs: [
          'NS 用于询问目标地址对应的链路层地址，NA 用于回答；两者都承载在 ICMPv6 中。',
          '解析结果进入邻居表，后续转发直接查表；邻居表项会老化，需要时可再次触发 NS。',
          '本课 PC-A 访问 R-A 的 2001:db8:10::1 时，先完成 NS/NA，才能把帧发给 R-A 的链路层地址。',
        ],
      },
      {
        heading: 'RA/SLAAC 与 DHCPv6',
        paragraphs: [
          'RA 通告前缀、默认路由与 M/O/A 标志；SLAAC 用 RA 前缀加接口标识生成地址，并要求 /64 前缀。',
          'DHCPv6 有状态分配地址，无状态只下发 DNS 等参数；RA 的 M/O 标志决定主机是否使用 DHCPv6。',
          '本课最小实验使用静态地址与静态网关，不强制部署 RA；RA/SLAAC/DHCPv6 作为理解地址来源的进阶内容。',
        ],
        bullets: ['RA 通告前缀与默认路由', 'SLAAC 依赖 /64', 'DHCPv6 可分配地址或只下发参数'],
      },
      {
        heading: 'IPv6 静态路由与独立回程',
        paragraphs: [
          'IPv6 静态路由由目的前缀、前缀长度与下一跳组成，写入独立的 IPv6 路由表。',
          '使用全局地址作下一跳时只写地址；使用链路本地地址作下一跳时必须同时指定出接口，否则设备无法确定邻接链路。',
          '端到端要同时具备去程与回程，任何一侧缺 IPv6 回程都会表现为 IPv6 单向超时。',
        ],
      },
    ],
    proTheory: [
      {
        heading: '前缀长度、接口标识与地址生成',
        paragraphs: [
          'SLAAC 要求 /64 前缀，主机在此基础上生成 64 位接口标识。前缀长度不是 /64 时，常见主机的 SLAAC 行为会受限或不启用。',
          '接口标识可由 EUI-64 或稳定隐私地址机制生成；同一前缀下不同主机必须得到不同地址，重复地址检测用于发现冲突。',
          '本课全部网段使用 /64，静态地址与 RA 生成地址都遵守同一前缀边界。',
        ],
      },
      {
        heading: 'ICMPv6 与过滤边界',
        paragraphs: [
          'NDP 依赖 ICMPv6 的 NS/NA/RS/RA；过度过滤 ICMPv6 会同时破坏地址解析、路由器发现与差错报告。',
          'IPv6 首部没有校验和，ICMPv6 自带校验和；分片由源端处理，中间路由器不重组。',
          '排障时要把“ICMPv6 被过滤”与“路由缺失”分开验证，不能只用一次 ping 失败下结论。',
        ],
      },
      {
        heading: '链路本地下一跳与设备差异',
        paragraphs: [
          '链路本地地址只在单条链路上唯一，跨链路重复是正常现象，因此静态路由使用链路本地下一跳时必须绑定出接口。',
          '不同厂商对全局下一跳是否允许附加出接口、对链路本地下一跳的参数顺序存在差异，命令要以实际设备文档为准。',
          '本课默认使用全局地址 2001:db8:12::1 与 2001:db8:12::2 作下一跳，避免把平台差异写成通用结论。',
        ],
      },
      {
        heading: 'RA 与 DHCPv6 的一致性',
        paragraphs: [
          'RA 的 M/O 标志、前缀的 A 标志与 DHCPv6 服务端配置必须一致。M 置位但 DHCPv6 不可用时，主机可能拿不到地址；O 置位但未提供参数时，DNS 等配置会缺失。',
          'RA 与 DHCPv6 可以共存，但地址来源要可解释；同一主机不应同时被静态地址和自动前缀覆盖。',
          '本课把 RA/SLAAC/DHCPv6 作为进阶理论，最小实验只要求静态地址与静态网关可复现。',
        ],
      },
    ],
    lab: {
      platform: 'eNSP',
      devices: [
        '2 台 AR 系列路由器：R-A、R-B',
        '1 台 PC：PC-A',
        '1 台 Server：SRV-B',
        '1 台实验记录主机，用于保存配置与验证输出',
      ],
      versions: '以合法取得且支持 IPv6 的 VRP 镜像版本为准',
      requirements: [
        '安装 eNSP 并准备合法可用的 AR 镜像；若镜像默认未启用 IPv6，先在系统视图执行 ipv6。',
        'PC-A 与 SRV-B 使用双栈静态地址，IPv4 与 IPv6 网关分别配置。',
        'R-A、R-B 的接口同时配置 IPv4 与 IPv6 地址；本实验不依赖 RA，PC 使用静态 IPv6 网关。',
        '全部地址只使用 192.0.2.0/24、198.51.100.0/24、203.0.113.0/30 与 2001:db8::/32。',
        'IPv6 静态路由使用全局地址作下一跳；若改用链路本地下一跳，命令必须同时指定出接口，写法随设备差异调整。',
        '命令可能因 VRP 版本差异调整，以设备实际提示为准。',
      ],
      addressing: [
        'PC-A · 网卡 · 192.0.2.10/24 + 2001:db8:10::10/64 · IPv4 网关 192.0.2.1，IPv6 网关 2001:db8:10::1',
        'R-A · G0/0/0 · 192.0.2.1/24 + 2001:db8:10::1/64 · 接 PC-A',
        'R-A · G0/0/1 · 203.0.113.1/30 + 2001:db8:12::1/64 · 接 R-B G0/0/0',
        'R-B · G0/0/0 · 203.0.113.2/30 + 2001:db8:12::2/64 · 接 R-A G0/0/1',
        'R-B · G0/0/1 · 198.51.100.1/24 + 2001:db8:20::1/64 · 接 SRV-B',
        'SRV-B · 网卡 · 198.51.100.10/24 + 2001:db8:20::10/64 · IPv4 网关 198.51.100.1，IPv6 网关 2001:db8:20::1',
        'R-A · IPv4 静态 · 198.51.100.0/24 via 203.0.113.2',
        'R-B · IPv4 静态 · 192.0.2.0/24 via 203.0.113.1',
        'R-A · IPv6 静态 · 2001:db8:20::/64 via 2001:db8:12::2',
        'R-B · IPv6 静态 · 2001:db8:10::/64 via 2001:db8:12::1',
        'R-A/R-B · 链路本地 · 各接口自动生成 fe80:: 地址，用于 NDP 与可选下一跳',
      ],
      tasks: [
        {
          title: '配置双栈接口与主机网关',
          steps: [
            '在 R-A 上启用 ipv6，为 G0/0/0 配置 192.0.2.1/24 与 2001:db8:10::1/64，为 G0/0/1 配置 203.0.113.1/30 与 2001:db8:12::1/64。',
            '在 R-B 上启用 ipv6，为 G0/0/0 配置 203.0.113.2/30 与 2001:db8:12::2/64，为 G0/0/1 配置 198.51.100.1/24 与 2001:db8:20::1/64。',
            '在 PC-A 配置 192.0.2.10/24、网关 192.0.2.1，并配置 2001:db8:10::10/64、网关 2001:db8:10::1。',
            '在 SRV-B 配置 198.51.100.10/24、网关 198.51.100.1，并配置 2001:db8:20::10/64、网关 2001:db8:20::1。',
            '用 display ipv6 interface 检查两个路由器的接口地址、链路本地地址与协议状态。',
          ],
          observe: '每个接口应同时出现 IPv4 地址、IPv6 全局地址与 fe80:: 链路本地地址；PC 与 Server 的两个默认网关都要填写。',
        },
        {
          title: '配置 IPv4/IPv6 静态路由并验证双向',
          steps: [
            '在 R-A 配置 IPv4 静态 198.51.100.0/24 via 203.0.113.2，以及 IPv6 静态 2001:db8:20::/64 via 2001:db8:12::2。',
            '在 R-B 配置 IPv4 静态 192.0.2.0/24 via 203.0.113.1，以及 IPv6 静态 2001:db8:10::/64 via 2001:db8:12::1。',
            '在 R-A 与 R-B 上分别执行 display ipv6 routing-table 与 display ip routing-table。',
            '从 PC-A ping 198.51.100.10，确认 IPv4 正例成功。',
            '从 R-A 执行 ping ipv6 2001:db8:20::10，从 SRV-B 反向 ping 2001:db8:10::10，确认 IPv6 双向成功。',
          ],
          observe: 'IPv4 与 IPv6 路由表应各自出现对应的静态前缀；两个地址族的 ping 结果要分别记录，不能用 IPv4 结果代替 IPv6。',
        },
        {
          title: '移除 IPv6 回程并保持 IPv4 正例',
          steps: [
            '在 R-B 上删除 IPv6 静态 2001:db8:10::/64。',
            '执行 display ipv6 routing-table，确认该前缀消失，而 IPv4 的 192.0.2.0/24 仍在。',
            '从 PC-A 再次 ping 198.51.100.10，确认 IPv4 仍然成功。',
            '从 PC-A ping 2001:db8:20::10，确认 IPv6 失败。',
            '从 R-B 执行 ping ipv6 2001:db8:10::10，确认目标侧回程探测同样失败。',
          ],
          observe: '同一台 R-B 上 IPv4 回程仍在、IPv6 回程缺失，形成 IPv4 通、IPv6 不通的对照；失败 ping 只作辅助，主要证据是 R-B 的 IPv6 路由表。',
        },
        {
          title: '恢复并复核三类证据',
          steps: [
            '在 R-B 恢复 IPv6 静态 2001:db8:10::/64 via 2001:db8:12::1。',
            '执行 display ipv6 routing-table，确认回程前缀与下一跳恢复。',
            '执行 display ipv6 neighbors，确认 2001:db8:10::10 的邻居表项存在。',
            '从 PC-A ping 2001:db8:20::10，并从 SRV-B 反向 ping 2001:db8:10::10。',
            '复测 IPv4 的 198.51.100.10，确认双栈都回到基线。',
          ],
          observe: '恢复后 IPv6 与 IPv4 都应成功；邻居表、路由表与 ping 三层证据一致，才说明恢复完整。',
        },
      ],
      commands: [
        {
          title: 'R-A 完整双栈配置、IPv4/IPv6 静态路由与验证（VRP，命令随版本可能调整）',
          language: 'text',
          code: `system-view
sysname R-A
ipv6
interface GigabitEthernet0/0/0
 ip address 192.0.2.1 255.255.255.0
 ipv6 enable
 ipv6 address 2001:db8:10::1 64
 quit
interface GigabitEthernet0/0/1
 ip address 203.0.113.1 255.255.255.252
 ipv6 enable
 ipv6 address 2001:db8:12::1 64
 quit
ip route-static 198.51.100.0 255.255.255.0 203.0.113.2
ip route-static 2001:db8:20:: 64 2001:db8:12::2
display ipv6 interface GigabitEthernet0/0/0
display ipv6 interface GigabitEthernet0/0/1
display ipv6 routing-table
display ipv6 neighbors
ping ipv6 2001:db8:20::10`,
        },
        {
          title: 'R-B 完整双栈配置、IPv4/IPv6 静态路由与验证（VRP，命令随版本可能调整）',
          language: 'text',
          code: `system-view
sysname R-B
ipv6
interface GigabitEthernet0/0/0
 ip address 203.0.113.2 255.255.255.252
 ipv6 enable
 ipv6 address 2001:db8:12::2 64
 quit
interface GigabitEthernet0/0/1
 ip address 198.51.100.1 255.255.255.0
 ipv6 enable
 ipv6 address 2001:db8:20::1 64
 quit
ip route-static 192.0.2.0 255.255.255.0 203.0.113.1
ip route-static 2001:db8:10:: 64 2001:db8:12::1
display ipv6 interface GigabitEthernet0/0/1
display ipv6 routing-table
display ipv6 neighbors
ping ipv6 2001:db8:10::10`,
        },
        {
          title: 'PC-A 与 SRV-B 的双栈静态地址、网关与端到端验证（eNSP 终端）',
          language: 'text',
          code: `PC-A
IPv4 地址 192.0.2.10/24，IPv4 网关 192.0.2.1
IPv6 地址 2001:db8:10::10/64，IPv6 网关 2001:db8:10::1

SRV-B
IPv4 地址 198.51.100.10/24，IPv4 网关 198.51.100.1
IPv6 地址 2001:db8:20::10/64，IPv6 网关 2001:db8:20::1

PC-A 验证
ping 192.0.2.1
ping 198.51.100.10
ping 2001:db8:10::1
ping 2001:db8:20::10

SRV-B 反向验证
ping 2001:db8:10::10`,
        },
        {
          title: 'IPv6 回程故障注入与恢复（R-B，VRP，命令随版本可能调整）',
          language: 'text',
          code: `system-view
undo ip route-static 2001:db8:10:: 64 2001:db8:12::1
display ipv6 routing-table
display ip routing-table
ping ipv6 2001:db8:10::10

ip route-static 2001:db8:10:: 64 2001:db8:12::1
display ipv6 routing-table
display ipv6 neighbors
ping ipv6 2001:db8:10::10`,
        },
      ],
      verification: [
        'display ipv6 interface 显示 R-A 与 R-B 各接口的全局地址、fe80:: 链路本地地址与协议 Up。',
        'R-A 的 IPv6 路由表出现 2001:db8:20::/64，下一跳 2001:db8:12::2。',
        'R-B 的 IPv6 路由表出现 2001:db8:10::/64，下一跳 2001:db8:12::1。',
        'display ipv6 neighbors 显示对端全局地址或链路本地地址对应的链路层地址。',
        'PC-A 执行 ping 192.0.2.10 的网关与 198.51.100.10 均成功，IPv4 基线成立。',
        'R-A 执行 ping ipv6 2001:db8:20::10 成功，SRV-B 反向 ping 2001:db8:10::10 成功。',
        '删除 R-B 的 2001:db8:10::/64 回程后，IPv4 的 198.51.100.10 仍成功，IPv6 的 2001:db8:20::10 失败。',
        '恢复回程后 IPv6 双向 ping 恢复，IPv4 仍成功。',
      ],
      expected: [
        '双栈接口与两张路由表都正确时，IPv4 与 IPv6 可同时互通。',
        'IPv4 与 IPv6 的转发相互独立，IPv4 成功不能证明 IPv6 正常。',
        '移除 R-B 的 IPv6 回程后，IPv6 出现单向超时，IPv4 正例保持不变。',
        '恢复 IPv6 回程并确认邻居表后，IPv6 恢复，双栈回到基线。',
      ],
      faults: [
        'R-B 缺少 2001:db8:10::/64 的 IPv6 回程：IPv6 请求到达 SRV-B，回复在 R-B 无法回到源网段。',
        'IPv6 回程前缀写错，例如写成 2001:db8:10::/48：前缀不匹配，表现与回程缺失同类。',
        'PC-A 或 SRV-B 的 IPv6 网关写错：去程在第一跳就无法开始。',
        '使用链路本地地址作下一跳但未指定出接口：设备无法确定邻接链路，静态路由不可用。',
        '接口未启用 IPv6 或地址前缀长度与规划不一致：接口无全局地址或网段判断错位。',
        'RA 与静态地址同时生效但未核对来源：主机地址或默认网关可能被自动配置覆盖。',
      ],
      recovery: [
        '在 R-B 恢复 2001:db8:10::/64 via 2001:db8:12::1，并在 R-A 保留 2001:db8:20::/64 via 2001:db8:12::2。',
        '逐条核对 IPv6 目的前缀、前缀长度与下一跳，确认与拓扑地址一致。',
        '确认两端主机 IPv6 网关分别为 2001:db8:10::1 与 2001:db8:20::1。',
        '使用链路本地下一跳时补齐出接口，并用 display ipv6 neighbors 确认解析成功。',
        '恢复后同时复测 IPv4 与 IPv6，确认两个地址族都回到基线。',
      ],
      status: 'guide-only',
      statusNote: '依据 RFC/厂商文档编写，尚未在指定平台实机执行',
      sources: [
        { title: 'RFC 8200: Internet Protocol, Version 6 (IPv6) Specification', url: 'https://www.rfc-editor.org/rfc/rfc8200' },
        { title: 'RFC 4291: IP Version 6 Addressing Architecture', url: 'https://www.rfc-editor.org/rfc/rfc4291' },
        { title: 'RFC 4861: Neighbor Discovery for IP version 6 (IPv6)', url: 'https://www.rfc-editor.org/rfc/rfc4861' },
        { title: 'RFC 4862: IPv6 Stateless Address Autoconfiguration', url: 'https://www.rfc-editor.org/rfc/rfc4862' },
        { title: 'RFC 8415: Dynamic Host Configuration Protocol for IPv6 (DHCPv6)', url: 'https://www.rfc-editor.org/rfc/rfc8415' },
        { title: 'RFC 3849: IPv6 Address Prefix Reserved for Documentation', url: 'https://www.rfc-editor.org/rfc/rfc3849' },
        { title: 'RFC 5737: IPv4 Address Blocks Reserved for Documentation', url: 'https://www.rfc-editor.org/rfc/rfc5737' },
        { title: '华为企业业务技术支持文档', url: 'https://info.support.huawei.com/' },
      ],
    },
    challenges: [
      {
        id: 'ipv6-choice-family',
        kind: 'choice',
        reviewStepIds: ['ipv6-step-static-return', 'ipv6-step-fault'],
        prompt: 'PC-A 能 ping 通 198.51.100.10，但 ping 2001:db8:20::10 超时。最合理的判断是？',
        hint: '先分清 IPv4 与 IPv6 是否共用同一张路由表。',
        options: [
          {
            id: 'ipv6-choice-family-a',
            label: 'IPv6 会自动继承 IPv4 的回程，超时只可能是物理链路故障',
            correct: false,
            explanation: 'IPv4 与 IPv6 的路由表独立，IPv4 回程存在不会自动生成 IPv6 回程。',
          },
          {
            id: 'ipv6-choice-family-b',
            label: 'IPv4 与 IPv6 使用独立路由表，R-B 可能缺少 2001:db8:10::/64 的 IPv6 回程',
            correct: true,
            explanation: '本课故障正是删除 R-B 的 IPv6 回程；IPv4 的 192.0.2.0/24 回程仍在，所以 IPv4 保持成功。',
          },
          {
            id: 'ipv6-choice-family-c',
            label: 'IPv4 能通说明双栈已经全部正确，IPv6 失败与路由无关',
            correct: false,
            explanation: '双栈是两个独立协议栈，IPv4 成功只证明 IPv4 的地址、邻居与回程成立。',
          },
        ],
        explanation:
          'IPv4 与 IPv6 各自维护路由与转发状态。PC-A 的 IPv4 请求按 192.0.2.0/24 与 R-B 的 IPv4 回程成功返回；IPv6 请求到达 SRV-B 后，R-B 缺少 2001:db8:10::/64 回程，回复无法返回。判断要看 R-B 的 IPv6 路由表，而不是用 IPv4 ping 结果推断。',
      },
      {
        id: 'ipv6-open-evidence',
        kind: 'open',
        reviewStepIds: ['ipv6-step-evidence'],
        prompt: '请设计一次 IPv6 回程与 NDP 证据实验：要求区分静态地址与 RA/SLAAC，并说明如何证明 IPv4 正例与 IPv6 反例来自不同转发平面。',
        hint: '先静态地址建立基线，再看 display ipv6 routing-table、display ipv6 neighbors 与 ping ipv6，最后对比 IPv4 的 display ip routing-table。',
        explanation:
          '基线用静态地址与静态网关：PC-A 为 2001:db8:10::10/64、网关 2001:db8:10::1，SRV-B 为 2001:db8:20::10/64、网关 2001:db8:20::1；R-A 配 2001:db8:20::/64 via 2001:db8:12::2，R-B 配 2001:db8:10::/64 via 2001:db8:12::1。证据链先看 R-A/R-B 的 display ipv6 interface 确认全局与链路本地地址，再看 display ipv6 neighbors 确认下一跳解析，再看 display ipv6 routing-table 确认去程与回程前缀，最后用 ping ipv6 双向验证。故障时只删除 R-B 的 IPv6 回程，保留 IPv4 的 192.0.2.0/24 回程，分别记录 PC-A 对 198.51.100.10 与 2001:db8:20::10 的结果，并同时展示 R-B 的 display ip routing-table 仍有 IPv4 回程、display ipv6 routing-table 已无 IPv6 回程，从而证明两个地址族独立。RA/SLAAC 作为进阶对照：可在另一组接口启用 RA，观察主机地址来源与 M/O/A 标志；静态实验本身不依赖 RA，也不把 RA 自动生成的地址与静态地址混用。恢复时加回 IPv6 回程并复测两类 ping，不以一次失败 ping 作为唯一证据。',
      },
    ],
    summary: [
      '双栈接口同时拥有 IPv4 与 IPv6 地址，两个协议栈的邻居表、路由表与转发相互独立。',
      'IPv6 全局地址用于跨网段，链路本地地址 fe80::/10 只在单链路有效；NDP 的 NS/NA 完成地址解析。',
      'RA/SLAAC 依赖 /64 前缀，DHCPv6 可分配地址或只下发参数；本课最小实验使用静态地址与静态网关。',
      'IPv6 静态路由同样要求去程与回程，使用链路本地下一跳时必须指定出接口。',
      '移除 R-B 的 2001:db8:10::/64 回程会造成 IPv6 不通而 IPv4 仍通，恢复后要复核路由表、邻居表与双栈 ping。',
    ],
    misconceptions: [
      {
        wrong: 'IPv4 能 ping 通，IPv6 就一定没有问题。',
        right: 'IPv4 与 IPv6 是独立协议栈，地址、邻居、路由与回程都要分别验证。',
      },
      {
        wrong: 'IPv6 只是地址更长，配置思路和 IPv4 完全一样。',
        right: 'IPv6 没有广播，地址解析与路由器发现依赖 NDP，SLAAC 还要求 /64 前缀。',
      },
      {
        wrong: '链路本地地址可以像全局地址一样直接跨网段作下一跳。',
        right: '链路本地地址只在本链路有效，静态路由使用它时必须绑定出接口。',
      },
      {
        wrong: 'RA 配好以后就不需要检查主机地址来源。',
        right: 'RA 的 M/O/A 标志与 DHCPv6 配置要一致，静态地址也不能被自动前缀覆盖。',
      },
    ],
    sources: [
      { title: 'RFC 8200: Internet Protocol, Version 6 (IPv6) Specification', url: 'https://www.rfc-editor.org/rfc/rfc8200' },
      { title: 'RFC 4291: IP Version 6 Addressing Architecture', url: 'https://www.rfc-editor.org/rfc/rfc4291' },
      { title: 'RFC 4861: Neighbor Discovery for IP version 6 (IPv6)', url: 'https://www.rfc-editor.org/rfc/rfc4861' },
      { title: 'RFC 4862: IPv6 Stateless Address Autoconfiguration', url: 'https://www.rfc-editor.org/rfc/rfc4862' },
      { title: 'RFC 8415: Dynamic Host Configuration Protocol for IPv6 (DHCPv6)', url: 'https://www.rfc-editor.org/rfc/rfc8415' },
      { title: '华为企业业务技术支持文档', url: 'https://info.support.huawei.com/' },
    ],
    publicationStatus: 'published',
  },
  {
    id: 'l4-network-management',
    title: 'SNMP、管理面与告警：设备失联，业务为什么还在跑？',
    question: '监控显示设备失联，为什么用户访问应用仍然正常？',
    level: 'L4',
    minutes: 60,
    goals: [
      '区分管理面、控制面与数据面，说明管理通道故障与业务转发故障不是同一个结论。',
      '说明 SNMP manager/agent、OID/MIB 的关系，并读懂 sysUpTime、ifOperStatus 与接口计数。',
      '解释轮询、Trap 与 Inform 的方向，以及 UDP 161 与 UDP 162 各自承载什么。',
      '用接口状态、计数变化与采集间隔判断设备失联是否等于业务中断。',
      '设计管理路径与业务路径分离的证据链，并完成告警关联、故障注入与恢复。',
    ],
    prerequisites: ['l3-static-return', 'l2-vlan-trunk'],
    topicIds: ['snmp', 'network-management', 'oid-mib', 'syslog-alert'],
    topologyId: 'topo-l4-management',
    steps: [
      {
        id: 'mgmt-step-planes',
        title: '管理面、控制面、数据面不是同一条路',
        plainText:
          '管理面是运维人员与采集器访问设备的通道，控制面负责路由与协议，数据面负责转发用户业务。core-sw 的管理地址是 203.0.113.2，业务网关是 192.0.2.1；管理口出问题，用户从 192.0.2.10 访问 192.0.2.20 仍可能正常。',
        professionalText:
          '管理面承载 SNMP、Syslog、SSH 等运维流量；控制面承载路由协议与信令；数据面承载用户业务转发。三者可以共享物理设备，但逻辑路径、地址与故障域不同。core-sw 的管理接口位于 203.0.113.0/24，业务接口位于 192.0.2.0/24；edge-r 的管理地址 203.0.113.1 是管理网关。管理面失联只说明采集器到 agent 的路径或 agent 本身不可用，不能直接推出数据面中断。',
        focusNodeIds: ['core-sw', 'edge-r', 'mgmt-pc'],
        focusEdgeIds: ['core-edge-mgmt', 'mgmt-core'],
        evidenceText:
          '分别记录 core-sw 的管理地址与业务网关、edge-r 的管理地址、mgmt-pc 的管理地址，确认管理网段与业务网段不重叠；再用一次业务 ping 与管理 ping 建立两条独立基线。',
        directionHints: ['先画管理路径', '再画业务路径', '最后确认两条路径的地址与接口不重合'],
      },
      {
        id: 'mgmt-step-snmp-model',
        title: 'SNMP manager、agent 与 OID/MIB',
        plainText:
          '采集器 collector 是 SNMP manager，core-sw 上的 snmpd 是 agent。manager 按 OID 向 agent 查询数据，agent 从 MIB 中取值返回。sysUpTime 的 OID 是 1.3.6.1.2.1.1.3.0，ifOperStatus 是 1.3.6.1.2.1.2.2.1.8，ifInOctets 与 ifOutOctets 分别是 1.3.6.1.2.1.2.2.1.10 与 1.3.6.1.2.1.2.2.1.16。',
        professionalText:
          'MIB 是管理信息的结构化定义，OID 是这棵树上的节点标识。manager 通过 Get/GetNext/GetBulk 读取 agent 的变量；agent 负责采集本地接口、系统与协议状态。sysUpTime 是 TimeTicks，表示 agent 启动以来的时间；ifOperStatus 表示接口运行状态，1 为 up；ifInOctets/ifOutOctets 是接口累计字节计数，属于 Counter32，长时间采集要注意回绕。MIB-II 的接口表是所有厂商都应提供的基础视图，具体 ifIndex 要以设备实际返回为准。',
        focusNodeIds: ['collector', 'core-sw'],
        focusEdgeIds: ['collector-core'],
        evidenceText:
          '先在 collector 上查询 sysUpTime，建立 agent 可达与 SNMP 服务正常的证据；再用 snmpwalk 获取 ifDescr 与 ifOperStatus，确认业务接口的 ifIndex，不要假设接口索引固定。',
        directionHints: ['先确认 agent 可达', '再定位业务接口的 ifIndex', '最后采集状态与计数'],
      },
      {
        id: 'mgmt-step-poll-trap',
        title: '轮询、Trap 与 Inform 的方向',
        plainText:
          '轮询是 manager 主动问 agent：请求发往 agent 的 UDP 161，响应回到 manager。Trap 是 agent 主动告诉 manager：发往 manager 的 UDP 162，不需要确认；Inform 也发往 UDP 162，但需要 manager 返回确认。方向相反，不能用同一个端口假设。',
        professionalText:
          'SNMP 轮询由 manager 发起，目的端口 161；Trap 由 agent 发起，目的端口 162，使用 UDP 无连接，可能丢失；Inform 同样由 agent 发起并等待 Response，可靠性高于 Trap，但会增加 agent 状态与网络开销。Trap 与 Inform 的接收端是 manager，不是 agent，因此防火墙与主机防火墙要放行正确方向。Trap 只能说明“发生过某个事件”，不能替代轮询得到的状态快照；两者要配合使用。',
        focusNodeIds: ['collector', 'core-sw'],
        focusEdgeIds: ['collector-core'],
        evidenceText:
          '在 collector 上确认 161 与 162 的监听状态，在 core-sw 上确认 trap 目的为 203.0.113.20；分别记录一次轮询成功与一次 Trap 接收是否成功。',
        directionHints: ['轮询是 manager 到 agent 的 161', 'Trap/Inform 是 agent 到 manager 的 162', 'Trap 无确认，Inform 有确认'],
      },
      {
        id: 'mgmt-step-counters',
        title: '接口状态、计数与采集间隔',
        plainText:
          'ifOperStatus 告诉你接口现在是不是 up，ifInOctets 与 ifOutOctets 告诉你累计收发了多少字节。计数是累计值，要两次采样相减再除以间隔，才得到速率。采集间隔太短会增加设备负担，太长会漏掉短时故障。',
        professionalText:
          '接口状态是瞬时快照，计数器是累计值。速率计算要用同一 ifIndex 的两次采样差值除以时间差；Counter32 在高流量链路上会较快回绕，必要时改用 ifHCInOctets 与 ifHCOutOctets 这类 64 位计数器。采集间隔决定告警的时间分辨率：间隔大于故障持续时间时，轮询可能完全看不到故障。管理失联时，最后一次成功采集的状态与计数仍然有效，但不能据此推断当前业务状态。',
        focusNodeIds: ['core-sw', 'user-pc', 'app-srv'],
        focusEdgeIds: ['core-user', 'core-app'],
        evidenceText:
          '对业务接口连续采集三次 ifInOctets/ifOutOctets，记录时间戳并计算差值；同时记录 ifOperStatus。再用 user-pc 向 app-srv 发起业务探测，确认计数增长与业务正例对应。',
        directionHints: ['状态看瞬时值', '计数看两次差值', '采集间隔决定能看到多短的故障'],
      },
      {
        id: 'mgmt-step-paths',
        title: '管理路径与业务路径分开验证',
        plainText:
          '管理路径是 collector 203.0.113.20 到 core-sw 203.0.113.2，再经管理网到 edge-r 203.0.113.1。业务路径是 user-pc 192.0.2.10 经 core-sw 的业务接口到 app-srv 192.0.2.20，两者同网段，主要走二层转发。管理 VLAN 与业务 VLAN 分开，管理链路断开不会自动切断业务。',
        professionalText:
          '本课管理网使用 VLAN99 与 203.0.113.0/24，业务网使用 VLAN10 与 192.0.2.0/24；core-sw 同时承担管理 agent 与业务二层转发。user-pc 与 app-srv 在同一业务网段，帧经 core-sw 的业务接口转发，不经过 edge-r 的管理接口。排障时要分别画出管理路径与业务路径，确认每条路径的源、目的、接口与 VLAN；不能用管理 ping 失败证明业务断，也不能用业务 ping 成功证明 SNMP 正常。',
        focusNodeIds: ['collector', 'core-sw', 'edge-r', 'user-pc', 'app-srv'],
        focusEdgeIds: ['collector-core', 'core-edge-mgmt', 'core-user', 'core-app'],
        evidenceText:
          '分别执行 collector 到 203.0.113.2 的管理探测与 user-pc 到 192.0.2.20 的业务探测，记录两条路径的成功或失败；再核对 core-sw 管理接口与业务接口的 VLAN/网桥归属。',
        directionHints: ['管理路径看 203.0.113.0/24', '业务路径看 192.0.2.0/24', '两条路径分别取证'],
      },
      {
        id: 'mgmt-step-syslog',
        title: 'Syslog、时间与告警关联',
        plainText:
          'Syslog 把设备事件发到 collector 的 UDP 514，SNMP Trap 把事件发到 UDP 162。两类事件要按时间关联，前提是设备与采集器的时间一致。错误 community 或管理链路断开时，SNMP 查询失败，但业务 user→app 仍然正常；恢复后再看计数与日志是否接续。',
        professionalText:
          'Syslog 使用 severity 分级与结构化消息，RFC 5424 定义了消息格式；UDP 514 无确认，可能丢失，关键审计场景要考虑可靠传输或本地留存。Trap 与 Syslog 是事件通道，轮询是状态通道；告警关联要把事件时间、设备时间、采集器时间与业务探测时间放在同一条时间线上。时间不同步会让因果关系错位，例如先看到 Trap 后看到接口 down。恢复验证要同时确认 SNMP 查询恢复、Syslog 接续、业务探测仍成功。',
        focusNodeIds: ['collector', 'core-sw', 'edge-r'],
        focusEdgeIds: ['collector-core', 'core-edge-mgmt'],
        evidenceText:
          '在 collector 上确认 Syslog 与 Trap 的接收时间，在 core-sw 上确认日志转发与时间源；故障时记录 SNMP 失败与业务成功，恢复后确认两类事件继续到达。',
        directionHints: ['先把时间对齐', '再关联 Trap 与 Syslog', '最后用业务探测区分管理故障与数据面故障'],
      },
    ],
    why: [
      {
        heading: '为什么设备失联，业务还在跑',
        paragraphs: [
          'SNMP 采集走管理面，用户业务走数据面。管理口 down、community 错误、采集器到 agent 的路径不通，都会让监控显示失联，但 core-sw 的业务转发仍可正常。',
          '把“监控看不到”当成“业务断了”，会误导排障方向；正确做法是分别验证管理路径与业务路径。',
        ],
      },
      {
        heading: '为什么要同时看状态、计数和事件',
        paragraphs: [
          'ifOperStatus 是瞬时状态，接口计数是累计值，Trap/Syslog 是事件。单看任何一类都可能漏判：接口 Up 但计数不增长，可能没有业务；计数增长但管理失联，业务可能仍正常。',
          '采集间隔决定时间分辨率，事件通道决定能否看到瞬时变化，三者要一起构成证据链。',
        ],
      },
    ],
    theory: [
      {
        heading: '管理面、控制面与数据面',
        paragraphs: [
          '管理面承载 SNMP、Syslog、SSH 等运维流量；控制面承载路由协议与信令；数据面承载用户业务。',
          '三者可以共享设备，但地址、路径与故障域不同。管理 VLAN 与业务 VLAN 分离，可以降低管理故障影响业务的风险。',
          '本课 core-sw 的管理地址是 203.0.113.2，业务网关是 192.0.2.1；edge-r 的管理地址是 203.0.113.1。',
        ],
        bullets: ['管理面运维', '控制面协议', '数据面业务', '管理 VLAN 与业务 VLAN 分离'],
      },
      {
        heading: 'SNMP manager/agent 与 OID/MIB',
        paragraphs: [
          'manager 发起查询，agent 维护本地 MIB 并返回值；OID 定位 MIB 树上的具体对象。',
          'sysUpTime 反映 agent 运行时间，ifOperStatus 反映接口状态，ifInOctets/ifOutOctets 反映累计流量。',
          'ifIndex 由设备分配，不同设备可能不同；先用 ifDescr 对照，再采集目标接口。',
        ],
      },
      {
        heading: '轮询、Trap 与 Inform',
        paragraphs: [
          '轮询由 manager 发往 agent 的 UDP 161；Trap 与 Inform 由 agent 发往 manager 的 UDP 162。',
          'Trap 无确认，可能丢失；Inform 需要确认，可靠性更高但开销更大。',
          '事件通道不能替代状态轮询，轮询也不能替代事件通道；两者互补。',
        ],
        bullets: ['轮询 161', 'Trap/Inform 162', 'Trap 无确认，Inform 有确认'],
      },
      {
        heading: '接口计数、采集间隔与失联判断',
        paragraphs: [
          '接口计数是累计值，速率要用两次采样差值除以时间差；Counter32 在高流量下会回绕，必要时使用 64 位计数器。',
          '采集间隔决定能看到多短的故障；间隔过长会漏掉瞬时抖动，过短会增加 agent 与网络负担。',
          '管理失联时，最后一次采集的数据仍然有效，但不能代表当前状态；要结合业务探测与事件日志判断。',
        ],
      },
      {
        heading: 'Syslog、时间与告警关联',
        paragraphs: [
          'Syslog 通过 UDP 514 发送事件，按 severity 分级；RFC 5424 定义了消息格式。',
          'Trap、Syslog 与轮询的时间要统一，否则告警顺序会错位。',
          '关键事件要结合设备时间、采集器时间与业务探测时间，形成可复核的时间线。',
        ],
      },
    ],
    proTheory: [
      {
        heading: 'SNMPv2c 与 SNMPv3 的安全边界',
        paragraphs: [
          'SNMPv2c 使用 community 作为弱身份凭证，明文传输，只适合隔离实验或受控管理网；本课使用占位 community netops-lab-ro，不代表真实凭据。',
          'SNMPv3 提供认证与加密（authPriv），可以缓解窃听与伪造，但仍要配合管理网隔离、访问控制与最小权限。',
          '只读 community 只能查询，不能配置；排障时不要为了省事使用读写 community。',
        ],
      },
      {
        heading: 'Trap 不可靠与 Inform 的取舍',
        paragraphs: [
          'Trap 使用 UDP 且不需要确认，agent 发出后不关心 manager 是否收到；网络拥塞或接收端未监听时会丢失。',
          'Inform 需要 manager 返回 Response，agent 可以重传；代价是 agent 要维护未确认状态，且接收端必须实现。',
          '关键告警应结合轮询状态与 Syslog 留存，不能只依赖 Trap。',
        ],
      },
      {
        heading: '计数器回绕与速率计算',
        paragraphs: [
          'ifInOctets/ifOutOctets 是 Counter32，达到上限后回绕；高流量接口上回绕可能发生在两次轮询之间。',
          'ifHCInOctets/ifHCOutOctets 是 64 位计数器，适合高速接口；采集时要统一单位与时间基准。',
          '速率计算要处理回绕与采集间隔抖动，不能把两次原始计数直接当作速率。',
        ],
      },
      {
        heading: '带内管理与带外管理',
        paragraphs: [
          '带内管理复用业务网络，成本低但管理流量与业务共享故障域；带外管理使用独立管理网，业务故障时仍可访问设备。',
          '本课使用独立管理网 203.0.113.0/24，业务网 192.0.2.0/24；这是管理面与数据面分离的最小实验。',
          '管理网同样要有访问控制与审计，不能因为“只是管理”就放宽权限。',
        ],
      },
    ],
    lab: {
      platform: 'Linux 隔离虚拟机',
      devices: [
        '6 台 Linux 隔离虚拟机或等量网络命名空间：mgmt-pc、collector、core-sw、edge-r、user-pc、app-srv',
        'core-sw 使用 Linux bridge 同时承载业务二层转发与独立管理接口',
        'collector 安装 net-snmp 工具与 rsyslog，作为 SNMP manager 与日志接收端',
        '所有虚拟机接宿主机隔离网络，不接生产网',
      ],
      versions: 'net-snmp 5.9 系列、rsyslog 8 系列，以发行版软件仓库实际版本为准',
      requirements: [
        '管理 VLAN99 使用 203.0.113.0/24，业务 VLAN10 使用 192.0.2.0/24，两套地址与网桥/接口分开。',
        'core-sw 管理地址为 203.0.113.2，业务网关为 192.0.2.1；edge-r 管理地址为 203.0.113.1。',
        'SNMPv2c 只读 community 使用实验占位 netops-lab-ro，不是真实凭据；只允许 collector 203.0.113.20 查询。',
        'agent 监听 UDP 161，collector 接收 Trap/Inform 的 UDP 162 与 Syslog 的 UDP 514。',
        'user-pc 与 app-srv 同属 192.0.2.0/24，经 core-sw 的业务 bridge 二层转发。',
        '所有地址为 RFC 5737 文档地址；命令随发行版与 net-snmp 版本调整。',
        '本实验不开发监控平台；Trap 无环境可作进阶，SNMPv3 与认证加密作为理论边界。',
      ],
      addressing: [
        'mgmt-pc · eth0 · 203.0.113.10/24 · 管理网关 203.0.113.1',
        'collector · eth0 · 203.0.113.20/24 · 管理网关 203.0.113.1，运行 SNMP manager 与 Syslog 接收端',
        'core-sw · eth0 · VLAN99 管理 · 203.0.113.2/24 · 运行 snmpd',
        'core-sw · br0 · VLAN10 业务 · 192.0.2.1/24 · 业务网关，桥接业务接口',
        'edge-r · eth0 · 203.0.113.1/24 · 管理网关',
        'user-pc · eth0 · 192.0.2.10/24 · 业务网关 192.0.2.1',
        'app-srv · eth0 · 192.0.2.20/24 · 业务网关 192.0.2.1',
        'SNMP · agent 203.0.113.2 · UDP 161',
        'SNMP · trap/inform 目的 203.0.113.20 · UDP 162',
        'Syslog · 目的 203.0.113.20 · UDP 514',
        '业务正例 · user-pc 192.0.2.10 → app-srv 192.0.2.20 · 同网段二层转发',
      ],
      tasks: [
        {
          title: '建立管理网与业务网分离',
          steps: [
            '为 mgmt-pc、collector、core-sw 的管理接口与 edge-r 配置 VLAN99 的 203.0.113.0/24 地址与网关 203.0.113.1。',
            '在 core-sw 创建 VLAN10 业务 bridge br0，配置 192.0.2.1/24，并把业务接口加入 br0。',
            '为 user-pc 与 app-srv 配置 192.0.2.0/24 地址与网关 192.0.2.1。',
            '确认管理网与业务网不共用接口、网桥或 VLAN。',
            '从 collector ping 203.0.113.2，从 user-pc ping 192.0.2.20，分别建立管理基线与业务基线。',
          ],
          observe: '管理 ping 与业务 ping 都应成功，但两条路径的地址、接口与网桥不同；记录两条基线的结果。',
        },
        {
          title: '配置 snmpd 只读 agent 与 OID 轮询',
          steps: [
            '在 core-sw 安装 net-snmp，编辑 /etc/snmp/snmpd.conf，设置 agentAddress udp:161。',
            '设置只读 community netops-lab-ro，并限制只允许 collector 203.0.113.20/32 查询。',
            '启动 snmpd，确认 UDP 161 正在监听。',
            '在 collector 查询 sysUpTime 1.3.6.1.2.1.1.3.0。',
            '用 snmpwalk 获取 ifDescr，确认业务接口的 ifIndex。',
            '查询该 ifIndex 的 ifOperStatus、ifInOctets 与 ifOutOctets。',
          ],
          observe: 'sysUpTime 应返回 TimeTicks；业务接口 ifOperStatus 应为 up；ifInOctets/ifOutOctets 应能读到累计值。',
        },
        {
          title: '采集接口状态与计数，验证业务正例',
          steps: [
            '对业务接口连续采集三次 ifInOctets 与 ifOutOctets，记录每次时间戳。',
            '在两次采样之间从 user-pc ping 192.0.2.20 或产生少量业务流量。',
            '计算两次计数的差值与时间差，确认计数随业务增长。',
            '同时记录 ifOperStatus 与 sysUpTime，建立状态、计数、时间的同一快照。',
            '可选进阶：在 collector 启动 snmptrapd，配置 core-sw 的 trap 目的为 203.0.113.20:162，手工发送一次 Trap 并确认到达。',
          ],
          observe: '业务流量应使接口计数增长；Trap 是可选进阶，接收端必须是 203.0.113.20 的 UDP 162。',
        },
        {
          title: '故障注入：错误 community 与管理链路断开',
          steps: [
            '在 collector 用错误 community netops-lab-wrong 查询 203.0.113.2，记录 SNMP 失败结果。',
            '同一时间从 user-pc ping 192.0.2.20，确认业务仍然成功。',
            '在 core-sw 执行 sudo ip link set eth0 down，断开管理接口。',
            '在 collector 再次查询 203.0.113.2，确认 SNMP 超时或不可达。',
            '从 user-pc 再次 ping 192.0.2.20，确认业务仍成功。',
          ],
          observe: '错误 community 与管理接口 down 都只影响管理面；业务 user→app 应保持成功。',
        },
        {
          title: '恢复并复核管理面与业务面',
          steps: [
            '在 core-sw 执行 sudo ip link set eth0 up，恢复管理接口。',
            '在 collector 用正确 community netops-lab-ro 重新查询 sysUpTime 与业务接口 ifOperStatus。',
            '确认 Trap/Syslog 的事件时间与采集器时间在同一时间线上。',
            '从 user-pc 复测 192.0.2.20，确认业务正例仍成立。',
            '记录恢复前后的管理结果与业务结果，形成对照证据链。',
          ],
          observe: '恢复后 SNMP 查询应成功，业务探测应继续成功；管理面恢复不等于业务曾经中断。',
        },
      ],
      commands: [
        {
          title: 'core-sw：snmpd 只读 agent、trap 目的与启动检查（Linux，隔离实验）',
          language: 'bash',
          code: `sudo apt install snmp snmpd
sudo tee /etc/snmp/snmpd.conf >/dev/null <<'EOF'
agentAddress udp:161
rocommunity netops-lab-ro 203.0.113.20/32
sysLocation netops-lab
sysContact netops-lab
trap2sink 203.0.113.20 netops-lab-ro
EOF
sudo systemctl enable --now snmpd
sudo systemctl status snmpd
ss -lun | grep 161`,
        },
        {
          title: 'collector：sysUpTime、接口状态与接口计数查询（net-snmp）',
          language: 'bash',
          code: `snmpget -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.1.3.0
snmpwalk -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.2.2.1.2
snmpwalk -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.2.2.1.8
snmpwalk -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.2.2.1.10
snmpwalk -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.2.2.1.16`,
        },
        {
          title: 'collector：按时间间隔采集接口计数并计算差值（有界循环）',
          language: 'bash',
          code: `for i in 1 2 3; do
  date +%s
  snmpget -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.2.2.1.10
  snmpget -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.2.2.1.16
  sleep 10
done`,
        },
        {
          title: 'collector 与 core-sw：Trap 接收与 Syslog 转发的可选进阶（Linux，隔离实验）',
          language: 'bash',
          code: `sudo apt install snmptrapd rsyslog
sudo tee /etc/snmp/snmptrapd.conf >/dev/null <<'EOF'
disableAuthorization yes
EOF
sudo systemctl enable --now snmptrapd
ss -lun | grep 162

sudo tee /etc/rsyslog.d/50-netops.conf >/dev/null <<'EOF'
*.* @203.0.113.20:514
EOF
sudo systemctl restart rsyslog
logger -n 203.0.113.20 -P 514 "netops-lab syslog test"`,
        },
        {
          title: 'collector：错误 community 与业务正例对照（Linux）',
          language: 'bash',
          code: `snmpget -v2c -c netops-lab-wrong 203.0.113.2 1.3.6.1.2.1.1.3.0
ping -c 3 203.0.113.2

user-pc 侧
ping -c 3 192.0.2.20`,
        },
        {
          title: 'core-sw：管理接口断开与恢复，业务路径保持（Linux）',
          language: 'bash',
          code: `sudo ip link set eth0 down
ip address show eth0

collector 侧
snmpget -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.1.3.0
user-pc 侧
ping -c 3 192.0.2.20

core-sw 侧恢复
sudo ip link set eth0 up
ip address show eth0
systemctl status snmpd --no-pager`,
        },
        {
          title: 'collector：恢复后的管理面复核（net-snmp）',
          language: 'bash',
          code: `snmpget -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.1.3.0
snmpwalk -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.2.2.1.8
snmpwalk -v2c -c netops-lab-ro 203.0.113.2 1.3.6.1.2.1.2.2.1.10
ping -c 3 203.0.113.2`,
        },
      ],
      verification: [
        'collector 执行 snmpget 1.3.6.1.2.1.1.3.0 返回 sysUpTime 的 TimeTicks 值。',
        'snmpwalk 1.3.6.1.2.1.2.2.1.2 能列出接口描述，业务接口的 ifIndex 以此为准确认。',
        '目标业务接口的 ifOperStatus 为 1（up），sysUpTime 随时间增长。',
        '连续两次采集 ifInOctets 与 ifOutOctets，业务流量期间计数增长，差值除以时间差得到速率。',
        '可选：snmptrapd 在 203.0.113.20 的 UDP 162 收到 Trap；Syslog 在 UDP 514 落地。',
        '错误 community netops-lab-wrong 查询失败或超时，而 user-pc 到 192.0.2.20 的业务 ping 成功。',
        'core-sw 管理接口 eth0 down 后 SNMP 查询失败，user-pc 到 192.0.2.20 仍成功。',
        '恢复 eth0 后 SNMP 查询恢复，业务 ping 继续成功。',
      ],
      expected: [
        '管理面正常时，SNMP 能读取 sysUpTime、接口状态与计数，Syslog/Trap 能按配置到达 collector。',
        '错误 community 或管理接口断开时，SNMP 查询失败，但 user-pc 到 app-srv 的业务正例保持成功。',
        '接口计数随业务流量增长，采集间隔决定速率计算与故障可见性。',
        '恢复管理接口与正确 community 后，SNMP 查询恢复，业务面不受影响。',
        '管理面失联只说明监控通道或 agent 不可达，不能直接判定数据面中断。',
      ],
      faults: [
        '错误 community：collector 用 netops-lab-wrong 查询，agent 返回认证失败或超时，管理面失联。',
        '管理链路断开：core-sw 的 eth0 down，collector 无法到达 203.0.113.2，SNMP 失败。',
        'agent 未监听 UDP 161：snmpd 未启动或 agentAddress 配置错误，查询超时。',
        '管理 VLAN 与业务 VLAN 混接：管理流量进入业务网桥，故障域不再分离。',
        '采集间隔过长：短时接口抖动落在两次轮询之间，状态与计数看不到故障。',
        '设备与采集器时间不同步：Trap/Syslog 与业务探测的时间线错位，告警因果关系误判。',
      ],
      recovery: [
        '恢复正确 community netops-lab-ro，并确认只允许 collector 203.0.113.20/32 查询。',
        '在 core-sw 执行 sudo ip link set eth0 up，确认管理接口地址与路由恢复。',
        '确认 snmpd 仍在运行且 UDP 161 监听，collector 的 UDP 162/514 接收端正常。',
        '核对管理网与业务网的网桥/VLAN 归属，确保两条路径重新分离。',
        '恢复后复测 sysUpTime、ifOperStatus、接口计数与业务 ping，确认管理面与数据面都回到基线。',
      ],
      status: 'guide-only',
      statusNote: '依据公开标准与厂商文档编写，尚未在指定平台实机执行',
      sources: [
        { title: 'RFC 3416: Version 2 of the Protocol Operations for SNMP', url: 'https://www.rfc-editor.org/rfc/rfc3416' },
        { title: 'RFC 3418: Management Information Base (MIB) for SNMP', url: 'https://www.rfc-editor.org/rfc/rfc3418' },
        { title: 'RFC 5424: The Syslog Protocol', url: 'https://www.rfc-editor.org/rfc/rfc5424' },
        { title: '华为企业业务技术支持文档', url: 'https://info.support.huawei.com/' },
      ],
    },
    challenges: [
      {
        id: 'mgmt-choice-planes',
        kind: 'choice',
        reviewStepIds: ['mgmt-step-planes', 'mgmt-step-paths'],
        prompt: 'SNMP 采集器显示 core-sw 失联，但 user-pc 访问 app-srv 仍然正常。最合理的解释是？',
        hint: '先分清管理面与数据面的路径和地址。',
        options: [
          {
            id: 'mgmt-choice-planes-a',
            label: '业务一定也断了，只是 ping 结果被缓存',
            correct: false,
            explanation: 'ping 不提供这种缓存结论；管理失联与业务转发是两条独立路径。',
          },
          {
            id: 'mgmt-choice-planes-b',
            label: '管理面路径或 SNMP agent 不可用，数据面转发仍可正常',
            correct: true,
            explanation: '管理地址 203.0.113.2 与业务网段 192.0.2.0/24 分离；community 错误、管理接口 down 或 agent 未监听都只影响管理面。',
          },
          {
            id: 'mgmt-choice-planes-c',
            label: 'SNMP 失联必然说明设备已经宕机',
            correct: false,
            explanation: 'SNMP 只是管理面的一种协议，agent 未启动、community 错误或管理链路断开都会造成失联，设备仍可转发业务。',
          },
        ],
        explanation:
          '管理面与数据面使用不同地址与路径。本课 core-sw 的管理地址是 203.0.113.2，业务转发走 192.0.2.0/24；错误 community 或 eth0 down 会让 collector 查询失败，但 user-pc 到 app-srv 的二层转发仍可成功。判断要分别取证管理 ping/SNMP 与业务 ping。',
      },
      {
        id: 'mgmt-open-evidence-chain',
        kind: 'open',
        reviewStepIds: ['mgmt-step-counters', 'mgmt-step-syslog'],
        prompt: '请设计一条从 OID 到告警的证据链：如何用 sysUpTime、ifOperStatus、ifInOctets/ifOutOctets、轮询间隔、Trap/Syslog 时间与管理/业务路径，证明“设备失联但业务仍通”，并完成恢复。',
        hint: '状态快照、计数差值、事件时间线、两条路径的独立探测，四类证据缺一不可。',
        explanation:
          '先用 sysUpTime 1.3.6.1.2.1.1.3.0 证明 agent 可达并建立管理基线，再用 snmpwalk 1.3.6.1.2.1.2.2.1.2 找到业务接口 ifIndex，采集 ifOperStatus 1.3.6.1.2.1.2.2.1.8 与 ifInOctets/ifOutOctets 1.3.6.1.2.1.2.2.1.10/16。计数按固定间隔采样两次，用差值除以时间差得到速率，并记录时间戳；采集间隔要小于需要观察的故障持续时间，否则会漏掉短时抖动。事件侧把 Trap/Inform 目的设为 203.0.113.20:162，Syslog 目的设为 203.0.113.20:514，并让 core-sw 与 collector 使用同一时间源，按时间线关联事件与轮询快照。故障注入用错误 community netops-lab-wrong 查询 203.0.113.2，或在 core-sw 执行 ip link set eth0 down；此时 SNMP 失败，但 user-pc 192.0.2.10 到 app-srv 192.0.2.20 的业务 ping 仍成功，证明管理路径与业务路径分离。恢复时改回 netops-lab-ro、恢复 eth0，重新查询 sysUpTime 与 ifOperStatus，并复测业务 ping；最后确认 Trap/Syslog 接续、计数继续增长。SNMPv3 认证加密与 Inform 可靠性作为理论边界，不把 Trap 当作唯一告警依据。',
      },
    ],
    summary: [
      '管理面、控制面与数据面是三条不同的逻辑路径；管理失联不等于业务中断。',
      'SNMP manager 通过 UDP 161 轮询 agent，agent 通过 UDP 162 发送 Trap/Inform；Trap 无确认，Inform 有确认。',
      'sysUpTime、ifOperStatus 与 ifInOctets/ifOutOctets 分别提供运行时间、接口状态与累计流量证据。',
      '接口计数要按固定间隔两次采样求差值；采集间隔决定故障可见性，Counter32 要注意回绕。',
      'Syslog 与 Trap 是事件通道，轮询是状态通道；时间同步后才能做告警关联。',
      '错误 community 或管理链路断开只影响管理面，user→app 业务正例可以保持成功，恢复后要双面复核。',
    ],
    misconceptions: [
      {
        wrong: 'SNMP 显示设备失联，业务一定也断了。',
        right: '管理面与数据面路径独立，agent、community 或管理链路故障都可能只影响监控。',
      },
      {
        wrong: 'Trap 发出去就一定会被采集器收到。',
        right: 'Trap 使用 UDP 且无确认，可能丢失；关键事件要结合轮询与 Syslog，Inform 才有确认。',
      },
      {
        wrong: '接口计数读一次就能算出当前速率。',
        right: '计数器是累计值，速率要用两次采样差值除以时间差，并处理回绕与采集间隔。',
      },
      {
        wrong: '管理 VLAN 和业务 VLAN 接在一起更省事，反正都是 IP。',
        right: '混接会让管理流量与业务共享故障域，管理面故障可能扩散到业务，排障边界也会消失。',
      },
    ],
    sources: [
      { title: 'RFC 3416: Version 2 of the Protocol Operations for SNMP', url: 'https://www.rfc-editor.org/rfc/rfc3416' },
      { title: 'RFC 3418: Management Information Base (MIB) for SNMP', url: 'https://www.rfc-editor.org/rfc/rfc3418' },
      { title: 'RFC 5424: The Syslog Protocol', url: 'https://www.rfc-editor.org/rfc/rfc5424' },
      { title: '华为企业业务技术支持文档', url: 'https://info.support.huawei.com/' },
    ],
    publicationStatus: 'published',
  },
]