import type { Course } from '../../domain/types'

export const enterpriseSecurityCourses: Course[] = [
  {
    id: 'l4-firewall-acl',
    title: '防火墙、安全域与 ACL：规则顺序为什么让放行失效？',
    question: '策略里明明有 permit，为什么业务仍然不通？',
    level: 'L4',
    minutes: 60,
    goals: [
      '按 Trust、DMZ、Untrust 三个安全域描述本课的业务路径，区分跨域流量与同域二层流量。',
      '用源/目的地址、协议与端口解释五元组规则和方向，说明为什么回程不需要写反向 permit。',
      '说明防火墙自上而下匹配、首条命中生效与默认拒绝，定位 deny-all 放错位置造成的放行失效。',
      '区分有状态防火墙与无状态 ACL，并说明同 Trust 域 PC 到 app 的 SSH 为什么要用交换机 ACL。',
      '用规则命中、会话表与真实业务结果三层证据验证正反例，并在故障后恢复。',
    ],
    prerequisites: ['l3-static-return', 'l4-ha-security'],
    topicIds: ['firewall', 'security-zone', 'acl', 'return-path'],
    topologyId: 'topo-l4-firewall',
    steps: [
      {
        id: 'fw-step-zones',
        title: '先分清安全域与业务路径',
        plainText: '办公 PC 192.0.2.10 经 office-sw 到达 fw-edge 的 Trust 接口 192.0.2.1；访问 DMZ Web 198.51.100.10 是 Trust→DMZ，访问外部 203.0.113.10 是 Trust→Untrust。访问同域的 app 192.0.2.20 不经过防火墙策略。',
        professionalText: '安全域是接口的集合，域间策略在防火墙上生效。本课 fw-edge 的 G1/0/1 属于 Trust（192.0.2.1/24），G1/0/2 属于 DMZ（198.51.100.1/24），G1/0/3 属于 Untrust（203.0.113.1/24）。office-sw 的 G0/0/1 接 PC、G0/0/2 接 app、G0/0/24 接防火墙；PC 与 app 同处 192.0.2.0/24 的 Trust 二层域，交换机直接按 MAC 转发，防火墙看不到这条流量。',
        focusNodeIds: ['office-pc', 'office-sw', 'fw-edge', 'web-dmz', 'app-int', 'internet'],
        focusEdgeIds: ['fw-pc-sw', 'fw-sw-fw', 'fw-sw-app', 'fw-fw-web', 'fw-fw-inet'],
        evidenceText: '在 fw-edge 上确认接口地址与安全域绑定；在 office-sw 上查看 PC 与 app 所在 VLAN 和 MAC 表，确认同域路径不经过 G0/0/24。',
        directionHints: ['先看 PC 到接入交换', '再看交换到防火墙', '最后区分同域与跨域'],
      },
      {
        id: 'fw-step-five-tuple',
        title: '五元组与方向',
        plainText: '防火墙规则按源地址、目的地址、协议、源端口与目的端口匹配，方向由源安全域到目的安全域决定。Trust→DMZ 的 HTTP/HTTPS 与 Untrust→DMZ 的 HTTPS 是两条独立规则，不能互相代替。',
        professionalText: '五元组是源 IP、目的 IP、协议、源端口、目的端口。USG 的 security-policy 用 source-zone、destination-zone、destination-address 与 service 表达；HTTP 对应 TCP 80，HTTPS 对应 TCP 443。目的地址必须写清楚，例如 198.51.100.10/32；源端口留空表示任意。规则有明确方向，Trust→DMZ 的 permit 不会自动允许 DMZ→Trust 的新连接；已有连接的回程由会话表处理。',
        focusNodeIds: ['fw-edge', 'web-dmz', 'app-int'],
        focusEdgeIds: ['fw-fw-web', 'fw-sw-app'],
        evidenceText: 'display security-policy rule all 逐条核对源域、目的域、目的地址、服务与动作；display session table 查看实际五元组与方向。',
        directionHints: ['先看源域与目的域', '再看地址和端口', '最后看动作'],
      },
      {
        id: 'fw-step-order',
        title: '规则顺序与默认拒绝',
        plainText: '防火墙对一条新连接自上而下匹配规则，命中第一条就执行，不再往下看；所有规则都不匹配时由默认策略拒绝。把 deny-all 放在 permit 前面，后面的放行规则永远没有机会命中，业务就会出现“配置里有 permit 却不通”。',
        professionalText: '规则顺序是安全策略的一部分。USG 的 security-policy 默认动作为拒绝；显式 deny-all 便于审计，但必须放在允许规则之后。规则设计应先具体后宽泛：Trust→DMZ 只允许到 198.51.100.10 的 HTTP/HTTPS，Untrust→DMZ 只允许 HTTPS，Trust→Untrust 允许 HTTP/HTTPS，最后用 deny-all 兜底。把 deny-all 前移后，display security-policy rule all 的命中计数会显示所有新连接被它拒绝，而 permit 规则计数不增长。',
        focusNodeIds: ['fw-edge', 'web-dmz', 'app-int', 'internet'],
        focusEdgeIds: ['fw-fw-web', 'fw-fw-inet', 'fw-sw-app'],
        evidenceText: 'display security-policy rule all 记录规则顺序与命中；将 deny-all 前移后重试业务，确认 permit 计数不变、deny-all 增长；恢复顺序后业务重新可用。',
        directionHints: ['先读规则顺序', '再看首条命中', '最后看默认拒绝'],
      },
      {
        id: 'fw-step-stateful',
        title: '有状态防火墙与无状态 ACL',
        plainText: '有状态防火墙为通过的首包建立会话，后续回程按会话表放行，所以只配 Trust→DMZ 的 permit，PC 仍能收到 Web 响应；无状态 ACL 逐包匹配，回程必须单独允许，否则会被丢弃。交换机 ACL 同样没有会话状态。',
        professionalText: '会话表记录五元组、连接状态与必要的 NAT 映射；回程包命中已有会话时不再重新匹配安全策略，这是“不写反向规则”的原因。ACL 是无状态逐包过滤，扩展 ACL 可以匹配 TCP established 等标志，但那只是首部标志检查，不等于防火墙的会话跟踪。S5700 的 traffic-filter 只做 ACL 过滤，不能配置 security-policy；fw-edge 的 security-policy 也不能下发到交换机。两套语法与作用点必须分开。',
        focusNodeIds: ['fw-edge', 'office-sw', 'app-int'],
        focusEdgeIds: ['fw-sw-fw', 'fw-sw-app'],
        evidenceText: 'display session table 查看会话状态与回程方向；在 fw-edge 上没有 DMZ→Trust 的 permit 时，PC 仍能收到响应；在 office-sw 上 display acl 3000 查看逐包命中。',
        directionHints: ['先看首包建会话', '再看回程命中会话', '最后看 ACL 逐包匹配'],
      },
      {
        id: 'fw-step-return',
        title: '同域流量、非对称与回程',
        plainText: 'PC 到 app 同处 Trust 域，流量经 office-sw 直接转发，不经过 fw-edge，因此防火墙策略无论怎么写都限制不了这段 SSH；要限制它必须在 office-sw 上做 ACL。跨域流量若回程被引到另一台设备或错误网关，会话表里没有对应条目，回程会被丢弃。',
        professionalText: '同域二层转发绕过安全策略，这是部署位置决定的事实，不是策略漏洞。跨域回程依赖目的网段路由、默认网关与 ARP 同时成立；非对称路径会让请求与回程落在不同防火墙，未同步的一侧看不到会话，表现为“去程到达、回程丢失”。本课用单台 fw-edge，通过把 web-dmz 的默认网关改错来演示回程失败；双机场景的非对称风险在 l4-ha-security 中展开。',
        focusNodeIds: ['office-pc', 'office-sw', 'app-int', 'fw-edge'],
        focusEdgeIds: ['fw-pc-sw', 'fw-sw-app', 'fw-sw-fw'],
        evidenceText: '在 office-sw 上确认 PC→app 的流量只经过接入端口，fw-edge 的会话表中没有该同域会话；回程故障时对比 web-dmz 的默认网关与 fw-edge 的 DMZ 直连路由。',
        directionHints: ['先确认同域路径', '再看跨域回程', '最后看非对称风险'],
      },
      {
        id: 'fw-step-evidence',
        title: '命中证据与恢复',
        plainText: '判断一条策略是否真的生效，要同时看规则命中计数、会话表与真实业务结果。只看到 permit 配置，不代表流量命中了它，也不代表回程成立。恢复规则顺序或回程后，要重复同一组正反例。',
        professionalText: '设备支持时使用 display security-policy rule all 查看顺序与命中，display session table 查看会话五元组与状态，display security-policy statistics 查看统计；交换机侧使用 display acl 3000 与 display traffic-filter applied-record 查看 ACL 命中与应用接口。正例包括 PC→DMZ、外部→DMZ HTTPS、PC→外部；反例包括外部→DMZ HTTP、外部→Trust、同域 PC→app SSH。恢复后逐项复测，避免只验证一个方向。',
        focusNodeIds: ['fw-edge', 'web-dmz', 'app-int', 'internet'],
        focusEdgeIds: ['fw-fw-web', 'fw-fw-inet', 'fw-sw-app'],
        evidenceText: '同时记录规则命中、会话表与 curl/ssh 结果；恢复后重复正反例，确认计数与业务一致。',
        directionHints: ['先看规则命中', '再看会话表', '最后看业务结果'],
      },
    ],
    why: [
      {
        heading: '为什么写了 permit 还是不通',
        paragraphs: [
          '常见原因不是“没有放行”，而是放行规则没有机会命中：deny-all 被放在最前、源域与目的域写反、目的地址或服务端口不匹配。防火墙只执行第一条命中的规则，后面的 permit 不会补救。',
          '另一类原因是回程不成立：web-dmz 的默认网关错误、回程路由缺失，或流量被引到没有会话的另一台设备。此时去程 SYN 能看到，业务仍然超时。',
        ],
        bullets: ['顺序决定命中', '方向与五元组要匹配', '回程独立验证'],
      },
      {
        heading: '为什么同域要用交换机 ACL',
        paragraphs: [
          'PC 与 app 在同一个 Trust 域、同一个 192.0.2.0/24，流量由 office-sw 二层转发，根本不进入 fw-edge。防火墙策略只约束跨域路径，无法限制同域 SSH。',
          '要在同域内做最小权限，就在 office-sw 的 PC 接入端口应用 ACL；这是无状态逐包过滤，和防火墙的有状态策略是两套机制。',
        ],
      },
    ],
    theory: [
      {
        heading: '安全域与策略方向',
        paragraphs: [
          '安全域把接口分组，域间策略按源域到目的域匹配。本课 Trust 为 192.0.2.0/24，DMZ 为 198.51.100.0/24，Untrust 为 203.0.113.0/24。',
          '方向是策略的一部分：Trust→DMZ、Untrust→DMZ、Trust→Untrust 分别配置，不能用一条规则覆盖所有方向。',
        ],
        bullets: ['域绑定接口', '策略在域间生效', '同域流量不经过防火墙'],
      },
      {
        heading: '五元组与规则顺序',
        paragraphs: [
          '规则由源/目的地址、协议、源/目的端口与动作组成；USG 用 source-zone、destination-zone、destination-address 与 service 表达。',
          '新连接自上而下匹配，首条命中即执行；无匹配时默认拒绝。具体规则在前、宽泛规则在后、deny-all 兜底，便于审计和排障。',
        ],
        bullets: ['首条命中生效', '默认拒绝兜底', '顺序错误会让 permit 失效'],
      },
      {
        heading: '有状态与无状态的边界',
        paragraphs: [
          '有状态防火墙建立会话，回程按会话表放行，不需要反向 permit；会话是动态的，超时后回程也会失效。',
          'ACL 无状态，逐包匹配，回程要单独允许或匹配 established 标志；交换机 ACL 只做过滤，不建立会话。',
        ],
      },
    ],
    proTheory: [
      {
        heading: '会话表、NAT 与回程',
        paragraphs: [
          '会话表保存五元组、连接状态、老化时间与 NAT 映射。回程命中会话时直接转发，不再走安全策略；因此排查要同时看会话是否存在、方向是否反向、NAT 是否把地址转换回正确目的。',
          '非对称路径下请求与回程落在不同设备，未同步会话的一侧会丢弃回程。双机环境要保证会话同步和回程路由一致，这与本课单机 ACL 问题是不同层次。',
        ],
        bullets: ['会话存在才有无状态回程', 'NAT 改变回程目的', '非对称会打破会话匹配'],
      },
      {
        heading: '规则矩阵与最小权限',
        paragraphs: [
          '规则矩阵按业务列出源域、目的域、目的地址、服务与动作，再按“具体在前、默认拒绝在后”排序。本课允许 Trust→DMZ 的 Web、Untrust→DMZ 的 HTTPS、Trust→Untrust 的 Web，其他一律拒绝。',
          '外部访问 DMZ 在生产中通常还需要 NAT 或服务器发布；本实验使用文档地址直连，仅验证策略与回程，不代表公网发布方案。',
        ],
      },
      {
        heading: '证据分层',
        paragraphs: [
          '规则命中回答“策略是否被匹配”，会话表回答“连接是否被跟踪”，业务结果回答“应用是否可用”。三者不一致时，优先检查顺序、方向与回程。',
          '设备版本不同，display security-policy 的统计字段可能不同；命令不可用时以会话表与业务正反例为准，不伪造回显。',
        ],
      },
    ],
    lab: {
      platform: 'EVE-NG',
      devices: [
        'USG 系列防火墙 1 台：fw-edge，合法取得且受支持的镜像；eNSP 仅在具备合法防火墙镜像时等价使用',
        'S5700 交换机 1 台：office-sw，Trust 二层接入',
        'PC 1 台：office-pc 192.0.2.10/24',
        'Linux 服务器 2 台：web-dmz 198.51.100.10/24、app-int 192.0.2.20/24',
        '外部 Linux 主机 1 台：203.0.113.10/24',
      ],
      versions: '以合法取得且受支持的镜像版本为准',
      requirements: [
        'fw-edge 接口与安全域：G1/0/1 Trust 192.0.2.1/24，G1/0/2 DMZ 198.51.100.1/24，G1/0/3 Untrust 203.0.113.1/24；三个网段均为直连。',
        '终端网关：office-pc 与 app-int 指向 192.0.2.1，web-dmz 指向 198.51.100.1，外部主机指向 203.0.113.1；office-sw 管理地址 192.0.2.2/24。',
        '测试服务准备：web-dmz 先在 198.51.100.10 监听 HTTP（TCP 80）与 HTTPS（TCP 443）；app-int 先在 192.0.2.20 监听 SSH（TCP 22）与对照服务（例如 HTTP 8080 或 ICMP 响应）；外部 Linux 主机需具备 curl 与 ssh 客户端。用 ss -lntp 或本地 curl 检查端口处于监听，服务未启动造成的连接失败不能当作策略拒绝。',
        '策略变更后的验证必须新建连接：每次重新执行 curl/ssh，让客户端使用新的源端口；已有会话可能命中旧会话表继续存活，不能作为新规则命中的证据。设备支持时先清除或等待旧会话老化，再从新源端口重试。命令只使用实验占位地址与占位用户名，不含真实凭据。',
        '安全策略按顺序配置：Trust→DMZ 允许到 198.51.100.10 的 HTTP/HTTPS；Untrust→DMZ 只允许到 198.51.100.10 的 HTTPS；Trust→Untrust 允许 HTTP/HTTPS；最后配置 deny-all。默认动作为拒绝。',
        '本实验不配置 NAT：外部主机与 DMZ 使用文档地址直连，仅验证策略、会话与回程；生产发布到公网需要另行设计 NAT 与服务器映射。',
        '独立可选交换机 ACL 对照：在 office-sw 配置 acl number 3000，rule 5 deny tcp source 192.0.2.10 0 destination 192.0.2.20 0 destination-port eq 22，rule 10 permit ip，并在 PC 接入端口 G0/0/1 应用 traffic-filter inbound acl 3000；该 ACL 与防火墙 security-policy 语法、作用点不同，不混用。',
        '所有地址为合成实验地址，不对应任何真实网络；策略命中命令以设备版本支持为准。',
      ],
      addressing: [
        'Trust · 192.0.2.0/24 · fw-edge G1/0/1 192.0.2.1，office-sw 192.0.2.2，office-pc 192.0.2.10，app-int 192.0.2.20',
        'DMZ · 198.51.100.0/24 · fw-edge G1/0/2 198.51.100.1，web-dmz 198.51.100.10',
        'Untrust · 203.0.113.0/24 · fw-edge G1/0/3 203.0.113.1，外部主机 203.0.113.10',
        'office-sw · G0/0/1 PC，G0/0/2 app-int，G0/0/24 fw-edge；Vlanif 192.0.2.2/24',
        'office-pc 默认网关 192.0.2.1；app-int 默认网关 192.0.2.1；web-dmz 默认网关 198.51.100.1；外部主机默认网关 203.0.113.1',
        '安全策略 · Trust→DMZ · 198.51.100.10/32 · TCP 80/443 · permit',
        '安全策略 · Untrust→DMZ · 198.51.100.10/32 · TCP 443 · permit',
        '安全策略 · Trust→Untrust · 任意目的 · TCP 80/443 · permit',
        '安全策略 · deny-all · 任意源/目的/服务 · deny · 置底',
        '交换机 ACL 3000 · rule 5 deny TCP 192.0.2.10→192.0.2.20:22 · rule 10 permit ip · G0/0/1 入向',
      ],
      tasks: [
        {
          title: '核对安全域与规则基线',
          steps: [
            '按地址表配置 fw-edge 三个接口并加入 Trust、DMZ、Untrust；确认 office-sw、PC、两台服务器与外部主机网关正确。',
            '在 web-dmz 启动 HTTP/HTTPS，在 app-int 启动 SSH 与对照服务，在外部主机确认 curl 与 ssh 可用；用 ss -lntp 检查 80、443、22 处于监听，再开始策略测试。',
            '按顺序配置三条 permit 与置底 deny-all，执行 display security-policy rule all 核对源域、目的域、地址、服务与顺序。',
            '从 office-pc 用新的 curl 连接访问 http://198.51.100.10 与 https://198.51.100.10，再从外部主机用新的 curl 连接访问 https://198.51.100.10。',
            '从外部主机用新的 curl 连接访问 http://198.51.100.10，并用新的 ssh 连接访问 192.0.2.20，确认被拒绝。',
          ],
          observe: '先确认服务在监听，基线才可信：PC→DMZ 的 HTTP/HTTPS 通、外部→DMZ 的 HTTPS 通而 HTTP 拒、外部→Trust 拒；display session table 能看到对应会话。服务未启动时先修服务，不判为策略拒绝。',
        },
        {
          title: '把 deny-all 放到 permit 前面',
          steps: [
            '在 fw-edge 上执行 rule move deny-all before trust-to-dmz-web，把默认拒绝移到最前。',
            '每次都用新的 curl 或 ssh 连接重复 PC→DMZ、外部→DMZ HTTPS、PC→外部三类访问，记录全部失败的现象；不要复用策略前移前建立的旧会话。',
            '执行 display security-policy rule all，确认 deny-all 命中增长、三条 permit 计数不增长。',
            '记录这与“规则里明明有 permit”对应的排障结论。',
          ],
          observe: '首条命中原则使后续 permit 永远不执行；新连接全拒不是地址或服务错误，而是规则顺序错。已有会话可能命中旧会话表继续存活，不能作为策略命中证明。',
        },
        {
          title: '回程故障与非对称认识',
          steps: [
            '恢复 deny-all 到末尾，确认 web-dmz 的 443 仍在监听，并用新的 curl 连接确认基线正例恢复。',
            '在 web-dmz 上把默认网关改为 198.51.100.254，模拟回程下一跳错误。',
            '从外部主机用新的 curl 连接访问 https://198.51.100.10，观察去程 SYN 到达但无响应；在 fw-edge 查看会话表与接口计数，并确认不是 443 服务未启动。',
            '把 web-dmz 默认网关恢复为 198.51.100.1，再用新的 curl 连接确认业务恢复。',
          ],
          observe: '去程可达不等于回程成立；会话表可能显示单向或半开状态。双机或策略路由造成的非对称路径，需要会话同步与回程路由一致才能解决。',
        },
        {
          title: '交换机 ACL 对照（同域流量）',
          steps: [
            '在 office-sw 配置 acl number 3000：rule 5 deny tcp source 192.0.2.10 0 destination 192.0.2.20 0 destination-port eq 22，rule 10 permit ip。',
            '在 PC 接入端口 G0/0/1 应用 traffic-filter inbound acl 3000，执行 display acl 3000 与 display traffic-filter applied-record。',
            '先确认 app-int 的 22 端口在监听且没有旧 SSH 会话，再从 office-pc 新建 ssh 连接访问 192.0.2.20，确认失败；再用新的 curl 连接访问 8080 或 ping，确认仍通。',
            '在 fw-edge 的会话表中确认没有 PC→app 的同域会话，说明该流量没有经过防火墙；已有 SSH 会话若继续存活，属于旧会话状态，不能作为 ACL 未命中的证据。',
          ],
          observe: '同域 PC→app 由交换机二层转发，安全策略管不到；限制 SSH 必须用交换机 ACL，且 deny 规则要放在 permit ip 之前。',
        },
        {
          title: '恢复与正反例复测',
          steps: [
            '清除 ACL 3000 或将其应用到其他测试端口，确认 22 端口仍在监听，再用新的 ssh 连接恢复同域 SSH。',
            '恢复 deny-all 置底、web-dmz 正确网关与全部 permit 顺序，确认 80/443/22 服务均未停止。',
            '每次都用新的 curl 或 ssh 连接重复 PC→DMZ HTTP/HTTPS、外部→DMZ HTTPS、外部→DMZ HTTP、外部→Trust、PC→外部五组测试。',
            '记录规则命中、会话表与业务结果，确认三者一致；已有会话不计入新策略的命中或拒绝判据。',
          ],
          observe: '恢复不是“能 ping 通”即可，要按正反例逐项复测，保证拒绝项仍然拒绝。',
        },
      ],
      commands: [
        {
          title: 'fw-edge 接口与安全域配置（USG 风格）',
          language: 'text',
          code: `system-view
sysname FW-EDGE
interface GigabitEthernet1/0/1
 ip address 192.0.2.1 255.255.255.0
 quit
interface GigabitEthernet1/0/2
 ip address 198.51.100.1 255.255.255.0
 quit
interface GigabitEthernet1/0/3
 ip address 203.0.113.1 255.255.255.0
 quit
firewall zone trust
 add interface GigabitEthernet1/0/1
 quit
firewall zone dmz
 add interface GigabitEthernet1/0/2
 quit
firewall zone untrust
 add interface GigabitEthernet1/0/3
 quit`,
        },
        {
          title: 'web-dmz 启动 HTTP 与 HTTPS 测试服务（bash，占位地址）',
          language: 'bash',
          code: `sudo python3 -m http.server 80 --bind 198.51.100.10
openssl req -x509 -newkey rsa:2048 -nodes -keyout /tmp/fw-web.key -out /tmp/fw-web.crt -days 1 -subj "/CN=198.51.100.10"
sudo openssl s_server -accept 198.51.100.10:443 -cert /tmp/fw-web.crt -key /tmp/fw-web.key -www
ss -lntp`,
        },
        {
          title: 'app-int 启动 SSH 与对照 HTTP 服务（bash，占位地址）',
          language: 'bash',
          code: `sudo systemctl start ssh
ss -lntp
python3 -m http.server 8080 --bind 192.0.2.20`,
        },
        {
          title: '外部主机新建 curl/ssh 连接验证（bash，占位地址与占位用户名）',
          language: 'bash',
          code: `curl -v --max-time 5 http://198.51.100.10/
curl -vk --max-time 5 https://198.51.100.10/
curl -v --max-time 5 http://192.0.2.20:8080/
ssh -o BatchMode=yes -o ConnectTimeout=5 -o ControlMaster=no -o ControlPath=none labuser@192.0.2.20 'echo ok'
ss -tn state established '( dport = :443 or dport = :22 )'`,
        },
        {
          title: 'fw-edge 安全策略：三条 permit 与置底 deny-all（USG 风格）',
          language: 'text',
          code: `security-policy
 rule name trust-to-dmz-web
  source-zone trust
  destination-zone dmz
  destination-address 198.51.100.10 32
  service http
  service https
  action permit
 quit
 rule name untrust-to-dmz-https
  source-zone untrust
  destination-zone dmz
  destination-address 198.51.100.10 32
  service https
  action permit
 quit
 rule name trust-to-untrust-web
  source-zone trust
  destination-zone untrust
  service http
  service https
  action permit
 quit
 rule name deny-all
  action deny
 quit
quit
display security-policy rule all`,
        },
        {
          title: '策略顺序故障与恢复（USG 风格）',
          language: 'text',
          code: `security-policy
 rule move deny-all before trust-to-dmz-web
quit
display security-policy rule all
display session table

security-policy
 rule move deny-all after trust-to-untrust-web
quit
display security-policy rule all`,
        },
        {
          title: 'office-sw 交换机 ACL 对照（S5700/VRP）',
          language: 'text',
          code: `system-view
sysname OFFICE-SW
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
interface GigabitEthernet0/0/24
 port link-type access
 port default vlan 10
 quit
acl number 3000
 rule 5 deny tcp source 192.0.2.10 0 destination 192.0.2.20 0 destination-port eq 22
 rule 10 permit ip
 quit
interface GigabitEthernet0/0/1
 traffic-filter inbound acl 3000
 quit
display acl 3000
display traffic-filter applied-record`,
        },
        {
          title: '命中与会话核对（设备支持时）',
          language: 'text',
          code: `display security-policy rule all
display session table
display security-policy statistics
display interface GigabitEthernet1/0/1
display interface GigabitEthernet1/0/2
display interface GigabitEthernet1/0/3`,
        },
      ],
      verification: [
        '服务准备：web-dmz 的 TCP 80/443 与 app-int 的 TCP 22 处于监听，外部主机 curl/ssh 可用；任一端口未监听时先修服务，不把连接失败直接判为策略拒绝。',
        '基线正例（每次新建连接）：office-pc 用新的 curl 访问 198.51.100.10 的 HTTP/HTTPS 成功；外部主机用新的 curl 访问 198.51.100.10 的 HTTPS 成功；office-pc 访问 203.0.113.10 的 HTTP/HTTPS 成功。',
        '基线反例（新建连接）：外部主机用新的 curl 访问 198.51.100.10 的 HTTP 失败；外部主机用新的 ssh 访问 192.0.2.20 失败；安全策略中不存在 Untrust→Trust 的 permit。',
        '规则顺序故障：deny-all 前移后每次新建连接三类业务全部失败，display security-policy rule all 显示 deny-all 命中增长；恢复置底后新建连接正例恢复。',
        '回程故障：web-dmz 网关改为 198.51.100.254 后，外部主机新的 curl HTTPS 无响应，恢复 198.51.100.1 后新建连接成功。',
        '交换机 ACL：确认 22 端口在监听后，PC→app 的新 SSH 连接失败、ping 与新 curl 8080 仍通；fw-edge 会话表没有该同域会话。',
        '新连接判据：每次策略调整后用新的 curl/ssh 进程和新的源端口复测；已有连接可能因会话表继续存活，不能作为新规则命中或拒绝的证据。',
        '三层证据一致：规则命中、会话表与新建 curl/ssh 结果能对应到同一条业务；服务未启动、旧会话与策略命中要分开记录。',
      ],
      expected: [
        '规则顺序错误会让 permit 永远不命中，表现为“配置有放行但业务全断”。',
        '有状态防火墙回程命中会话，不需要写 DMZ→Trust 的反向 permit；无状态 ACL 则要单独处理回程。',
        '同 Trust 域 PC→app 不经过防火墙，安全策略不生效，必须用交换机 ACL。',
        '外部→Trust 与外部→DMZ 的 HTTP 默认拒绝，只有明确 permit 的服务可用。',
      ],
      faults: [
        '把 deny-all 移到 permit 之前，观察全部业务被拒与命中计数变化。',
        '把 web-dmz 默认网关改为不存在的 198.51.100.254，观察去程到达、回程缺失。',
        '把 Trust→DMZ 规则的源域与目的域写反，或只允许 HTTPS 而测试 HTTP，观察策略不命中。',
        '把交换机 ACL 的 rule 10 permit ip 放到 rule 5 deny tcp 之前，观察 SSH 不再被拒绝。',
        '在 3000 号 ACL 中误写防火墙 security-policy 语法，或在安全策略中误用 ACL 规则号，观察配置不被接受。',
      ],
      recovery: [
        '将 deny-all 恢复到 permit 之后，重新执行三类正例并核对命中计数。',
        '把 web-dmz 默认网关恢复为 198.51.100.1，确认外部 HTTPS 恢复且会话表出现双向状态。',
        '修正规则源域、目的域与服务，恢复 PC→DMZ 的 HTTP/HTTPS。',
        '把交换机 ACL 的 deny 恢复到 permit ip 之前，确认 SSH 重新被拒绝而其他流量正常。',
        '分别用 security-policy 与 acl number 3000 的正确语法重建配置，确认两套机制各自生效。',
      ],
      status: 'guide-only',
      statusNote: '2026-11-29 V0.4 升级；尚未在指定平台实机执行，策略命中与会话命令以合法镜像版本支持为准。',
      sources: [
        { title: 'NIST SP 800-41 Rev.1: Guidelines on Firewalls and Firewall Policy', url: 'https://csrc.nist.gov/pubs/sp/800/41/r1/final', note: '防火墙策略、默认拒绝与规则设计的通用原则。' },
        { title: 'RFC 4949: Internet Security Glossary, Version 2', url: 'https://www.rfc-editor.org/rfc/rfc4949', note: '防火墙、ACL 与安全域相关术语的统一定义。' },
        { title: '华为企业技术支持', url: 'https://info.support.huawei.com/', note: 'USG 安全策略、会话表与 S5700 ACL 配置入口。' },
        { title: 'EVE-NG How-To 文档', url: 'https://www.eve-ng.net/index.php/documentation/howtos/', note: '合法防火墙镜像的准备与平台使用说明。' },
      ],
    },
    challenges: [
      {
        id: 'fw-choice-stateful',
        kind: 'choice',
        reviewStepIds: ['fw-step-stateful', 'fw-step-five-tuple'],
        prompt: '安全策略只配置了 Trust→DMZ 的 permit HTTP，没有配置 DMZ→Trust 的反向规则，为什么 office-pc 仍能收到 Web 响应？',
        hint: '回程包是重新走安全策略，还是命中已有会话？',
        options: [
          { id: 'a', label: '防火墙默认允许所有回程流量', explanation: '默认动作是拒绝；回程能通过不是因为“默认放行”。' },
          { id: 'b', label: '会话表记录了该连接的五元组，回程命中已有会话', correct: true, explanation: '有状态防火墙为通过的首包建会话，回程按会话转发，不需要反向 permit。' },
          { id: 'c', label: '安全域会自动生成一条反向 permit', explanation: '安全域只负责分组，不会自动生成反向规则；无状态 ACL 才需要单独允许回程。' },
        ],
        explanation: '有状态防火墙的首包通过后建立会话，回程命中会话表；这与无状态 ACL 逐包匹配不同。VRRP 或安全域本身都不提供这条回程放行。',
      },
      {
        id: 'fw-open-rule-matrix',
        kind: 'open',
        reviewStepIds: ['fw-step-order', 'fw-step-return'],
        prompt: '设计本课的规则矩阵与顺序：列出 PC→DMZ、外部→DMZ、PC→外部、外部→Trust 的允许或拒绝，并说明同域 PC→app 的 SSH 与跨域回程为什么不由同一条防火墙策略决定。',
        hint: '先写源域、目的域、目的地址、服务与动作，再考虑顺序、默认拒绝、同域路径与回程。',
        explanation: '矩阵应包含 Trust→DMZ 的 HTTP/HTTPS 到 198.51.100.10、Untrust→DMZ 的 HTTPS 到 198.51.100.10、Trust→Untrust 的 HTTP/HTTPS，最后 deny-all；外部→Trust 无 permit 因而拒绝。顺序上具体规则在前、deny-all 置底。PC→app 同处 Trust 域，经 office-sw 二层转发，不经过防火墙，所以 SSH 限制要用交换机 ACL；跨域回程由会话表与回程路由决定，错误网关或非对称路径会让回程失败。',
      },
    ],
    summary: [
      '安全域把接口分组，跨域策略按源域到目的域匹配；同域流量不经过防火墙。',
      '五元组规则要写清地址、协议与端口，方向不能用一条规则代替双向。',
      '规则自上而下首条命中生效，deny-all 必须置底，否则 permit 永远不命中。',
      '有状态防火墙回程命中会话，不需要反向 permit；无状态 ACL 要单独处理回程。',
      '同 Trust 域的 PC→app SSH 用交换机 ACL 限制，不能与防火墙 security-policy 混用。',
      '用规则命中、会话表与业务正反例三层证据验证，恢复后逐项复测。',
    ],
    misconceptions: [
      { wrong: '规则里有 permit，业务就一定通。', right: '首条命中原则下，deny-all 前移、方向写反或服务不匹配都会让 permit 不生效。' },
      { wrong: '防火墙允许了去程，回程也要再写一条 permit。', right: '有状态防火墙的回程命中会话表；无状态 ACL 才需要单独允许回程。' },
      { wrong: '安全策略可以限制同一 Trust 域的 PC 访问 app。', right: '同域流量经接入交换机二层转发，不进入防火墙，必须用交换机 ACL。' },
      { wrong: '交换机 ACL 与防火墙安全策略可以互相套用。', right: '两者语法、作用点与状态能力不同；ACL 无状态，security-policy 有会话。' },
    ],
    sources: [
      { title: 'NIST SP 800-41 Rev.1: Guidelines on Firewalls and Firewall Policy', url: 'https://csrc.nist.gov/pubs/sp/800/41/r1/final', note: '防火墙策略、默认拒绝与规则顺序的通用原则。' },
      { title: 'RFC 4949: Internet Security Glossary, Version 2', url: 'https://www.rfc-editor.org/rfc/rfc4949', note: '防火墙、ACL 与安全域术语定义。' },
      { title: '华为企业技术支持', url: 'https://info.support.huawei.com/', note: 'USG 安全策略与 S5700 ACL 配置入口。' },
      { title: 'EVE-NG How-To 文档', url: 'https://www.eve-ng.net/index.php/documentation/howtos/', note: '合法防火墙镜像的准备方式。' },
    ],
    publicationStatus: 'published',
  },
]