"""NetEngine reference labs for the segment-routing lessons."""
from labs import Lab

PE_LOOP = {'PE1': '2001:db8:ff::1', 'PE2': '2001:db8:ff::2'}
LOCATOR = {'PE1': '2001:db8:100:1::', 'PE2': '2001:db8:100:2::', 'P2': '2001:db8:100:4::'}

def port(n):
    return f'Ethernet1/0/{n}'

def isis(lab, node, system, *extensions):
    lab.add(node, 'isis 1', 'is-level level-2', 'cost-style wide',
            f'network-entity 49.0001.0000.0000.{system:04}.00', *extensions, 'quit')

def sr_mpls():
    lab = Lab(profile='NE40E VRP 8.180 系列语法参考。核对镜像的 MPLS、IS-IS SR、SRGB 和 LSP Ping 能力。')
    nodes = [('PE1', '入口 PE', 'pe'), ('P1', '第一台标签交换节点', 'p'),
             ('P2', '倒数第二跳', 'p'), ('PE2', '目标 Prefix-SID 的所属节点', 'pe')]
    for i, (node, role, kind) in enumerate(nodes, 1):
        lab.device(node, role, kind)
        start = 17000 if node == 'P2' else 16000
        address = f'10.254.0.{i}'
        lab.add(node, f'mpls lsr-id {address}', 'mpls', 'quit', 'segment-routing', 'quit')
        isis(lab, node, i, 'segment-routing mpls', f'segment-routing global-block {start} {start+999}')
        lab.port(node, 'LoopBack0', f'{address}/32', purpose=f'节点 Prefix-SID 索引 {i*10}',
                 extras=('isis enable 1', f'isis prefix-sid index {i*10}'))
    for i, (left, right) in enumerate(zip(nodes, nodes[1:]), 1):
        a, b = left[0], right[0]
        for node, iface, host in ((a, port(1), 1), (b, port(0), 2)):
            lab.port(node, iface, f'10.255.{i}.{host}/30', purpose='IS-IS 点到点与 MPLS',
                     extras=('isis enable 1', 'isis circuit-type p2p', 'mpls', 'undo shutdown'))
        lab.connect(a, port(1), b, port(0), 'IS-IS L2 · SR-MPLS')
    for node, _, _ in nodes:
        lab.add(node, 'commit')
    lab.deps = '接口名以镜像为准。先确认实验物理口可用，再配置 MPLS 和 IS-IS。模板从空白独立台架开始，请分段观察 CLI 帮助和 commit 回执。'
    lab.exercise = '从 PE1 到 10.254.0.4/32。目标索引 40，PE1 发给 SRGB 起点 16000 的 P1，预期线上标签 16040；P1 发给 SRGB 起点 17000 的 P2，预期改为 17040；默认 PHP 时 P2 发向 PE2 的该包不再携带这层标签。记录对应接口的真实抓包。'
    lab.check('PE1', 'display isis peer', '验证骨干 IS-IS L2 邻接。')
    lab.check('P1 / P2', 'display segment-routing prefix mpls forwarding',
              '对比目的 10.254.0.4/32 对应的本地 Label 和用于发往下一跳的 OutLabel。OutLabel=3 表示隐式空，不会作为线上标签 3 发送。')
    lab.check('PE1', 'ping lsp -a 10.254.0.1 -c 3 segment-routing ip 10.254.0.4 32 version draft2',
              '该命令在参考 VRP 版本中用于 LSP OAM。镜像若不支持对应语法，用其命令帮助核对；普通 IP Ping 可通只证明 IP 可达。')
    lab.action('撤销 PE2 的 Prefix-SID 通告，保留 Loopback IPv4 路由', 'PE2',
               'system-view\ninterface LoopBack0\nundo isis prefix-sid\nquit\ncommit\nreturn',
               'system-view\ninterface LoopBack0\nisis prefix-sid index 40\nquit\ncommit\nreturn')
    return lab

