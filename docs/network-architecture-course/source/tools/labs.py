"""VRP lab manifests. Configs assume a clean isolated lab and are reference configurations."""
from dataclasses import dataclass, field
from ipaddress import ip_interface

AR = '华为 AR2220 / eNSP VRP V200R003C00 系列（先核对 display version 与命令帮助）'
SW = '华为 S5700 / eNSP VRP V200R003C00 系列（核对接口编号与特性）'

def ge(n, slot=0):
    return f'GigabitEthernet0/{slot}/{n}'

def mask(address):
    ip = ip_interface(address)
    return f'{ip.ip} {ip.netmask}'

@dataclass
class Lab:
    profile: str = AR
    devices: dict = field(default_factory=dict)
    ports: list = field(default_factory=list)
    links: list = field(default_factory=list)
    checks: list = field(default_factory=list)
    actions: list = field(default_factory=list)
    deps: str = '在独立工程中新建设备、按连线表接好接口。先确认接口和直连邻居，再加载路由或策略。'
    status: str = '参考配置'
    exercise: str = ''
    def device(self, name, role, kind='router', config=True):
        self.devices[name] = {'name':name,'role':role,'kind':kind,'lines':['system-view',f'sysname {name}'] if config else []}
    def add(self, name, *lines):
        self.devices[name]['lines'].extend(lines)
    def port(self, name, i, v4='', v6='', purpose='', extras=()):
        self.ports.append([name,i,v4 or '—',v6 or '—',purpose])
        if self.devices[name]['kind'] in ('pc','server','cloud','ap'):
            return
        self.add(name,f'interface {i}')
        before = [line for line in extras if line.startswith('ip binding') or line=='undo portswitch']
        self.add(name,*before)
        if v4: self.add(name,'ip address '+ mask(v4))
        if v6: self.add(name,'ipv6 enable',f'ipv6 address {v6}')
        self.add(name,*[line for line in extras if line not in before])
        if i.startswith('GigabitEthernet'):
            self.add(name,'undo shutdown')
        self.add(name,'quit')
    def connect(self, a, ai, b, bi, use, tone='blue'):
        self.links.append([a,ai,b,bi,use,tone])
    def check(self, dev, cmd, interpretation):
        self.checks.append([dev,cmd,interpretation])
    def action(self, desc, dev, enter, recover):
        self.actions.append([desc,dev,enter,recover])
    def data(self):
        devices = []
        for d in self.devices.values():
            rows = d['lines']
            devices.append({**d, 'config':'\n'.join(rows + ['return']) if rows else ''})
        return {**self.__dict__,'devices':devices}

def router_pair(dhcp=False, nat=False, ipv6=False, acl=False):
    l=Lab()
    l.device('PC1','办公终端','pc',False)
    l.device('R1','园区或出口边界')
    l.device('R2','县级或 ISP 测试路由器')
    l.device('APP','应用或模拟外网端','server',False)
    if ipv6:
        l.profile='华为 AR2220 / VRP V200 系列，需有 IPv6 接口、邻居及静态路由功能'
        for r in ('R1','R2'): l.add(r,'ipv6')
    if dhcp:
        l.add('R1','dhcp enable')
    if nat:
        l.add('R1','acl number 2100','rule 5 permit source 10.10.1.0 0.0.0.255','quit')
    if acl:
        l.add('R1','acl number 3001','rule 5 permit tcp source 10.10.1.0 0.0.0.255 destination 10.20.1.10 0 destination-port eq 443','rule 10 deny ip source 10.10.1.0 0.0.0.255 destination 10.20.1.0 0.0.0.255','rule 20 permit ip','quit')
    l.port('PC1','Ethernet', 'DHCP' if dhcp else '10.10.1.10/24','2001:db8:10:1::10/64' if ipv6 else '', '网关 10.10.1.1' + (' / 2001:db8:10:1::1' if ipv6 else ''))
    l.port('R1',ge(0),'10.10.1.1/24','2001:db8:10:1::1/64' if ipv6 else '', '办公 LAN',('dhcp select interface',) if dhcp else ('traffic-filter inbound acl 3001',) if acl else ())
    l.port('R1',ge(1),'10.255.0.1/30','2001:db8:ff:1::1/64' if ipv6 else '', '广域接口',('nat outbound 2100',) if nat else ())
    l.port('R2',ge(0),'10.255.0.2/30','2001:db8:ff:1::2/64' if ipv6 else '', '广域接口')
    l.port('R2',ge(1),'10.20.1.1/24','2001:db8:20:1::1/64' if ipv6 else '', '应用 LAN')
    l.port('APP','Ethernet','10.20.1.10/24','2001:db8:20:1::10/64' if ipv6 else '', '网关 10.20.1.1' + (' / 2001:db8:20:1::1' if ipv6 else ''))
    for j,r in enumerate(('R1','R2'),1):
        l.port(r,'LoopBack0',f'10.254.0.{j}/32', purpose='管理探测源')
    l.add('R1','ip route-static 10.20.1.0 255.255.255.0 10.255.0.2','ip route-static 10.254.0.2 255.255.255.255 10.255.0.2')
    if not nat: l.add('R2','ip route-static 10.10.1.0 255.255.255.0 10.255.0.1')
    l.add('R2','ip route-static 10.254.0.1 255.255.255.255 10.255.0.1')
    if ipv6:
        l.add('R1','ipv6 route-static 2001:db8:20:1:: 64 2001:db8:ff:1::2')
        l.add('R2','ipv6 route-static 2001:db8:10:1:: 64 2001:db8:ff:1::1')
    l.connect('PC1','Ethernet','R1',ge(0),'办公 LAN','green')
    l.connect('R1',ge(1),'R2',ge(0),'IPv4/IPv6 静态承载' if ipv6 else 'IPv4 广域电路')
    l.connect('R2',ge(1),'APP','Ethernet','服务 LAN','green')
    l.check('R1','display ip routing-table','Destination/Mask、Proto、Pre、Cost、NextHop 以及 Interface 用于定位转发候选。')
    l.check('R1','display arp','看 IP、MAC、接口。远端应用不出现在本机直连 ARP 中属正常。')
    if nat: l.check('R1','display nat session all','从办公终端发连续流后查询源转换及目的端口。会话老化可能使空闲查询为空。')
    if dhcp: l.check('R1','display dhcp server ip-in-use all','核对当前租约的地址、客户端与所处接口池，字段按版本判读。')
    if ipv6:
        l.check('R1','display ipv6 neighbors','检查链路层地址与邻居状态；停止发送后状态变化可能是正常老化。')
        l.check('R1','display ipv6 routing-table','查看目标 /64 与解析出的出接口。')
        l.exercise='使用支持 IPv6 的测试主机。两端先静态分配表中地址与网关，分别触发 ARP 与 NS/NA。RA/SLAAC 由本课演示辅助，当前台架不依赖 RA。'
    if acl: l.check('R1','display acl 3001','关注允许 TCP 443 及拒绝其余访问的规则。实验 APP 需要实际监听 443，ICMP 命中拒绝为预期。')
    return l

