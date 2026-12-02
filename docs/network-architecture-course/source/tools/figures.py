"""Generate accessible, portable SVG teaching figures from the course facts."""
import math
from html import escape

TONE={'blue':'#2b6bd4','green':'#00815a','purple':'#724ac0','orange':'#b65012','red':'#c33744','gray':'#66758a'}
PATHS={
 'router':'M-10,-4H10 M-10,-4l4,-4 M-10,-4l4,4 M10,5H-10 M10,5l-4,-4 M10,5l-4,4',
 'switch':'M-13,-7H13V7H-13Z M-8,0h2 m4,0h2 m4,0h2 m4,0h2',
 'pc':'M-13,-9H13V5H-13Z M0,5v6 M-6,11H6',
 'server':'M-12,-10H12V10H-12Z M-12,-3H12 M-12,4H12 M6,-6h2 M6,1h2 M6,8h2',
 'cloud':'M-13,7C-19,4 -16,-5 -10,-5C-9,-14 5,-14 8,-6C18,-7 20,6 12,7Z',
 'firewall':'M0,-12L12,-8V0C12,6 6,10 0,12C-6,10 -12,6 -12,0V-8Z M-5,0l3,3l7,-7',
 'ap':'M-13,-4Q0,-16 13,-4 M-8,1Q0,-6 8,1 M-3,5Q0,2 3,5 M0,9h.1',
 'p':'M-13,0H13 M-13,0l5,-5 M-13,0l5,5 M13,0l-5,-5 M13,0l-5,5',
 'rr':'M-13,-6H13 M-9,-1H13 M-5,4H13 M-1,9H13',
 'pe':'M-13,-5H13 M-13,-5l5,-5 M-13,-5l5,5 M13,5H-13 M13,5l-5,-5 M13,5l-5,5',
 'ce':'M-11,-8H11V8H-11Z M-6,0H6 M6,0L2,-4 M6,0L2,4',
}