def srv6_be(dual_path=False):
    lab = Lab(profile='NetEngine VRP 8，使用 NE5000E V800R011C00 虚拟实验见证的命令族作为参考。具体型号、版本、板卡与许可须支持 SRv6 L3VPN、VPNv4 扩展和 End.DT4。')
    nodes = [('PC1', '县端业务主机', 'pc'), ('PE1', '县级接入 PE', 'pe'),
             ('P1', '默认路径 IPv6 中转', 'p')]
    if dual_path:
        nodes.append(('P2', '候选路径中转及 End SID 节点', 'p'))
    nodes.extend((('PE2', '省级应用接入 PE', 'pe'), ('PC2', '省应用侧业务主机', 'pc')))
    for node, role, kind in nodes:
        lab.device(node, role, kind, config=kind != 'pc')
    for node, index in [('PE1', 1), ('PE2', 2), ('P1', 3)] + ([('P2', 4)] if dual_path else []):
        extensions = ['ipv6 enable topology ipv6']
        if node in PE_LOOP:
            lab.add(node, 'ip vpn-instance GOV', 'ipv4-family', f'route-distinguisher 65000:{index}',
                    'vpn-target 65000:100 export-extcommunity', 'vpn-target 65000:100 import-extcommunity',
                    'quit', 'quit', 'segment-routing ipv6', f'encapsulation source-address {PE_LOOP[node]}',
                    f'locator GOVLOC ipv6-prefix {LOCATOR[node]} 64 static 32', 'quit', 'quit')
            extensions.append('segment-routing ipv6 locator GOVLOC')
        if node == 'P2':
            lab.add(node, 'segment-routing ipv6', f'locator AVOID ipv6-prefix {LOCATOR[node]} 64 static 32',
                    'opcode ::a end', 'quit', 'quit')
            extensions.append('segment-routing ipv6 locator AVOID auto-sid-disable')
        isis(lab, node, index, *extensions)
        lab.port(node, 'LoopBack0', v6=f'2001:db8:ff::{index}/128',
                 purpose='IS-IS 发布的稳定地址' + ('／MP-BGP 源地址' if node in PE_LOOP else ''),
                 extras=('isis ipv6 enable 1',))
    edges = [('PE1', 0, 'P1', 0, '12', 10), ('P1', 1, 'PE2', 0, '23', 10)]
    if dual_path:
        edges.extend((('PE1', 1, 'P2', 0, '14', 40), ('P2', 1, 'PE2', 1, '43', 40)))
    for a, ia, b, ib, subnet, cost in edges:
        for node, iface, host in ((a, port(ia), 1), (b, port(ib), 2)):
            lab.port(node, iface, v6=f'2001:db8:{subnet}::{host}/64', purpose=f'IS-IS IPv6 开销 {cost}',
                     extras=('isis ipv6 enable 1', 'isis circuit-type p2p', f'isis ipv6 cost {cost} level-2', 'undo shutdown'))
        lab.connect(a, port(ia), b, port(ib), f'IPv6 · Cost {cost}', 'gray' if cost > 10 else 'blue')
    for i, node, subnet, host in ((1, 'PE1', 1, 'PC1'), (2, 'PE2', 4, 'PC2')):
        gateway = f'10.1.{subnet}.1'
        lab.port(node, port(2), f'{gateway}/24', purpose='GOV 实例用户接入',
                 extras=('ip binding vpn-instance GOV', 'undo shutdown'))
        lab.port(host, 'Ethernet', f'10.1.{subnet}.2/24', purpose=f'默认网关 {gateway}')
        lab.connect(node, port(2), host, 'Ethernet', 'GOV IPv4', 'green')
        remote = PE_LOOP['PE2' if node == 'PE1' else 'PE1']
        lab.add(node, 'bgp 65000', f'router-id 10.254.0.{i}', f'peer {remote} as-number 65000',
                f'peer {remote} connect-interface LoopBack0', 'ipv4-family vpnv4', 'policy vpn-target',
                f'peer {remote} enable', f'peer {remote} prefix-sid', 'quit',
                'ipv4-family vpn-instance GOV', 'import-route direct', 'segment-routing ipv6 locator GOVLOC',
                'segment-routing ipv6 best-effort', 'quit', 'quit')
    for node, _, kind in nodes:
        if kind != 'pc':
            lab.add(node, 'commit')
    lab.deps = '按接口表连线。先提交 IPv6 与 IS-IS 底层，验证 Loopback；再建 GOV 与 Locator，最后启用 VPNv4 邻居。旧镜像若对 VPNv4 IPv6 邻居提示确认，核对目标后手工确认。'
    lab.exercise = '源 10.1.1.2 到目的 10.1.4.2。用 VPNv4 下一跳、对端实际动态业务 SID、核心 IPv6 Locator 路由和出口 GOV 邻接闭环验证。教学抓包中固定 ::80 用于识别字段，设备动态分配值以转发表为准。'
    lab.check('PE1', 'display ipv6 routing-table', '确认 PE2 Loopback 与 PE2 Locator 分别可达，P 节点只需外层 IPv6 路由。')
    lab.check('PE1', 'display bgp vpnv4 all routing-table', '确认接收到远端 10.1.4.0/24 的 VPNv4 路由，核对 IPv6 下一跳及业务 SID 信息。')
    lab.check('PE2', 'display segment-routing ipv6 local-sid end-dt4 forwarding', '核对实际动态 SID、End.DT4 与 VPN Name GOV 的映射。')
    lab.check('PE1', 'display ip routing-table vpn-instance GOV', '确认 VPN 前缀安装及转发递归。用 PC1 与 PC2 进行正、反向实际探测。')
    lab.action('撤销 PE2 的 Locator 通告，保留其 Loopback；比较 VPN 控制面和数据面', 'PE2',
               'system-view\nisis 1\nundo segment-routing ipv6 locator GOVLOC\nquit\ncommit\nreturn',
               'system-view\nisis 1\nsegment-routing ipv6 locator GOVLOC\nquit\ncommit\nreturn')
    if dual_path:
        lab.profile = 'NetEngine VRP 8。华为命令验证 BE 底层和双路径；可选 Policy 对象以 NE40E V800R024C10 系列命令族为参考。Linux 双通道台架用于执行显式段引流、故障与回退。'
        lab.exercise += ' 默认链路经 P1，成本 20；P2 分支成本 80。P2 的 End SID 为 2001:db8:100:4::a。先在默认链路抓相同目的流，再按 Linux 配方做显式段验证。'
        lab.action('断开 PE1 到 P1 的链路，验证 BE 候选支路', 'PE1',
                   f'system-view\ninterface {port(0)}\nshutdown\nquit\ncommit\nreturn',
                   f'system-view\ninterface {port(0)}\nundo shutdown\nquit\ncommit\nreturn')
    return lab