def vlsm():
    l=Lab()
    l.device('R1','DHCP 与部门三层网关')
    l.add('R1','dhcp enable')
    for idx,(name,role,gw,host) in enumerate([
        ('OFFICE','办公终端','10.10.0.1/25','10.10.0.2/25'),
        ('VIDEO','视频终端','10.10.0.129/26','10.10.0.130/26'),
        ('MGMT','管理终端','10.10.0.193/28','10.10.0.194/28')]):
        l.device(name,role,'pc',False)
        l.port('R1',ge(idx),gw,purpose=role+'地址池',extras=('dhcp select interface',))
        l.port(name,'Ethernet','DHCP',purpose='所属池示例 '+host+' · 网关 '+gw.split('/')[0])
        l.connect(name,'Ethernet','R1',ge(idx),'未标记接入 · DHCP','green')
    l.check('R1','display ip interface brief','确认 /25、/26、/28 分配对应到三条接口。')
    l.check('R1','display dhcp server ip-in-use all','从三端各续租一次，登记租约与预期地址池。')
    l.action('在办公 PC 改为手工掩码 /24 并观察 ARP','OFFICE','IP 10.10.0.2 /24；网关 10.10.0.1','切回 DHCP 并续租')
    l.exercise='台架三网段直接连接路由器，用物理口代替逻辑 VLAN。本课实验地址是独立的 VLSM 算例。'
    return l

def vlans():
    l=Lab(profile=SW+'；需要 VLANIF 与基础 ACL')
    l.device('OFFICE','办公终端','pc',False)
    l.device('ACCESS','接入层','switch')
    l.device('CORE','三层网关','switch')
    l.device('GUEST','访客终端','pc',False)
    l.port('OFFICE','Ethernet','10.10.1.10/24',purpose='网关 10.10.1.1')
    l.port('GUEST','Ethernet','10.40.1.10/24',purpose='网关 10.40.1.1')
    for name in ('ACCESS','CORE'):
        l.add(name,'vlan batch 10 20')
        l.port(name,ge(3),purpose='VLAN10、20 上联',extras=('port link-type trunk','port trunk allow-pass vlan 10 20'))
    l.port('ACCESS',ge(1),purpose='办公接入口',extras=('port link-type access','port default vlan 10'))
    l.port('ACCESS',ge(2),purpose='访客接入口',extras=('port link-type access','port default vlan 20'))
    l.add('CORE','acl number 3000','rule 5 deny ip source 10.40.1.0 0.0.0.255 destination 10.10.1.0 0.0.0.255','rule 10 permit ip','quit')
    l.port('CORE','Vlanif10','10.10.1.1/24',purpose='办公网关')
    l.port('CORE','Vlanif20','10.40.1.1/24',purpose='访客网关',extras=('traffic-filter inbound acl 3000',))
    l.connect('OFFICE','Ethernet','ACCESS',ge(1),'Access VLAN10','green')
    l.connect('GUEST','Ethernet','ACCESS',ge(2),'Access VLAN20','green')
    l.connect('ACCESS',ge(3),'CORE',ge(3),'Trunk · 10/20')
    l.check('ACCESS','display vlan','看 Tagged/Untagged 成员，核对 VLAN10 与 VLAN20。')
    l.check('CORE','display ip interface brief','两个 VLANIF 应有对应地址，检查 up/down 及关联端口。')
    l.check('CORE','display acl 3000','规则 5 拒绝访客到办公；规则计数支持情况随交换平台。')
    l.action('从上联移除 VLAN20','ACCESS',f'system-view\ninterface {ge(3)}\nundo port trunk allow-pass vlan 20\nreturn',f'system-view\ninterface {ge(3)}\nport trunk allow-pass vlan 20\nreturn')
    l.exercise='依次让访客 ping 网关、办公终端；办公侧捕获验证。访客互联网出口和 DHCP Relay 是扩展，本台架只验证 VLAN 和 ACL。'
    return l

def mstp():
    l=Lab(profile=SW)
    for k in range(1,4):
        r=f'S{k}'
        l.device(r,['园区首选根桥','园区备根桥','接入交换机'][k-1],'switch')
        l.add(r,'vlan 10','quit','stp enable','stp mode mstp','stp region-configuration','region-name GOVLAB','instance 1 vlan 10','active region-configuration','quit')
        if k<=2: l.add(r,f'stp instance 1 root {"primary" if k==1 else "secondary"}','stp root primary' if k==1 else 'stp root secondary')
    for a,ai,b,bi in [('S1',1,'S2',1),('S1',2,'S3',1),('S2',2,'S3',2)]:
        for n,i in [(a,ai),(b,bi)]:
            l.port(n,ge(i),purpose='环形承载 VLAN10',extras=('port link-type trunk','port trunk allow-pass vlan 10'))
        l.connect(a,ge(ai),b,ge(bi),'MSTI 1 · VLAN10','gray' if (a,b)==('S2','S3') else 'blue')
    for n in (1,3):
        r=f'S{n}'; pc=f'PC{n}'
        l.device(pc,'用户侧持续探测','pc',False)
        l.port(pc,'Ethernet',f'10.10.1.{10+n}/24',purpose='同 VLAN，本实验不需要网关')
        l.port(r,ge(3),purpose='边缘端口',extras=('port link-type access','port default vlan 10','stp edged-port enable'))
        l.connect(pc,'Ethernet',r,ge(3),'边缘 Access','green')
    l.check('S3','display stp brief','比对实例、端口角色及状态。预期稳定拓扑至少有一端备用。')
    l.check('S1','display stp region-configuration','核对生效域名、实例及 VLAN 映射。')
    link_fault(l,'S3',ge(1),'断开接入到根桥的活动上联')
    l.exercise='两台 PC 建立同 VLAN 探测，并在接入链路抓 BPDU。Eth-Trunk 为扩展练习：仅在同一个对端系统之间接两根线并验证成员，不在这个三角中跨两台独立交换机做同一聚合。'
    return l