def svg(w,h,title,inside):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{escape(title,quote=True)}">
<title>{escape(title)}</title>
<style>text{{font-family:"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",system-ui,sans-serif;fill:#132642}}.title{{font-size:25px;font-weight:800}}.sub{{font-size:13px;fill:#546881}}.node{{font-size:15px;font-weight:800}}.role{{font-size:12px;fill:#425675}}.caption{{font-size:11px;fill:#405674}}.body{{font-size:17px}}.sequence{{font-family:monospace;font-weight:800;font-size:14px;fill:#fff}}</style>
<defs><pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#d9e4f3" stroke-opacity=".56"/></pattern>
<marker id="forward" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6Z" fill="#00815a"/></marker></defs>
<rect width="{w}" height="{h}" rx="24" fill="#f4f8fd"/>
<rect width="{w}" height="{h}" rx="24" fill="url(#grid)"/>
{inside}</svg>'''

def line(x,y,copy,cls='',anchor='start',extra=''):
    return f'<text x="{x}" y="{y}" class="{cls}" text-anchor="{anchor}" {extra}>{escape(str(copy))}</text>'

def visual_width(value):
    return sum(2 if ord(c)>255 and c not in '–—' else 1 for c in value)

def wrap(value, width):
    lines=[]; current=''
    for ch in value:
        if visual_width(current+ch)>width and current:
            # Preserve readable Latin identifiers where their full token fits on a line.
            head, sep, tail=current.rpartition(' ')
            if sep and head and all(ord(c)<256 for c in tail+ch) and len(tail)<width//2:
                lines.append(head);current=tail
            else:
                lines.append(current);current=''
        current+=ch
    if current: lines.append(current)
    return lines

def position(devices,links):
    ns=[d['name'] for d in devices]
    if 'PE2' in ns and 'PC1' in ns:
        if 'P2' in ns:
            return {'PC1':(88,182),'PE1':(270,182),'P1':(468,108),'P2':(468,268),'PE2':(666,182),'PC2':(852,182)},365
        return {'PC1':(89,136),'PE1':(279,136),'P1':(468,136),'PE2':(661,136),'PC2':(850,136)},246
    if 'PE2' in ns and len(ns)>4:
        return {'CE1GOV':(90,110),'CE1VIDEO':(90,310),'PE1':(240,210),'P1':(385,210),'P2':(540,210),'PE2':(695,210),'CE4GOV':(855,110),'CE4VIDEO':(855,310)},395
    if 'S3' in ns:
        return {'S1':(470,110),'S2':(710,263),'S3':(250,263),'PC1':(170,110),'PC3':(90,263)},370
    if 'R3' in ns and 'PC1' in ns:
        return {'PC1':(90,204),'LAN':(275,204),'R1':(500,106),'R2':(500,306),'R3':(815,204)},384
    if 'ACCESS' in ns:
        return {'OFFICE':(135,113),'GUEST':(135,285),'ACCESS':(465,196),'CORE':(785,196)},365
    if 'MGMT' in ns:
        return {'OFFICE':(130,108),'VIDEO':(130,235),'MGMT':(130,355),'R1':(725,235)},431
    if 'GOV' in ns and 'PE' in ns:
        return {'GOV':(155,110),'VIDEO':(155,273),'PE':(765,191)},355
    if 'SPINE1' in ns:
        return {'LEAF1':(130,115),'LEAF2':(130,305),'SPINE1':(805,115),'SPINE2':(805,305)},379
    if 'HOST1' in ns:
        return {'HOST1':(100,125),'LEAF1':(343,125),'LEAF2':(585,125),'HOST2':(830,125)},251
    if len(ns)==4 and len(links)==4:
        return dict(zip(ns,[(115,195),(450,110),(450,288),(815,195)])),372
    if 'BR1' in ns:
        return {'ISPA':(100,115),'BR1':(335,115),'BR2':(580,115),'ISPB':(825,115)},242
    return {n:(100+k*730/max(1,len(ns)-1),125) for k,n in enumerate(ns)},251

def topology(title,devices,links, note='实验链路与设备角色', fault=False, direction=False):
    pts,h=position(devices,links)
    w=940
    segment=[line(28,35,title,'title'),line(29,58,note,'sub')]
    visible=[l for l in links if l[0] in pts and l[2] in pts]
    for idx,(a,ai,b,bi,label,tone) in enumerate(visible):
        x,y=pts[a];u,v=pts[b]
        state='red' if fault and idx==len(visible)-1 else tone
        color=TONE[state]
        dx,dy=u-x,v-y; length=math.hypot(dx,dy) or 1
        start=36 if direction else 0;end=44 if direction else 0
        arrow=' marker-end="url(#forward)"' if direction and state=='green' else ''
        dash=' stroke-dasharray="8 6"' if state in ('gray','red') else ''
        segment.append(f'<line x1="{x+dx*start/length}" y1="{y+dy*start/length}" x2="{u-dx*end/length}" y2="{v-dy*end/length}" stroke="{color}" stroke-width="3"{dash}{arrow}/>')
        label_x,label_y=(x+u)/2,(y+v)/2-(36 if y==v else 10)
        if len(visible)==4 and not (x==u or y==v) and 'LEAF1' in pts:
            label_x=x+.32*dx if idx%2 else x+.65*dx
            label_y=y+(label_x-x)/dx*dy-10
        segment.append(line(label_x,label_y,'中断观察' if state=='red' else label,'caption','middle','paint-order="stroke" stroke="#f4f8fd" stroke-width="5"'))
    for d in devices:
        n=d['name']
        if n not in pts: continue
        x,y=pts[n]
        kind=d['kind']
        color=TONE['purple' if kind in ('rr','pe') else 'blue']
        segment.append(f'<rect x="{x-32}" y="{y-24}" width="64" height="48" rx="13" fill="#fff" stroke="{color}" stroke-width="2"/><path d="{PATHS.get(kind,PATHS["router"])}" transform="translate({x} {y})" fill="none" stroke="{color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')
        segment.append(line(x,y+44,n,'node','middle','paint-order="stroke" stroke="#f4f8fd" stroke-width="4"'))
        for i,s in enumerate(wrap(d['role'],25)):
            segment.append(line(x,y+62+i*16,s,'role','middle','paint-order="stroke" stroke="#f4f8fd" stroke-width="4"'))
    return svg(w,h,title,''.join(segment))

def steps(title, entries, note='控制面与数据面的关键观察点',tone='green'):
    cards=[]
    for index,(label,detail) in enumerate(entries,1):
        hdr=wrap(label,58)
        ds=wrap(detail,88)
        cards.append((index,hdr,ds,37+len(hdr)*22+len(ds)*21))
    height=85+sum(card[-1]+14 for card in cards)+7
    body=[line(28,37,title,'title'),line(28,60,note,'sub')]
    y=77
    for index,hdr,ds,length in cards:
        body.append(f'<rect x="27" y="{y}" width="886" height="{length}" rx="13" fill="#fff" stroke="#d2dff2"/><circle cx="52" cy="{y+27}" r="12" fill="{TONE[tone]}"/>')
        body.append(line(52,y+32,index,'sequence','middle'))
        for i,s in enumerate(hdr):body.append(line(76,y+31+i*22,s,'node'))
        for i,s in enumerate(ds):body.append(line(76,y+35+len(hdr)*22+i*21,s,'body'))
        if index < len(cards):
            body.append(f'<path d="M52 {y+length}v10m-4,-4l4,4l4,-4" fill="none" stroke="{TONE[tone]}" stroke-opacity=".72" stroke-width="1.7"/>')
        y+=length+14
    return svg(940,height,title,''.join(body))

def compare(title, options, choice):
    return steps(title,options+[('本课决策',choice)],'每种方案解决的约束与实施代价','purple')

def overview():
    w,h=820,475
    nodes=[('运营商 A','cloud',98,88),('互联网边界','firewall',290,88),('省级 PE','pe',496,88),('骨干 P','p',700,88),
           ('园区接入','switch',98,235),('双核心','router',290,235),('数据中心','server',496,235),('市级 PE','pe',700,235),
           ('无线 AP','ap',98,380),('办公终端','pc',290,380),('云平台','cloud',496,380),('县级 CE','ce',700,380),
           ('骨干 RR','rr',597,156)]
    edges=[(0,1,'purple'),(1,2,'blue'),(1,5,'blue'),(2,3,'blue'),(2,6,'green'),(2,5,'green'),(3,7,'blue'),(7,11,'green'),
           (4,5,'blue'),(8,4,'gray'),(9,5,'green'),(6,10,'blue'),(2,12,'purple'),(12,7,'purple')]
    b=[]
    for a,c,t in edges:
        u=nodes[a];v=nodes[c]
        dash=' stroke-dasharray="5 7"' if t in ('gray','purple') else ''
        b.append(f'<path d="M{u[2]} {u[3]} L{v[2]} {v[3]}" fill="none" stroke="{TONE[t]}" stroke-width="2.5"{dash}/>')
    for desc,kind,x,y in nodes:
        b.append(f'<rect x="{x-36}" y="{y-25}" width="72" height="50" rx="14" fill="#fff" stroke="#8eabd1"/><path d="{PATHS[kind]}" transform="translate({x} {y})" fill="none" stroke="#275da6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')
        b.append(line(x,y+43,desc,'node','middle','paint-order="stroke" stroke="#f4f8fd" stroke-width="5"'))
    return svg(w,h,'省市县园区与数据中心网络拓扑',''.join(b))

def packet(title, rows, notes):
    """Show header order, protocol boundaries and where fields are modified."""
    body=[line(28,38,title,'title'),line(29,62,'从左到右为线上的首部或字段顺序 · 视觉宽度不代表位数','sub')]
    for r,(label,parts) in enumerate(rows):
        y=87+105*r
        body.append(line(30,y+14,label,'node'))
        total=sum(weight for _,_,weight in parts)
        x=29
        for name,tone,weight in parts:
            width=882*weight/total
            color=TONE[tone]
            body.append(f'<rect x="{x}" y="{y+24}" width="{width-6}" height="48" rx="9" fill="{color}" fill-opacity=".11" stroke="{color}" stroke-width="1.6"/>')
            body.append(line(x+(width-6)/2,y+54,name,'node','middle'))
            x+=width
    y=92+105*len(rows)
    for i,entry in enumerate(wrap(notes,104)):
        body.append(line(29,y+i*21,entry,'role'))
    height=y+max(1,len(wrap(notes,104)))*21+10
    return svg(940,height,title,''.join(body))

PACKET_FIGURES={
  '03':('ARP 与路由转发的二层边界',[
      ('办公 LAN',[('PC → 网关 MAC','green',2),('IPv4 · APP · TTL 64','blue',3),('ICMP Echo · Seq 9','orange',2)]),
      ('骨干口',[('R1 → R2 MAC','green',2),('IPv4 · APP · TTL 63','blue',3),('ICMP Echo · Seq 9','orange',2)])],
      'IPv4 目标地址保持不变，TTL 由路由器递减。用 Echo 序号关联各跳，以同一报文观察二层重封装。'),
  '12':('OSPFv2 五报文的共同首部',[
      ('IPv4 · Protocol = 89',[('Version / Type','orange',2),('Packet Length','blue',2),('Router ID / Area ID','green',3),('Checksum / Auth','purple',3)]),
      ('Type 决定后续载荷',[('1 Hello','blue',2),('2 DD','blue',2),('3 LSR','purple',2),('4 LSU','orange',2),('5 LSAck','green',2)])],
      '先以 Router ID 和 Area ID 判断报文上下文，再根据 Type 展开相应字段。'),
  '17':('BGP OPEN 与 UPDATE',[
      ('TCP 179 · OPEN',[('16 B Marker','blue',2),('Length / Type','orange',2),('Version / AS / Hold','purple',3),('Router ID / 能力','green',3)]),
      ('TCP 179 · UPDATE',[('通用头','blue',2),('Withdrawn','red',2),('Path Attributes','orange',3),('NLRI','purple',3)])],
      '通用头 Type 1 为 OPEN、Type 2 为 UPDATE。长度用于分帧，TCP 段和 BGP 消息边界可不同。'),
  '27':('MPLS 单标签首部位宽',[
      ('32 bit Shim',[('Label · 20 bit','orange',6),('TC · 3','purple',2),('S · 1','green',2),('TTL · 8','blue',3)]),
      ('二层至业务负载',[('以太头 0x8847','blue',3),('活动标签 · S=1','orange',3),('IPv4 负载','green',4)])],
      '有多标签时只有最底部的标签 S=1。隐式空标签值 3 用在信令中，正常 PHP 时不发在线路上。'),
  '28':('L3VPN 标签栈的两次改变',[
      ('PE1 → P1',[('Ethernet','blue',2),('传输 16022 · S=0','orange',3),('VPN 24010 · S=1','purple',3),('客户 IPv4','green',2)]),
      ('P1 → P2',[('Ethernet','blue',2),('传输 16032 · S=0','orange',3),('VPN 24010 · S=1','purple',3),('客户 IPv4','green',2)]),
      ('P2 → PE2',[('Ethernet','blue',2),('VPN 24010 · S=1','purple',3),('客户 IPv4','green',2)])],
      '从左到右依次进入二层、标签栈顶及负载。两跳只改外标签，VPN 标签留到出站 PE。'),
  '31':('IPv6 NDP 的观察字段',[
      ('NS 寻找网关',[('IPv6 Hop Limit 255','blue',3),('ICMPv6 Type 135','orange',3),('Target IPv6','purple',2),('源 LLA','green',2)]),
      ('NA 广告邻接',[('IPv6 Hop Limit 255','blue',3),('ICMPv6 Type 136','orange',3),('Target IPv6','purple',2),('目标 LLA','green',2)])],
      'NDP 选项按条件出现。链接层地址使用 LLA 表示；IPv6 目的与 ICMPv6 Target 地址可以不同。'),
  '34':('SRv6 BE 单服务 SID 封装',[
      ('PE1 → P → PE2',[('Ethernet','blue',2),('外 IPv6 DA=End.DT4 SID','orange',4),('客户 IPv4 数据包','green',4)]),
      ('PE2 → 省级应用',[('新的 Ethernet','blue',3),('客户 IPv4（GOV 查表）','green',7)])],
      'P 查 IPv6 Locator。PE2 精确命中本地 SID，执行关联行为并把业务交给正确的路由表。'),
  '35':('SRH 三段推进与段列表',[
      ('入口',[('外 IPv6 DA=A','blue',2),('Type 4 · SL=2','orange',2),('List[0…2]=D,B,A','purple',3),('客户包','green',2)]),
      ('A 已执行，普通 P 转接',[('外 IPv6 DA=B','blue',2),('Type 4 · SL=1','orange',2),('List[0…2]=D,B,A','purple',3),('客户包','green',2)]),
      ('B 已执行',[('外 IPv6 DA=D','blue',2),('Type 4 · SL=0','orange',2),('List[0…2]=D,B,A','purple',3),('客户包','green',2)])],
      '标准完整 SRH 的段列表次序保持不变；活动 Endpoint 才改变 SL，普通 IPv6 转发只改变 Hop Limit 等。'),
  '38':('VXLAN 五层封装',[
      ('Leaf1 → IP Fabric → Leaf2',[('外以太','blue',2),('外 IP · VTEP','blue',3),('UDP 4789','orange',2),('VXLAN VNI','purple',3),('内以太帧','green',3)]),
      ('Leaf2 → 租户终端',[('内以太帧 · 按 BD 交付','green',1)])],
      '外层 IP、UDP 和 VXLAN 头不属于原租户帧。VNI 选定二层语境，Spine 只看外部转发表。'),
  '41':('DS 字段与队列映射',[
      ('IPv4 DS 字节',[('DSCP · 6 bit','orange',3),('ECN · 2 bit','purple',1)]),
      ('出口分类结果',[('EF 会议队列 · 受控优先','green',3),('默认流队列 · 剩余容量','blue',3)])],
      'DSCP 标记与设备内部队列映射分开配置。测包头时保持相同流量，测调度时须对链路施加争用。'),
}