def vrrp():
    l=Lab(profile=AR+'；另加 S5700 作为无配置的二层 LAN 交换机（默认 VLAN 1）')
    l.device('PC1','使用 VIP 的办公终端','pc',False)
    l.device('LAN','共享二层接入','switch')
    l.device('R1','首选虚拟网关')
    l.device('R2','备用虚拟网关')
    l.device('R3','提供远端探测目标的三层上游')
    l.port('PC1','Ethernet','10.10.1.10/24',purpose='网关 VIP 10.10.1.1')
    l.connect('PC1','Ethernet','LAN',ge(3),'办公广播域','green')
    for j in (1,2):
        r=f'R{j}'
        e=['vrrp vrid 10 virtual-ip 10.10.1.1',f'vrrp vrid 10 priority {120 if j==1 else 100}']
        if j==1: e.append(f'vrrp vrid 10 track interface {ge(1)} reduced 30')
        l.port(r,ge(0),f'10.10.1.{1+j}/24',purpose='共享 LAN · VRID10',extras=e)
        l.port('LAN',ge(j),purpose='默认 VLAN 1 接网关')
        l.connect('LAN',ge(j),r,ge(0),'VRRP · VRID 10','green' if j==1 else 'gray')
        l.port(r,ge(1),f'10.255.8.{1 if j==1 else 5}/30',purpose='独立上联')
        l.port('R3',ge(j-1),f'10.255.8.{2 if j==1 else 6}/30',purpose='接 '+r)
        l.connect(r,ge(1),'R3',ge(j-1),'独立三层上联','blue' if j==1 else 'gray')
        l.add(r,f'ip route-static 10.20.8.8 255.255.255.255 10.255.8.{2 if j==1 else 6}')
    l.port('LAN',ge(3),purpose='默认 VLAN 1 接终端')
    l.port('R3','LoopBack0','10.20.8.8/32',purpose='业务探测目标')
    l.add('R3','ip route-static 10.10.1.0 255.255.255.0 10.255.8.1','ip route-static 10.10.1.0 255.255.255.0 10.255.8.5 preference 80')
    l.check('R1 / R2','display vrrp brief','查看 VRID、接口、Master/Backup 以及 Virtual IP，对比切换前后。')
    l.check('R3','display ip routing-table','主上联物理断开后，核对办公前缀是否走备用返回路径。')
    link_fault(l,'R1',ge(1),'关 R1 上联，触发 VRRP 降级并检查远端回程')
    l.exercise='连续从 PC1 ping 10.20.8.8；记录虚拟网关切换与上游回程。eNSP 连接不传递远端接口 Down 时，应使用端到端物理断线或同时观察 R3 侧，避免主静态回程悬挂。'
    return l

def link_fault(l, device, interface, description):
    l.action(description,device,f'system-view\ninterface {interface}\nshutdown\nreturn',f'system-view\ninterface {interface}\nundo shutdown\nreturn')

def igp(protocol='ospf', flavor='single', ldp=False, vpn=False, rr=False):
    l=Lab()
    if ldp:
        l.profile=AR+'；选用支持 MPLS LDP 的 AR 镜像（VPN 另需 VPNv4）'
    nodes=list(['PE1','P1','P2','PE2'] if ldp else ['R1','R2','R3','R4'])
    for idx,n in enumerate(nodes,1):
        roles=['市级 PE · 县业务入口','市省骨干转发','省级骨干转发','省级 PE · 应用侧边缘'] if ldp else ['省级或分支入口','核心转发或区域边界','骨干转发或区域边界','市级或县级出口']
        l.device(n, roles[idx-1],
                 'pe' if ldp and idx in (1,4) else 'p' if ldp and idx in (2,3) else 'rr' if rr and idx==2 else 'router')
        if flavor=='v6': l.add(n,'ipv6')
        if ldp: l.add(n,f'mpls lsr-id 10.254.0.{idx}','mpls','quit','mpls ldp','quit')
        if vpn and idx in (1,4):
            for v,s in [('GOV',10),('VIDEO',20)]:
                l.add(n,f'ip vpn-instance {v}','ipv4-family',f'route-distinguisher 65000:{100*idx+s}',f'vpn-target 65000:{s} export-extcommunity',f'vpn-target 65000:{s} import-extcommunity','quit','quit')
        if protocol=='isis':
            l.add(n,'isis 1', f'network-entity 49.000{2 if flavor=="levels" and idx>2 else 1}.0000.0000.000{idx}.00',
                  ('is-level level-1' if idx==1 else 'is-level level-1-2' if idx==2 else 'is-level level-2') if flavor=='levels' else 'is-level level-2','cost-style wide')
            if flavor=='v6': l.add(n,'ipv6 enable')
            l.add(n,'quit')
    networks={n:[] for n in nodes}
    for idx,n in enumerate(nodes,1):
        area=1 if idx==1 and flavor in ('areas','stub') else 2 if idx==4 and flavor in ('areas','stub') else 0
        networks[n].append((area,f'10.254.0.{idx}','0.0.0.0'))
        loextra=('isis enable 1',) + (('isis ipv6 enable 1',) if flavor=='v6' else ()) if protocol=='isis' else ()
        l.port(n,'LoopBack0',f'10.254.0.{idx}/32',f'2001:db8:ff::{idx}/128' if flavor=='v6' else '', '协议 Router ID / 递归目标',loextra)
    if not ldp:
        edges=[(0,0,1,0,1,10,10),(0,1,2,0,2,15,15),(1,1,3,0,3,10,10),(2,1,3,1,4,20,20)] if flavor not in ('areas','stub','levels') else [(0,0,1,0,1,10,10),(1,1,2,0,2,10,10),(2,1,3,0,3,10,10)]
    else:
        edges=[(0,0,1,0,1,10,10),(1,1,2,0,2,10,10),(2,1,3,0,3,10,10)]
    for a,ai,b,bi,k,x,y in edges:
        area=([1,0,2][k-1] if flavor in ('areas','stub') else 0)
        for j,(n,i,address,cost) in enumerate([(nodes[a],ai,1,x),(nodes[b],bi,2,y)]):
            ip=f'10.255.{k}.{address}'
            networks[n].append((area,ip,'0.0.0.0'))
            extra=('ospf network-type p2p',f'ospf cost {cost}') if protocol=='ospf' else ('isis enable 1','isis circuit-type p2p',f'isis cost {cost}') + (('isis circuit-level level-1' if k==1 else 'isis circuit-level level-2',) if flavor=='levels' else ()) + (('isis ipv6 enable 1',) if flavor=='v6' else ())
            if ldp: extra+=('mpls','mpls ldp')
            l.port(n,ge(i),ip+'/30',f'2001:db8:{k}::{j+1}/64' if flavor=='v6' else '', f'Area {area}' if protocol=='ospf' else ('IS-IS L1' if flavor=='levels' and k==1 else 'IS-IS L2'),extra)
        l.connect(nodes[a],ge(ai),nodes[b],ge(bi),f'{("OSPF Area "+str(area)) if protocol=="ospf" else "IS-IS"}'+(' · LDP' if ldp else ''),'gray' if not ldp and flavor not in ('areas','stub','levels') and a==2 else 'blue')
    if protocol=='ospf':
        if flavor=='stub':
            l.add('R1','ip route-static 198.51.100.0 255.255.255.0 NULL0')
        for i,n in enumerate(nodes,1):
            l.add(n,f'ospf 1 router-id 10.254.0.{i}')
            if flavor=='stub' and i==1: l.add(n,'import-route static')
            for area in sorted({r[0] for r in networks[n]}):
                l.add(n,f'area 0.0.0.{area}')
                if area==2 and flavor=='stub': l.add(n,'stub')
                for ar,ip,wild in networks[n]:
                    if ar==area: l.add(n,f'network {ip} {wild}')
                l.add(n,'quit')
            l.add(n,'quit')
        l.check(nodes[0],'display ospf peer brief','正常点到点邻接应 Full。核对 Router ID 与接口。')
        l.check(nodes[-1],'display ospf lsdb','查看 LSA 类型、发布者、区域、序号；不要将远端区域 Type 1 与本区 Type 1 混淆。')
    else:
        l.check(nodes[0],'display isis peer','核对 System ID、接口、邻接级别及状态。')
        l.check(nodes[-1],'display isis lsdb','关联 LSP ID、级别和 Sequence。')
        if flavor=='v6': l.check(nodes[0],'display ipv6 routing-table','使用 IPv6 Loopback 作端到端探测；区分 IPv6 可达与 IPv4 会话。')
    l.check(nodes[0],'display ip routing-table','核对 Loopback 目的前缀、协议、优先级、开销与下一跳。')
    if rr:
        for i in (1,2,4):
            n=nodes[i-1]
            l.add(n,f'bgp 65000',f'router-id 10.254.0.{i}')
            peers=[1,4] if i==2 else [2]
            for j in peers: l.add(n,f'peer 10.254.0.{j} as-number 65000',f'peer 10.254.0.{j} connect-interface LoopBack0')
            l.add(n,'ipv4-family unicast')
            for j in peers:
                l.add(n,f'peer 10.254.0.{j} enable')
                if i==2:l.add(n,f'peer 10.254.0.{j} reflect-client')
            if i==1:l.add(n,'network 198.51.100.0 255.255.255.0')
            l.add(n,'quit','quit')
        l.port('R1','LoopBack1','198.51.100.1/24',purpose='仅由 BGP 发布的业务段')
        l.check('R4','display bgp routing-table 198.51.100.0 24','关注下一跳指向 R1 和反射属性；R3 保持无该业务前缀。')
    if ldp:
        l.check('P1','display mpls ldp session','会话状态及 LSR ID；无会话不等同于 IGP 无邻居。')
        l.check('PE1','display mpls lsp','根据 FEC 核对入标签、出标签、下一跳；值由设备分配。')
        l.action('移除承载接口的 LDP 使能','P1',f'system-view\ninterface {ge(1)}\nundo mpls ldp\nreturn',f'system-view\ninterface {ge(1)}\nmpls ldp\nreturn')
    if vpn:
        for idx,n,peer in [(1,'PE1',4),(4,'PE2',1)]:
            l.add(n,'bgp 65000',f'router-id 10.254.0.{idx}',f'peer 10.254.0.{peer} as-number 65000',f'peer 10.254.0.{peer} connect-interface LoopBack0','ipv4-family vpnv4',f'peer 10.254.0.{peer} enable','quit','quit')
            for j,(inst,tag) in enumerate([('GOV',10),('VIDEO',20)],1):
                ce=f'CE{idx}{inst}'
                l.device(ce,('县客户' if idx==1 else '省业务')+inst,'ce')
                pe_port=ge(j)
                lan=f'10.1.{idx}.1/24'
                l.port(n,pe_port,f'172.16.{idx}.1/30',purpose=f'{inst} 客户接口',extras=(f'ip binding vpn-instance {inst}',))
                l.port(ce,ge(0),f'172.16.{idx}.2/30',purpose=f'接 {n} {inst}')
                l.port(ce,'LoopBack0',lan,purpose='客户业务源；同站两租户测试同前缀')
                l.connect(n,pe_port,ce,ge(0),f'{inst} · 独立接入','green')
                l.add(n,f'ip route-static vpn-instance {inst} 10.1.{idx}.0 255.255.255.0 172.16.{idx}.2')
                if idx==1: target=4
                else: target=1
                l.add(ce,f'ip route-static 10.1.{target}.0 255.255.255.0 172.16.{idx}.1')
            for inst in ('GOV','VIDEO'):
                l.add(n,'bgp 65000',f'ipv4-family vpn-instance {inst}','import-route static','quit','quit')
        l.deps += ' VPN 台架共八台 AR。先在两 PE 间验证 Loopback 的 LDP LSP，再配置 VPNv4 和租户。两个租户使用同一客户前缀，仅在实例中允许重复。'
        l.check('PE1','display bgp vpnv4 all routing-table','核对 RD、目标前缀、标签和远端 PE 下一跳。')
        l.check('PE1','display ip routing-table vpn-instance GOV','核对 GOV 仅安装批准 RT 的远端前缀。')
        l.check('CE1GOV','ping -a 10.1.1.1 10.1.4.1','使用客户 Loopback 源验证去回。同地址租户可配不同应用响应或观察远端客户端口，勿用 ping 结果单独判断隔离。')
        l.action('PE2 GOV 引入 RT 错配','PE2','system-view\nip vpn-instance GOV\nipv4-family\nundo vpn-target 65000:10 import-extcommunity\nvpn-target 65000:99 import-extcommunity\nreturn','system-view\nip vpn-instance GOV\nipv4-family\nundo vpn-target 65000:99 import-extcommunity\nvpn-target 65000:10 import-extcommunity\nreturn')
    return l

def bgp_lab(flavor):
    l=Lab()
    nodes={'BR1':65000,'BR2':65000,'ISPA':65001,'ISPB':65002}
    edges=[('BR1',0,'ISPA',0,1),('BR2',0,'ISPB',0,2),('BR1',1,'BR2',1,3)]
    links={n:[] for n in nodes}
    for n,asn in nodes.items():
        l.device(n, '企业边界' if asn==65000 else '模拟运营商 · AS '+str(asn))
    for a,ai,b,bi,k in edges:
        ipa=f'10.255.{k}.1'; ipb=f'10.255.{k}.2'
        for n,i,ip in [(a,ai,ipa),(b,bi,ipb)]:
            l.port(n,ge(i),ip+'/30',purpose='BGP 互联')
        links[a].append((b,ipb)); links[b].append((a,ipa))
        l.connect(a,ge(ai),b,ge(bi),'iBGP · AS65000' if nodes[a]==nodes[b] else 'eBGP','purple')
    for j,n in enumerate(nodes,1):
        asn=nodes[n]
        l.port(n,'LoopBack0', (f'198.51.100.{j}/24' if n=='BR1' else f'203.0.113.{j}/24' if asn!=65000 else '10.254.0.2/32'),purpose='稳定 Router ID / 模拟发布段')
        if n in ('BR1','BR2') and flavor in ('policy','filter','fail'):
            if flavor in ('policy','fail') and n=='BR1':
                l.add(n,'ip ip-prefix ISP-IN index 10 permit 203.0.113.0 24','route-policy ISP-A-IN permit node 10','if-match ip-prefix ISP-IN','apply local-preference 200','quit')
            if flavor=='filter':
                l.add(n,'ip ip-prefix ISP-IN index 10 permit 203.0.113.0 24','ip ip-prefix OUR-OUT index 10 permit 198.51.100.0 24','route-policy ISP-IMPORT permit node 10','if-match ip-prefix ISP-IN','quit','route-policy ISP-EXPORT permit node 10','if-match ip-prefix OUR-OUT','quit')
        l.add(n,f'bgp {asn}',f'router-id 10.254.0.{j}')
        for other,ip in links[n]: l.add(n,f'peer {ip} as-number {nodes[other]}')
        l.add(n,'ipv4-family unicast')
        for other,ip in links[n]:
            l.add(n,f'peer {ip} enable')
            if asn==65000 and nodes[other]==65000:
                l.add(n,f'peer {ip} next-hop-local')
            elif asn==65000:
                if n=='BR1' and flavor in ('policy','fail'): l.add(n,f'peer {ip} route-policy ISP-A-IN import')
                if flavor=='filter':l.add(n,f'peer {ip} route-policy ISP-IMPORT import',f'peer {ip} route-policy ISP-EXPORT export')
        if n=='BR1':l.add(n,'network 198.51.100.0 255.255.255.0')
        if asn!=65000:l.add(n,'network 203.0.113.0 255.255.255.0')
        l.add(n,'quit','quit')
    l.check('BR1 / BR2','display bgp peer','核查 Peer、AS、State 与接收前缀数。')
    l.check('BR1','display bgp routing-table 203.0.113.0 24','比较有效路径、下一跳、LocPrf、Path 及最优标记。')
    l.check('BR1','display bgp routing-table peer 10.255.1.2 advertised-routes','核对向运营商 A 实际发送的前缀。')
    if flavor=='policy':
        l.action('降低 A 入口 Local_Pref，并等待/触发入向路由刷新','BR1','system-view\nroute-policy ISP-A-IN permit node 10\napply local-preference 80\nreturn\nrefresh bgp 10.255.1.2 import','system-view\nroute-policy ISP-A-IN permit node 10\napply local-preference 200\nreturn\nrefresh bgp 10.255.1.2 import')
    elif flavor=='filter':
        l.action('ISP-A 增加非授权 /25，同时保留原授权 /24 作正向对照','ISPA','system-view\nip route-static 203.0.113.128 255.255.255.128 NULL0\nbgp 65001\nipv4-family unicast\nnetwork 203.0.113.128 255.255.255.128\nreturn','system-view\nbgp 65001\nipv4-family unicast\nundo network 203.0.113.128 255.255.255.128\nquit\nquit\nundo ip route-static 203.0.113.128 255.255.255.128 NULL0\nreturn')
    elif flavor=='peer':
        l.action('修改 ISPA 期望的远端 AS，观察 OPEN 失败','ISPA','system-view\nbgp 65001\nundo peer 10.255.1.1\npeer 10.255.1.1 as-number 65099\nreturn','system-view\nbgp 65001\nundo peer 10.255.1.1\npeer 10.255.1.1 as-number 65000\nipv4-family unicast\npeer 10.255.1.1 enable\nreturn')
    else: link_fault(l,'BR1',ge(0),'断开首选 ISP-A')
    l.exercise='ISPA/ISPB 宣告同一模拟网段，但各自 Loopback 为不同主机地址。观察路由选优即可；若要测对两出口均可达的同一应用 IP，在两台 ISP 上另用相同独立测试 IP、或按故障后实际的 ISP 主机分别探测。'
    return l

def vrf_lite():
    l=Lab(profile=AR+'；需支持 ip vpn-instance')
    l.device('PE','租户三层隔离网关','pe')
    for j,(inst,role) in enumerate([('GOV','政务测试机'),('VIDEO','视频测试机')]):
        l.device(inst,role,'pc',False)
        l.add('PE',f'ip vpn-instance {inst}','ipv4-family',f'route-distinguisher 65000:{j+10}','quit','quit')
        l.port('PE',ge(j),'10.1.1.1/24',purpose='绑定 '+inst,extras=(f'ip binding vpn-instance {inst}',))
        l.port(inst,'Ethernet','10.1.1.10/24',purpose='网关 10.1.1.1')
        l.connect(inst,'Ethernet','PE',ge(j),'入接口划分 '+inst,'green')
        l.check('PE',f'display ip routing-table vpn-instance {inst}','同前缀在此实例出现，出接口应归属此租户。')
        l.check('PE',f'ping -vpn-instance {inst} 10.1.1.10','指定上下文，配合目标侧抓包确认通过正确物理接口。')
    l.action('停掉 VIDEO 的租户接入，GOV 仍应可以独立查询和访问','PE',f'system-view\ninterface {ge(1)}\nshutdown\nreturn',f'system-view\ninterface {ge(1)}\nundo shutdown\nreturn')
    l.exercise='逐个断开测试机并用 PE 发指定实例探测，确认错误实例不能冒用另外一端的相同地址。'
    return l

def fabric():
    l=Lab(profile=AR+'，本课用四个 VRP 路由节点模拟 L3 Fabric；ECMP 能力看镜像')
    nodes={'LEAF1':65101,'LEAF2':65102,'SPINE1':65100,'SPINE2':65100}
    links={n:[] for n in nodes}
    for j,(n,asn) in enumerate(nodes.items(),1):
        l.device(n,('机架三层接入 · AS ' if n.startswith('LEAF') else 'IP Fabric 转接 · AS ')+str(asn),'switch')
        l.port(n,'LoopBack0',f'10.254.8.{j}/32',purpose='稳定 Underlay 端点')
    for k,(a,ai,b,bi) in enumerate([('LEAF1',0,'SPINE1',0),('LEAF1',1,'SPINE2',0),('LEAF2',0,'SPINE1',1),('LEAF2',1,'SPINE2',1)],1):
        p=f'10.255.8.{(k-1)*4+1}'; q=f'10.255.8.{(k-1)*4+2}'
        l.port(a,ge(ai),p+'/30',purpose='eBGP Underlay')
        l.port(b,ge(bi),q+'/30',purpose='eBGP Underlay')
        links[a].append((b,q)); links[b].append((a,p))
        l.connect(a,ge(ai),b,ge(bi),'三层 eBGP 链路')
    for j,(n,asn) in enumerate(nodes.items(),1):
        l.add(n,f'bgp {asn}',f'router-id 10.254.8.{j}')
        for p,ip in links[n]:l.add(n,f'peer {ip} as-number {nodes[p]}')
        l.add(n,'ipv4-family unicast')
        if j<=2: l.add(n,f'network 10.254.8.{j} 255.255.255.255','maximum load-balancing 2')
        for _,ip in links[n]: l.add(n,f'peer {ip} enable')
        l.add(n,'quit','quit')
    l.check('LEAF2','display bgp peer','每台 Leaf 两个对等体；检查对端 AS 与 Established。')
    l.check('LEAF2','display ip routing-table 10.254.8.1','查看同时安装的下一跳，受平台 ECMP 能力限制。')
    l.check('LEAF2','ping -a 10.254.8.2 10.254.8.1','探测远端 Leaf Loopback 往返。用不同业务流观察链路分布。')
    link_fault(l,'LEAF2',ge(0),'断开到 SPINE1 的上联')
    return l

def evpn_vxlan():
    l=Lab(profile='华为 CloudEngine 12800 两台（VXLAN 白皮书 Issue 06 第 8 章兼容版本，支持 EVPN/NVE 的板卡）＋两台可插 802.1Q 标签的测试主机。')
    for j in (1,2):
        l.device(f'HOST{j}',f'机架 {j} 终端','pc',False)
        l.device(f'LEAF{j}',f'机架 {j} VTEP／EVPN 对等体','switch')
    for j in (1,2):
        n=f'LEAF{j}'
        other=3-j
        local=f'10.254.8.{j}'
        remote=f'10.254.8.{other}'
        l.add(n,'evpn-overlay enable')
        l.port(n,'10GE1/0/1',f'10.255.38.{j}/30',purpose='三层 Underlay',extras=('undo portswitch',))
        l.port(n,'LoopBack0',f'{local}/32',purpose='VTEP 地址与 iBGP 源')
        l.add(n,f'ip route-static {remote} 255.255.255.255 10.255.38.{other}',
              'bridge-domain 100','vxlan vni 10100','evpn',
              f'route-distinguisher 65000:{100+j}','vpn-target 65000:10100 export-extcommunity',
              'vpn-target 65000:10100 import-extcommunity','quit','quit',
              'interface 10GE1/0/2.100 mode l2','encapsulation dot1q vid 100','bridge-domain 100','quit',
              'interface nve 1',f'source {local}','vni 10100 head-end peer-list protocol bgp','quit',
              'bgp 65000',f'router-id {local}',f'peer {remote} as-number 65000',f'peer {remote} connect-interface LoopBack0',
              'l2vpn-family evpn',f'peer {remote} enable','quit','quit','commit')
        l.ports.append([n,'10GE1/0/2.100','—','—','标记 VLAN100 映射 BD100'])
        l.port(f'HOST{j}','eth0.100',f'10.10.100.{j}/24',purpose='主机发送 VLAN100，直连同租户，不需网关')
        l.connect(f'HOST{j}','eth0.100',n,'10GE1/0/2.100','802.1Q VLAN100','green')
    l.connect('LEAF1','10GE1/0/1','LEAF2','10GE1/0/1','IPv4 Underlay；上层 iBGP EVPN','blue')
    l.deps='先确认所装 CE 板卡、端口模式、VXLAN 资源模板及版本。按白皮书相应设备章节核查是否需预设 VXLAN 转发资源及重启；若有相关要求，在空白台架执行后再载入本清单。先联通两 Loopback，再检查 EVPN 和租户。'
    l.check('LEAF1','ping -a 10.254.8.1 10.254.8.2','检查 VTEP 双向可达和源地址，随后测试足够的外层 MTU。')
    l.check('LEAF1','display bgp evpn peer','核对对等体和 Established。')
    l.check('LEAF1','display bgp evpn all routing-table','检查 Type 2/3、RT 和 VTEP 下一跳；发送主机流量后再核对已学习 MAC。')
    l.check('LEAF1','display vxlan peer vni 10100','预期看到另一 VTEP，比较调整 RT 前后的变化。')
    l.exercise='本课的 CE 两节点最小台架验证 Overlay，第 37 课的四节点台架用于 Underlay。HOST1/2 配好各自 802.1Q 子接口，执行同网段探测并抓 UDP 4789。将 RT 改错后，VTEP IP 仍互通，但 EVPN 路由导入或复制成员异常。'
    l.action('LEAF2 使用错误导入 RT，比较 VTEP 与租户结果','LEAF2',
             'system-view\nbridge-domain 100\nevpn\nundo vpn-target 65000:10100 import-extcommunity\nvpn-target 65000:10999 import-extcommunity\nquit\nquit\ncommit\nreturn',
             'system-view\nbridge-domain 100\nevpn\nundo vpn-target 65000:10999 import-extcommunity\nvpn-target 65000:10100 import-extcommunity\nquit\nquit\ncommit\nreturn')
    return l


def qos():
    l=router_pair()
    l.profile='华为 AR 系列 VRP V200 · 需支持分类、行为、出向策略与应用统计；核对型号手册'
    l.add('R1','traffic classifier MEETING operator or','if-match dscp ef','quit','traffic behavior CLASSIFY-EF','remark dscp ef','statistic enable','quit','traffic policy MEETING-POLICY','classifier MEETING behavior CLASSIFY-EF','quit',f'interface {ge(1)}','traffic-policy MEETING-POLICY outbound','quit')
    l.check('R1',f'display traffic policy statistics interface {ge(1)} outbound','用相同源和流量测试，EF 类命中应增加；字段随平台。')
    l.action('撤销分类策略，比较命中和流量标记','R1',f'system-view\ninterface {ge(1)}\nundo traffic-policy outbound\nreturn',f'system-view\ninterface {ge(1)}\ntraffic-policy MEETING-POLICY outbound\nreturn')
    l.exercise='用可发 EF 标记的 Linux 测试端和 UDP 流测分类，未标记流作对照。此 AR 台架验收分类与统计；队列调度和整形使用本课离线计算模型。设备支持对应 QoS 命令时再做真实出队实验。'
    return l

def multicast():
    l=router_pair()
    l.profile=AR+'；需支持组播路由及接口 IGMP'
    l.add('R1','multicast routing-enable',f'interface {ge(0)}','igmp enable','quit')
    l.check('R1','display igmp group','终端开始订阅后可见组地址及入口，需实际有接收端发送 IGMP 报告。')
    l.action('停用接入口 IGMP','R1',f'system-view\ninterface {ge(0)}\nundo igmp enable\nreturn',f'system-view\ninterface {ge(0)}\nigmp enable\nreturn')
    l.exercise='在办公 LAN 放入支持组播的 Linux 测试端，订阅教学组 239.1.1.1 并抓 Query/Report。该台架验证接收控制，跨路由器 PIM-SM/SSM 复制使用本课组播推演；需要真实业务转发时须补 PIM、RP 或 SSM 及 RPF 配置。'
    return l

def setup(n):
    if n==2: return vlsm()
    if n in (6,9):
        l=vlans()
        if n==9:l.exercise='用 VLAN10/20 分别模拟员工/访客的接入落点，在线下勘测表标注 AP、PoE 和认证绑定。真实 AC/AP、802.1X 或 PON 需要具备对应硬件、许可和 AAA，当前台架验证有线安全落点。'
        return l
    if n==7:return mstp()
    if n in (8,10):return vrrp()
    if n in (11,12,13,14,15):
        l=igp(flavor='areas' if n==13 else 'stub' if n==14 else 'single')
        if n==11:
            l.action('把 R2→R4 链路代价改成 40','R2',f'system-view\ninterface {ge(1)}\nospf cost 40\nreturn',f'system-view\ninterface {ge(1)}\nospf cost 10\nreturn')
        elif n==12:
            l.action('人为制造 Hello 定时不一致','R1',f'system-view\ninterface {ge(0)}\nospf timer hello 5\nreturn',f'system-view\ninterface {ge(0)}\nundo ospf timer hello\nreturn')
        elif n==13:
            l.action('把 R1 到 R2 的接口放入错误区域','R1','system-view\nospf 1\narea 0.0.0.1\nundo network 10.255.1.1 0.0.0.0\nquit\narea 0.0.0.0\nnetwork 10.255.1.1 0.0.0.0\nreturn','system-view\nospf 1\narea 0.0.0.0\nundo network 10.255.1.1 0.0.0.0\nquit\narea 0.0.0.1\nnetwork 10.255.1.1 0.0.0.0\nreturn')
        elif n==14:
            l.action('只在 R4 取消 Area 2 的 Stub','R4','system-view\nospf 1\narea 0.0.0.2\nundo stub\nreturn','system-view\nospf 1\narea 0.0.0.2\nstub\nreturn')
        else:
            link_fault(l,'R2',ge(1),'关闭活动路径并记录收敛')
            l.exercise='使用连续探测对比链路切换。BFD 和双向重分发为设计故障变式，不能从台架断链接果推定 BFD 参数或 Tag 传播。'
        l.check('R1','ping -a 10.254.0.1 10.254.0.4','通告 Loopback 的端到端去回探测；可加 tracert 观察方向。')
        return l
    if n in (17,18,19,20):
        return bgp_lab({17:'peer',18:'policy',19:'filter',20:'fail'}[n])
    if n in (22,23,24,25,32):
        l=igp('isis','levels' if n==24 else 'v6' if n==32 else 'single',rr=n==25)
        if n==22:
            l.action('制造相邻接口无共同级别','R1',f'system-view\ninterface {ge(0)}\nisis circuit-level level-1\nreturn',f'system-view\ninterface {ge(0)}\nundo isis circuit-level\nreturn')
            l.exercise='若 L2-only 进程不接受 L1 接口命令，先切进程 level-1-2，再将该接口固定为 L1；回退时先恢复链路级别，再还原进程级别。也可直接关闭链路对照邻接。'
        elif n==23:
            l.action('调高主路径代价','R2',f'system-view\ninterface {ge(1)}\nisis cost 40\nreturn',f'system-view\ninterface {ge(1)}\nisis cost 10\nreturn')
        elif n==24: link_fault(l,'R2',ge(1),'断开连接骨干 L2 的唯一链路')
        elif n==25:
            link_fault(l,'R1',ge(0),'观察到 RR 的 IGP 备用路径')
            l.exercise='R1、R4 为客户，R2 为 RR。使用相同业务前缀检验反射后的下一跳。普通 IP 转发若过仅有 IGP 的 P，P 缺业务前缀会丢包：本课先验证控制面和 PE Loopback，实际业务承载用第 28 课标签或使用下层隧道。'
        else:
            l.action('移除主路径一端 IPv6 IS-IS，使 IPv6 可能改走备用','R1',f'system-view\ninterface {ge(0)}\nundo isis ipv6 enable 1\nreturn',f'system-view\ninterface {ge(0)}\nisis ipv6 enable 1\nreturn')
            l.exercise='IS-IS IPv6 选用支持 IPv6 wide metric 的镜像，验证 v4/v6 各自下一跳。若要比较单拓扑与多拓扑，查所用 VRP 版本并另开工程。'
        return l
    if n==26:return vrf_lite()
    if n in (27,28,29,30,48,49,50):
        l=igp(ldp=True,vpn=n!=27)
        if n in (30,49,50):
            l.action('删除省侧 GOV CE 的回程路由','CE4GOV',
                     'system-view\nundo ip route-static 10.1.1.0 255.255.255.0 172.16.4.1\nreturn',
                     'system-view\nip route-static 10.1.1.0 255.255.255.0 172.16.4.1\nreturn')
        if n==29:l.exercise='用八节点 VPN 验证两个 RT 的基础隔离。受控 DNS 泄漏采用本课导入矩阵模型，另查具体设备的逐前缀导入和防火墙实现后再配第三实例。'
        if n in (48,49,50):
            l.exercise='以八节点 L3VPN 作为毕业最小台架，产出各租户往返证据。新增备线路、外部出口与云安全区作为 HLD/LLD 扩展；本包未在真实 VRP 上实测毕业网络。'
        return l
    if n in (33,34,35):
        from advanced import sr_mpls, srv6_be
        return sr_mpls() if n == 33 else srv6_be(dual_path=n == 35)
    if n in (36,37):return fabric()
    if n==38:return evpn_vxlan()
    if n==41:return qos()
    if n==42:return multicast()
    l=router_pair(nat=n==16,ipv6=n==31,acl=n==43)
    if n==1:
        for cmd,meaning in [('display version','记录型号、版本和补丁，确定后续配置能力。'),('display interface GigabitEthernet0/0/1','记录物理状态、错误计数和采集时刻。'),('display ip interface brief','核对接口地址及协议状态。')]:l.check('R1',cmd,meaning)
    if n==3:
        l.add('R1','undo ip route-static 10.20.1.0 255.255.255.0 10.255.0.2','ip route-static 10.20.1.0 255.255.255.0 10.254.0.2')
        l.action('增加覆盖 APP 的 /32 指向空接口','R1','system-view\nip route-static 10.20.1.10 255.255.255.255 NULL0\nreturn','system-view\nundo ip route-static 10.20.1.10 255.255.255.255 NULL0\nreturn')
    elif n==4:
        l.add('R2','undo ip route-static 10.10.1.0 255.255.255.0 10.255.0.1','ip route-static 0.0.0.0 0.0.0.0 10.255.0.1')
        l.action('撤下 R1 到分支应用网的回程','R1','system-view\nundo ip route-static 10.20.1.0 255.255.255.0 10.255.0.2\nreturn','system-view\nip route-static 10.20.1.0 255.255.255.0 10.255.0.2\nreturn')
    elif n==5:
        l.action('撤回办公去往应用所需路由，从应用侧发包重现回程缺失','R1','system-view\nundo ip route-static 10.20.1.0 255.255.255.0 10.255.0.2\nreturn','system-view\nip route-static 10.20.1.0 255.255.255.0 10.255.0.2\nreturn')
    elif n==16:
        l.action('撤掉源 NAT 匹配规则','R1','system-view\nacl number 2100\nundo rule 5\nreturn','system-view\nacl number 2100\nrule 5 permit source 10.10.1.0 0.0.0.255\nreturn')
        l.exercise='从 PC1 发起新的探测，避免既有 NAT 会话影响对照；WAN 接口为隔离实验地址，代表模拟公网身份。'
    elif n==31:
        l.action('先移除 R2 服务 LAN 的 IPv6 地址','R2',f'system-view\ninterface {ge(1)}\nundo ipv6 address 2001:db8:20:1::1 64\nreturn',f'system-view\ninterface {ge(1)}\nipv6 address 2001:db8:20:1::1/64\nreturn')
    elif n==43:
        l.action('删除办公 HTTPS 放行规则，观察后续拒绝规则命中','R1','system-view\nacl number 3001\nundo rule 5\nreturn','system-view\nacl number 3001\nrule 5 permit tcp source 10.10.1.0 0.0.0.255 destination 10.20.1.10 0 destination-port eq 443\nreturn')
        l.exercise='APP 运行 HTTPS 测试服务，从 PC1 分别发 TCP 443 和其他端口。IPsec、状态防火墙与 AAA 用安全矩阵推演，需另选 USG 或支持相应特性的设备才能实做。'
    else:link_fault(l,'R2',ge(0),'关闭模拟广域链路，验证受影响范围')
    return l
