"""Build the offline course with no runtime network dependencies."""
import html
import json
import re
import shutil
from pathlib import Path

from figures import topology, steps, compare, overview, packet, PACKET_FIGURES
from labs import setup

ROOT=Path(__file__).resolve().parents[1]
CONTENT=ROOT/'content'
DIST=ROOT/'dist'
ASSETS=DIST/'assets'
LESSONS=DIST/'lessons'
PROJECTS=DIST/'projects'
FIGURES=ASSETS/'figures'

def e(s):
    return html.escape(str(s),quote=True)

def read(name):
    return (CONTENT/name).read_text(encoding='utf-8')

def output(path,s):
    path.write_text(s,encoding='utf-8')

def ujson(s):
    return json.dumps(s,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')

def sections(src):
    return [x.strip().splitlines() for x in re.split(r'^---\s*$',src,flags=re.M) if x.strip()]

def pair(s):
    a,b=s.split('|',1)
    return [a.strip(),b.strip()]

def load_data():
    titles=json.loads(read('blueprint.json'))
    projects=json.loads(read('projects.json'))
    refs=json.loads(read('references.json'))
    demos={}
    for rows in sections(read('demos.txt')):
        m=re.fullmatch(r'# (\d+) (.+)',rows[0])
        slug,title=m.groups()
        name,context=pair(title)
        variants=[]
        for group in '\n'.join(rows[1:]).split('\n!\n'):
            label,*entries=group.splitlines()
            variants.append({'label':label,'steps':[[c.strip() for c in line.split('|',2)] for line in entries]})
        assert all(len(step)==3 for variant in variants for step in variant['steps'])
        demos.setdefault(slug,[]).append({'title':name,'context':context,'variants':variants})
    course=[]
    for p in range(1,11):
        for rows in sections(read(f'p{p:02}.txt')):
            slug=rows[0][2:]
            opt_count=0
            while '|' in rows[2+opt_count]:
                opt_count+=1
            decision,simple,deep,fields,flow,fault,accept,quiz,case,variant=rows[2+opt_count:]
            row=titles[int(slug)-1]
            assert row[0]==slug and len(quiz.split('~'))>=3 and opt_count in (2,3)
            lab=setup(int(slug)).data()
            course.append(dict(id=slug,project=p,title=row[1],keywords=row[2],deliver=row[3],brief=rows[1],
                               options=[pair(x) for x in rows[2:2+opt_count]],decision=decision,simple=simple,deep=deep,
                               fields=fields,flow=flow.split('→'),fault=fault,accept=accept,quiz=[pair(x) for x in quiz.split('~')],
                               case=pair(case),variant=pair(variant),references=refs[slug]+refs['default'],demos=demos.get(slug,[]),lab=lab))
    assert [int(c['id']) for c in course]==list(range(1,51))
    return course,projects

def page(title,root,body,page_class=''):
    return f'''<!DOCTYPE html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="从网络工程师到网络架构师，50 节省市县组网、配置、排障与验收课程">
<meta name="theme-color" content="#10264a"><title>{e(title)}</title>
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{root}assets/style.css">
<script defer src="{root}assets/search-index.js"></script><script defer src="{root}assets/site.js"></script>
</head><body class="{page_class}" data-root="{root}">
<a class="skip" href="#main">跳到正文</a>
<header class="site-header"><div class="header-inner">
<a class="brand" href="{root}index.html"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 30 30"><path d="M6 8h18M6 23l9-15 9 15M6 8v15m18-15v15"/><circle cx="6" cy="8" r="3"/><circle cx="24" cy="8" r="3"/><circle cx="6" cy="23" r="3"/><circle cx="24" cy="23" r="3"/></svg></span><span>网络架构实战<small>NETWORK ARCHITECT LAB</small></span></a>
<nav aria-label="网站导航"><a href="{root}index.html#map">项目地图</a><a href="{root}index.html#index">知识索引</a></nav>
<button class="search-open" type="button" data-search-open><span aria-hidden="true">⌕</span><span>搜索课程</span><kbd>/</kbd></button>
</div></header>
{body}
<footer class="footer"><div>网络架构实战 · V2.1</div><div>省市县综合业务承载网 · V2.1</div><!-- netops-home --></footer>
<dialog id="search-dialog" aria-label="搜索课程"><div class="dialog-bar"><label for="search-input">全文搜索</label><button type="button" data-close>关闭</button></div><input id="search-input" type="search" placeholder="试试 OSPF、标签、故障或课程编号" autocomplete="off"><div id="search-results" aria-live="polite"></div></dialog>
<dialog id="figure-dialog" aria-label="技术图解放大"><div class="dialog-bar"><strong id="figure-title">技术图解</strong><button type="button" data-close>关闭</button></div><div class="zoom-box"><img id="zoom-img" alt=""></div></dialog>
</body></html>'''

def fig(root,name,title,caption):
    return f'''<figure class="teaching-figure"><a class="zoom-link" href="{root}assets/figures/{e(name)}.svg" data-zoom aria-label="放大：{e(title)}"><img src="{root}assets/figures/{e(name)}.svg" alt="{e(title)}" loading="lazy"></a><figcaption>{e(caption)} <span>点击放大</span></figcaption></figure>'''

def table(headers,rows):
    return '<div class="table-scroll" tabindex="0" role="region" aria-label="'+e('、'.join(headers))+'"><table><thead><tr>'+''.join(f'<th scope="col">{e(h)}</th>' for h in headers)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{e(c)}</td>' for c in row)+'</tr>' for row in rows)+'</tbody></table></div>'

def code(s):
    return f'<div class="code-wrap"><button class="copy" type="button" data-copy>复制</button><pre><code>{e(s)}</code></pre></div>'

def accordion(question,answer,label=''):
    return f'<details class="exercise"><summary>{e(label+" · " if label else "")}{e(question)}</summary><p>{e(answer)}</p></details>'

def lesson_link(c,root='../'):
    return f'{root}lessons/{c["id"]}.html'

def sidebar(chapters, current):
    result=[]
    for i,p in enumerate(chapters,1):
        items=p['lessons']
        active=any(c['id']==current for c in items)
        ls=''.join(f'<a {("aria-current=page " if c["id"]==current else "")}href="{lesson_link(c)}"><span>{c["id"]}</span>{e(c["title"])}</a>' for c in items)
        result.append(f'<details class="side-project" {"open" if active else ""}><summary><span>P{i:02}</span>{e(p["short"])}</summary>{ls}<a class="project-review" href="../projects/{i:02}.html">项目综合实验</a></details>')
    return '<aside class="sidebar"><details class="sidebar-outer" open><summary>课程目录</summary>' + ''.join(result)+'</details></aside>'

def source_links(refs):
    return '<ul class="source-links">'+''.join(f'<li><a href="{e(url)}" target="_blank" rel="noreferrer">{e(title)}</a></li>' for title,url in refs)+'</ul>'

NAV=[('task','目标与工单'),('design','方案比较'),('theory','原理与报文'),('walk','逐跳转发'),('demo','交互演示'),('lab','实验拓扑与配置'),('proof','验证与排障'),('accept','验收与总结'),('practice','练习与变式'),('refs','参考与关联')]

def ftitle(id,title):
    return f'<h2 id="{id}">{e(title)}</h2>'

def command_meaning(lab):
    descriptions=[
      ('interface','进入设备接口视图，关联上方连线与端口角色。'),
      ('ip address','为当前接口配置 IPv4 地址和掩码，直连路由由运行状态决定。'),
      ('ipv6','使能或配置 IPv6，核对本链路前缀与邻居解析。'),
      ('ip route-static','指定该目的前缀和下一跳；vpn-instance 指定私网路由表，NULL0 用于明确丢弃或起源。'),
      ('ospf','建立 OSPF 进程、指定 Router ID 或在接口控制网络类型、成本与时间。'),
      ('area','进入指定 OSPF 区域；区域 ID 必须与邻端一致。'),
      ('network','OSPF 中选择参与的接口；BGP 中须先有精确 RIB 前缀。'),
      ('isis','创建 IS-IS 进程或在接口绑定进程及地址族。'),
      ('network-entity','为 IS-IS 配置 NET，确保 System ID 唯一。'),
      ('is-level','限制进程运行级别；接口须与邻端具有共同级别。'),
      ('cost-style','使用宽度量编码，适配扩展可达性 TLV。'),
      ('bgp','进入本机 BGP AS 配置上下文。'),
      ('peer','在 BGP 配置会话、地址族、下一跳或明确应用策略。'),
      ('router-id','设置稳定的 32 位 BGP 标识。'),
      ('ipv4-family','进入指定 IPv4 BGP 或 VPN 实例地址族。'),
      ('route-distinguisher','扩展 VPN 路由标识，使重复客户前缀可区分。'),
      ('vpn-target','设置导入或导出 RT，决定哪些路线可进入实例。'),
      ('ip vpn-instance','创建或进入指定 VPN 路由实例。'),
      ('ip binding','将当前端口绑定实例。先绑定，之后配置接口地址。'),
      ('import-route','按当前进程或地址族引入指定来源；对照课程边界过滤。'),
      ('mpls','设置 LSR ID 或进入、使能 MPLS/LDP；先保证 IGP 可达。'),
      ('acl','进入对应 ACL 编号，创建流量或 NAT 匹配规则。'),
      ('rule','按序匹配源、目的或传输字段；结合应用方向解释动作。'),
      ('vlan','创建 VLAN；动态成员与运行状态靠后续验证。'),
      ('port','指定二层接入类型、PVID 或允许上联携带的 VLAN。'),
      ('stp','设置生成树模式、域、实例根角色或边缘端口。'),
      ('vrrp','创建虚拟路由器组、设置 VIP、角色优先级与上联跟踪。'),
      ('nat','在出向接口将 ACL 命中的源地址转为出口地址。'),
      ('dhcp','开启 DHCP 服务或选择基于接口地址的地址池。'),
      ('ip ip-prefix','创建路由前缀匹配项，长度必须与设计吻合。'),
      ('route-policy','创建路由策略节点，结合 if-match 与 apply 使用。'),
      ('if-match','在当前路由或流量策略中限定匹配条件。'),
      ('apply','给已匹配的路由设置相应属性。'),
      ('traffic','定义分类、行为、策略或将策略应用在接口方向。'),
      ('evpn-overlay','将 EVPN 设为 VXLAN 控制平面。'),
      ('bridge-domain','建立二层广播域或绑定子接口到该域。'),
      ('vxlan','把 VNI 绑定到桥域。'),
      ('evpn','建立桥域 EVPN 实例并配置 RD/RT。'),
      ('l2vpn-family','进入 BGP EVPN 地址族，启用特定邻居。'),
      ('encapsulation','按外部接入标签把帧匹配进子接口。'),
      ('source','绑定 NVE 的本地 VTEP 端点。'),
      ('vni','让 NVE 使用 BGP 学习该 VNI 的头端复制成员。'),
      ('commit','提交 VRP 候选配置。'),
      ('isis prefix-sid','在发布该 Loopback 的节点定义 Prefix-SID 索引。'),
      ('isis ipv6 cost','为当前 IPv6 拓扑的接口设置 IS-IS 路径成本。'),
      ('segment-routing global-block','定义本地 SRGB 范围。用下一跳 SRGB 对照线上标签。'),
      ('segment-routing mpls','在 IS-IS 启用 MPLS 段路由。'),
      ('segment-routing ipv6','进入 SRv6 配置，或在当前 IS-IS/BGP 上下文启用 Locator 与 BE。'),
      ('encapsulation source-address','选定外层 IPv6 源地址，使用稳定 Loopback。'),
      ('locator','定义 SID 所属的地址块。业务 SID 仍需要精确的本地转发表项。'),
      ('opcode','在 Locator 下定义显式 SID 对应的本地行为。'),
      ('multicast','在系统视图中启用组播路由能力。'),
      ('igmp','开启对应接口的 IPv4 组成员管理。')
    ]
    allcmd={line for d in lab['devices'] for line in d['lines']}
    return [(prefix+' …',meaning) for prefix,meaning in descriptions if any(line==prefix or line.startswith(prefix+' ') for line in allcmd)]

def lab_html(c):
    lab=c['lab']
    devs=lab['devices']
    configs=''.join(f'<details class="device-config"><summary>{e(d["name"])} · {e(d["role"])}</summary>{code(d["config"])}</details>' for d in devs if d['config'])
    dl=''.join(f'<li><strong>{e(d["name"])}</strong> · {e(d["role"])}</li>' for d in devs)
    links=table(['设备 A','接口 A','设备 B','接口 B','链路用途'], [x[:5] for x in lab['links']])
    command=table(['命令组','执行作用'],command_meaning(lab))
    return f'''{ftitle('lab','实验拓扑与设备配置')}
<div class="lab-meta"><span class="pill">参考配置</span><span class="pill expected">预期现象</span><p>{e(lab["profile"])}</p><p>{e(lab["deps"])}</p></div>
{fig('../',c['id']+'-topology','实验设备与链路', '蓝色连接承载，绿色连接用户或业务接入，紫色表示 BGP，灰色表示候选备路。实际方向参考逐跳图和端口表。')}
<h3>设备与连线</h3><ul class="role-list">{dl}</ul>{links}
<h3>接口与地址规划</h3>{table(['设备','接口','IPv4','IPv6','用途 / 依赖'],lab['ports'])}
<p>{e(lab['exercise'] or '从空白台架逐台配置。终端依照上表设地址与默认网关，首轮先测直连，再用本课探测及故障步骤记录往返。')}</p>
<h3>逐设备 VRP 配置</h3><p class="muted">从用户视图开始，按设备分别复制。手工按小段加载，检查命令接收情况。设备命令未经此交付环境的镜像运行验证。</p>
{configs}<h3>配置解读</h3>{command}'''

def lab_extension(n):
    entries={
      '34': [('srv6-linux.sh','Linux SRv6 · End.DT4 与 VRF 验证','sudo bash srv6-linux.sh be\nsudo bash srv6-linux.sh vrf-fault',
              'Linux 6.1+、iproute2 与内核 VRF/SRv6 能力。使用静态数据平面。两端 End.DT4 解封装并查 GOV 表 100；故障轮将同一业务 SID 改绑到空的表 200，预期正向失败，再恢复并复测。')],
      '35': [('srv6-linux.sh','Linux SRv6 · 双通道引流及回退','sudo bash srv6-linux.sh te\nsudo bash srv6-linux.sh fault',
              '教学拓扑有两条路径。BE 经 P1；显式全 SRH 经 P2 的 End SID，再到 PE2 的 End.DT4。fault 删除 P2 的 End，保留 IPv6 线路，再把正向引流退回 P1。回程固定为 BE。该脚本不部署 BGP SR Policy 控制面。')],
      '38': [('vxlan-linux.sh','Linux VXLAN · 同 VNI 与错 VNI','sudo bash vxlan-linux.sh\nsudo bash vxlan-linux.sh 10101',
              'Linux 与 iproute2，需支持 veth、bridge 和 VXLAN。四个 namespace 模拟两 VTEP 与两终端。第一轮同 VNI 测 Overlay；第二轮异 VNI 预期 Underlay 可达而 Overlay 失败。此台架采用静态远端 IP；EVPN 控制面用当课模型观察。')],
      '45': [('inspect-samples.py','Python 只读巡检样本解析','python inspect-samples.py',
              'Python 3.10+；在 assets/lab 目录执行，附 inventory.csv 和合成输出。预期 PE1 正常、PE2 解析失败、P1 超时。同一个批次保留失败项，避免计成零。')]
    }
    if n not in entries and n != '33':
        return ''
    return ''.join(f'<div class="callout"><h3>{e(title)}</h3><p>{e(desc)}</p><p><a href="../assets/lab/{e(file)}" download>查看或下载实验文件</a></p>{code(command)}</div>'
                   for file,title,command,desc in entries.get(n,[])) + segment_runbook(n)

def segment_runbook(n):
    if n not in ('33', '34', '35'):
        return ''
    name={'33':'SR-MPLS 标签逐跳验收','34':'SRv6 BE · GOV VPN 分层验收','35':'SRv6 双通道割接和回退'}[n]
    return f'<p><a href="../assets/lab/sr-lab-{n}.md" download>下载 {name} 手册</a></p>'

def demo_ui(demo,idx):
    return f'''<div class="demo" data-demo data-data="{e(ujson(demo))}" id="demo-{idx}">
<div class="demo-top"><div><span class="pill">教学模型</span><h3>{e(demo["title"])}</h3><p>{e(demo["context"])}</p></div><label>条件<select class="demo-variant" aria-label="切换演示条件"></select></label></div>
<div class="demo-track" aria-label="演示步骤"></div>
<div class="demo-state" aria-live="polite"><span>等待初始化</span></div>
<div class="demo-actions"><button type="button" data-demo-action="prev">上一步</button><button type="button" data-demo-action="next">下一步</button><button class="primary" type="button" data-demo-action="play">播放</button><button type="button" data-demo-action="pause">暂停</button><button type="button" data-demo-action="reset">重置</button><output></output></div>
<noscript>启用 JavaScript 后可以操作教学演示。本课逐跳图可独立阅读。</noscript></div>'''

def related(c,course):
    extras={3:[4,5,31],8:[7,10,20],11:[12,13,15],17:[18,25,37],18:[19,20,25],22:[23,24,32],25:[17,28,38],26:[28,29,43],27:[28,30,33],28:[26,27,30],30:[5,28,49],31:[3,32,34],34:[28,33,35],35:[32,34,48],37:[17,36,38],38:[28,37,39],43:[6,16,29],48:[28,47,49],50:[46,48,49]}
    n=int(c['id'])
    pick=extras.get(n,[max(1,n-1),min(50,n+1)])
    return ''.join(f'<a href="{lesson_link(course[k-1])}">{k:02} · {e(course[k-1]["title"])}</a>' for k in dict.fromkeys(pick) if k!=n)

def lesson_page(c,course,projects):
    p=projects[c['project']-1]
    number=int(c['id'])
    fault_blocks=''
    for desc,dev,inj,undo in c['lab']['actions']:
        fault_blocks+=f'<details class="device-config"><summary>{e(dev)} · {e(desc)}</summary><h4>注入</h4>{code(inj)}<h4>恢复</h4>{code(undo)}</details>'
    if c.get('captures'):
        captures='<div class="callout"><strong>Wireshark 报文练习</strong><p>文件由课程脚本生成，可检验字段与封装。时间戳为示意，样本来源为教学合成。</p><ul class="file-links">'+''.join(f'<li><a href="../assets/pcap/{e(filename)}" download>{e(label)}</a></li>' for filename,label in c['captures'])+'</ul></div>'
    else:
        captures=''
    nav=''.join(f'<a href="#{key}">{e(label)}</a>' for key,label in NAV if key!='demo' or c['demos'])
    one=''.join(f'<li>{e(x)}</li>' for x in c['flow'])
    opt=table(['候选方案','适用条件与取舍'],c['options'])
    exercises=''.join(accordion(q,a,'基础') for q,a in c['quiz'])
    exercises+=accordion(*c['case'],'场景分析')
    exercises+=accordion('搭建与本课任务相匹配的台架，如何提交实验结果？',c['accept']+' 对照“'+c['lab']['checks'][0][1]+'”记录第一处证据，再按实验步骤保存正常和恢复各一次。','实验任务')
    exercises+=accordion('注入本课故障，如何证明根因并关闭工单？',c['fault']+' 记录故障时的第一组异常字段、最小改动及相同条件下的回测。','故障排查')
    exercises+=accordion(*c['variant'],'变式设计')
    prev=f'<a href="{lesson_link(course[number-2])}"><small>上一课</small>{e(course[number-2]["title"])}</a>' if number>1 else '<a href="../index.html"><small>课程首页</small>查看学习地图</a>'
    nxt=f'<a href="{lesson_link(course[number])}"><small>下一课</small>{e(course[number]["title"])}</a>' if number<50 else '<a href="../projects/10.html"><small>综合实战</small>提交毕业项目</a>'
    includes='' if not c['demos'] else f'{ftitle("demo","交互演示")}'+''.join(demo_ui(d,i) for i,d in enumerate(c['demos'],1))
    inputs=table(['设备 / 角色','验证命令','预期字段与解释'],c['lab']['checks'])
    emergency='<p>在任何异常扩散前停止试验。恢复所操作接口或加载课前快照后，按相同源、目的与包长复测。</p>'
    advanced=lab_extension(c['id'])
    packet_figure=fig('../',c['id']+'-packet',PACKET_FIGURES[c['id']][0],
                      '蓝色标识 IP 或承载字段，橙色标识动作或关键字段，紫色标识控制属性和业务标识。') if c['id'] in PACKET_FIGURES else ''
    extra_figures=''.join(fig('../',c['id']+f'-mechanism-{i}',d['title'],
                          '以正常分支为基线。切换到故障或另一种条件，逐步检查同一个决策发生了什么变化。')
                          for i,d in enumerate(c['demos'],1))
    current = {
        1:'终端经单台园区路由器访问远端应用。先在源终端、广域两端和应用侧确认双向测试点。',
        2:'现网包含终端、接入和网关。本阶段主要变更端口归属、冗余链路与虚拟网关。',
        3:'总部与分支经三层链路互联。终端侧地址与中转链路地址分开记录，重点核对邻接、区域和回程。',
        4:'企业边界面向两家模拟运营商，上联由企业控制的 BGP 策略管理。第 16 课先用单出口观察 NAT。',
        5:'省核心、市汇聚与县接入之间有不同的线路与自治边界。骨干台架使用 Loopback 标识各级设备。',
        6:'剥离客户侧路由后，骨干只承担 PE 到 PE 的承载。隔离实验把两个同地址客户接入独立物理口。',
        7:'已有 IPv4 网络逐步加入 IPv6 底层。涉及标签和 SID 的示例分别在数据平面演示和抓包中展开。',
        8:'应用进入机架和云平台。先画清接入 Leaf、转接 Spine 与业务边界，避免把 Underlay 与 Overlay 当成同一个域。',
        9:'在终端到应用的通路上寻找队列、边界与采集点。先记录影响业务的出接口和时间，再做策略变更。',
       10:'用省、市、县逻辑目标代表生产规模，用 PE/P/CE 骨干台架完成可重复的毕业测试。'
    }[c['project']]
    return page(c['title']+' · 网络架构实战','../',f'''
<div class="lesson-layout">{sidebar(projects,c['id'])}
<main id="main" class="lesson">
<div class="breadcrumb"><a href="../index.html">课程首页</a><span>/</span><a href="../projects/{c['project']:02}.html">P{c['project']:02} {e(p["short"])}</a></div>
<header class="lesson-hero"><div class="lesson-meta"><span>第 {c['id']} 课</span><span>华为 VRP</span></div><h1>{e(c["title"])}</h1><p>{e(c["keywords"])}</p><button class="complete" type="button" data-complete="{c['id']}">标记完成</button></header>
<article class="lesson-content">
{ftitle('task','学习目标与业务工单')}<p class="lead">{e(c['brief'])}</p>
<ul><li>解释并应用 {e(c['keywords'])}。</li><li>完成 {e(c['deliver'])}，记录转发或设计过程的工程证据。</li></ul>
<h3>现网与设计约束</h3><p>{e(current)} <a href="#lab">查看实验拓扑与端口</a>。</p>
{ftitle('design','方案比较与技术选型')}
{opt}<div class="callout"><strong>本课选型</strong><p>{e(c['decision'])}</p></div>
{fig('../',c['id']+'-options','候选方案及选型图','从业务约束出发比较方案，改变关键条件时重新选择。')}
{ftitle('theory','原理与关键报文')}
<div class="theory-card"><span class="pill">通俗易懂版</span><p>{e(c['simple'])}</p></div>
<div class="theory-card hard"><span class="pill">硬核理论版</span><p>{e(c['deep'])}</p></div>
<h3>报文与关键字段</h3><p>{e(c['fields'])}</p>{packet_figure}{captures}
{ftitle('walk','逐跳转发与证据')}
{fig('../',c['id']+'-walk','本课逐跳时序','每个节点展示一个可核对的决策或观察点，读完尝试从业务源复述。')}
<ol>{one}</ol>{extra_figures}{includes}
{lab_html(c)}{advanced}
{ftitle('proof','验证命令与故障排查')}<div class="callout"><strong>预期现象</strong><p>下表给出核对字段和正常条件。请记录自己的设备输出、版本、采集时间和测试条件。</p></div>
{inputs}{fig('../',c['id']+'-proof','关键证据与验收图','先查直接相关的表和计数，再用业务探测确认效果。')}
<h3>故障注入与恢复</h3><p>{e(c['fault'])}</p>{fault_blocks}{emergency}
{ftitle('accept','项目验收与知识总结')}<div class="callout success"><strong>验收标准</strong><p>{e(c['accept'])}</p></div>
<p>本课形成的交付物是{e(c['deliver'])}。保存工单、候选方案、选择依据、上线步骤、测试证据及局限，后续可复用为案例与答辩素材。</p>
{ftitle('practice','练习、解析与场景变式')}{exercises}
{ftitle('refs','参考资料与关联课程')}{source_links(c['references'])}
<div class="related">{related(c,course)}</div>
<div class="lesson-pager">{prev}{nxt}</div></article></main>
<aside class="lesson-toc"><div>本课导航</div><nav aria-label="本课导航">{nav}</nav><a class="pro-link" href="../projects/{c['project']:02}.html">项目综合实验</a></aside></div>
''','lesson-page')

def project_page(p,i):
    items=''.join(f'<li><a href="{lesson_link(c)}"><span class="lesson-number">{c["id"]}</span><div>{e(c["title"])}<small>{e(c["deliver"])}</small></div><span class="read-tag" data-done="{c["id"]}"></span></a></li>' for c in p['lessons'])
    first=lesson_link(p['lessons'][0])
    workbook='<p><a href="../assets/workbooks/evidence-template.md" download>下载实验与验收记录模板</a></p>'
    if i==10:
        workbook+='<p><a href="../assets/workbooks/graduation-kit.md" download>下载毕业项目任务书与盲测卡</a></p>'
    body=f'''<main id="main" class="project-main">
<div class="breadcrumb"><a href="../index.html">课程首页</a><span>/</span><a href="../index.html#map">项目地图</a></div>
<header class="project-hero"><div class="lesson-meta"><span>P{i:02} · 项目综合实验</span><span>5 节课</span></div><h1>{e(p["title"])}</h1><p>{e(p["question"])}</p><a class="primary button" href="{first}">进入本项目第一课</a></header>
<section><h2>课程与交付物</h2><ul class="lesson-list">{items}</ul></section>
<section class="capstone"><h2>综合实验</h2><p>{e(p["capstone"])}</p><h3>验收标准</h3><p>{e(p['pass'])}</p><h3>提交材料</h3><p>{e(p["deliver"])}。附存档版本、地址与链路设计、故障恢复表，区分预期与实测结果。</p>{workbook}</section>
<p><a href="../index.html#map">返回项目地图</a></p></main>'''
    return page(p['title']+' · 项目综合实验','../',body,'project-page')

TOPICS={
 'ARP / NDP':[3,31],'VLSM / DHCP':[2,6],'STP / MSTP':[7,10],'VRRP':[8,10],
 'OSPF / SPF':[11,12,13,14,15],'IS-IS':[22,23,24,25,32],'BGP / RR':[17,18,19,20,25,37],
 'VRF / RD / RT':[26,28,29,30],'LDP / MPLS':[27,28,30,33],'IPv6':[31,32,34,35],
 'SR-MPLS / SRv6':[33,34,35],'Spine-Leaf / ECMP':[36,37],'EVPN / VXLAN':[38],
 'VPC / DCI':[39,40],'QoS / 组播':[41,42],'安全 / 运维':[43,44,45],'HLD / LLD / MOP':[46,47,48,49,50]
}

def home(course,projects,demo_count,figure_count):
    cards=[]
    for i,p in enumerate(projects,1):
        first,last=p['lessons'][0]['id'],p['lessons'][-1]['id']
        rows=''.join(f'<li><a href="{lesson_link(c,"")}"><span class="lesson-number">{c["id"]}</span><span>{e(c["title"])}</span><span class="read-tag" data-done="{c["id"]}"></span></a></li>' for c in p['lessons'])
        cards.append(f'''<div class="project-card"><div class="project-card-top"><span class="project-number">P{i:02}</span><span>{first}–{last} 课</span></div><h3><a href="projects/{i:02}.html">{e(p["title"])}</a></h3><p>{e(p["question"])}</p><ul>{rows}</ul><a class="capstone-link" href="projects/{i:02}.html#main">项目综合实验</a></div>''')
    index=''.join(f'''<div class="topic"><h3>{e(topic)}</h3><div>{''.join(f'<a href="lessons/{n:02}.html">{n:02}</a>' for n in order)}</div></div>''' for topic,order in TOPICS.items())
    intro=fig('','architecture','省市县综合网络拓扑','实线承载业务或链路，虚线紫色为 BGP 控制平面关系。RR 提供路由反射，实际转发依赖下一跳。')
    return page('从网络工程师到网络架构师','',f'''<main id="main">
<section class="hero"><div class="hero-inner"><div class="hero-content"><div class="hero-label"><span></span> 华为 VRP · 省市县组网实战</div><h1>从网络工程师<br>到<span>网络架构师</span></h1><p>从一张现网图出发，逐步建成覆盖园区、广域骨干、数据中心和云的省域网络。每课完成一次设计、配置、排障或验收。</p><div class="hero-actions"><a class="button primary" href="lessons/01.html">开始第一课</a><a class="button secondary" href="#map">浏览项目地图</a></div></div>
<div class="hero-network" aria-label="从园区到云平台的网络连接示意">
<svg viewBox="0 0 490 325" role="img" aria-label="园区、广域骨干、数据中心和云平台">
<defs><pattern id="dot" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#729bd4" opacity=".28"/></pattern><linearGradient id="edge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#68d9f1"/><stop offset="1" stop-color="#9375f8"/></linearGradient></defs>
<rect width="490" height="325" rx="18" fill="#102c56"/><rect width="490" height="325" rx="18" fill="url(#dot)"/>
<path d="M245 154L103 77M245 154l142-77m-142 77L103 246m142-92l142 92m-284-169v169m284-169v169" fill="none" stroke="url(#edge)" stroke-width="2" opacity=".68"/><circle cx="245" cy="154" r="54" fill="none" stroke="#73b5fc" opacity=".22"/><circle cx="245" cy="154" r="67" fill="none" stroke="#73b5fc" opacity=".16"/><circle cx="245" cy="154" r="44" fill="#2462bc" stroke="#8bc7ff" stroke-width="1.5"/>
<g fill="#173a66" stroke="#629ade"><rect x="63" y="49" width="80" height="56" rx="13"/><rect x="347" y="49" width="80" height="56" rx="13"/><rect x="63" y="218" width="80" height="56" rx="13"/><rect x="347" y="218" width="80" height="56" rx="13"/></g>
<g text-anchor="middle" fill="#e6f4ff" font-size="14" font-weight="650"><text x="245" y="160">省级骨干</text><text x="103" y="82">园区接入</text><text x="387" y="82">互联网</text><text x="103" y="251">县级站点</text><text x="387" y="251">数据中心</text></g>
<g fill="#78f6cb"><circle cx="165" cy="110" r="4"/><circle cx="313" cy="198" r="4"/><circle cx="103" cy="160" r="4"/></g></svg>
</div></div></section>
<div class="home-wrap">
<section class="metrics" aria-label="课程规模"><div><strong>10</strong><span>建设项目</span></div><div><strong>50</strong><span>实战课时</span></div><div><strong>{figure_count}</strong><span>技术图解</span></div><div><strong>{demo_count}</strong><span>交互演示</span></div></section>
<section class="progress-panel"><div><h2>学习进度</h2><p><span data-progress-count>0</span> / 50 节已完成</p></div><progress max="50" value="0" data-progress aria-label="课程完成进度"></progress><a class="button" id="continue" href="lessons/01.html">继续学习</a></section>
<section id="map" class="home-section"><div class="section-label"><span>学习路径</span><h2>10 大项目学习地图</h2><p>按路线建网，也可以直接进入任一技术专题。</p></div><div class="project-grid">{''.join(cards)}</div></section>
<section id="topology" class="home-section overview-section"><div class="section-label"><span>参考架构</span><h2>省市县网络拓扑总览</h2><p>园区与县站通过承载边界接入，数据中心和云接入形成应用侧边界。互联网出口和防火墙负责对外访问。</p></div>{intro}</section>
<section id="index" class="home-section"><div class="section-label"><span>技术索引</span><h2>按知识点跳转</h2><p>点击课号直达讲解、实验和答案。</p></div><div class="topic-grid">{index}</div></section>
<section class="home-section rounds"><h2>三轮学习</h2><div><article><h3>建网与验证</h3><p>按项目建立基线，复述逐跳路径并动手配置。</p></article><article><h3>变式与补弱</h3><p>改动规模、成本或链路条件，再审视原选型与验收。</p></article><article><h3>独立设计与排障</h3><p>限时完成毕业网络的需求、设计、实施和盲测。</p></article></div></section>
</div></main>''','home-page')

def build():
    for directory in (ASSETS,LESSONS,PROJECTS,FIGURES):
        directory.mkdir(parents=True,exist_ok=True)
    for f in (ROOT/'frontend').iterdir():
        if f.is_file(): shutil.copy2(f,ASSETS/f.name)
    course,projects=load_data()
    import packets
    captures=packets.build(ASSETS/'pcap')
    shutil.copytree(CONTENT/'lab-assets',ASSETS/'lab',dirs_exist_ok=True)
    shutil.copytree(CONTENT/'workbooks',ASSETS/'workbooks',dirs_exist_ok=True)
    fcount=0
    for i,p in enumerate(projects):
        p['lessons']=course[i*5:(i+1)*5]
    output(FIGURES/'architecture.svg',overview())
    for c in course:
        n=c['id']
        lab=c['lab']
        c['captures']=captures.get(n,[])
        output(FIGURES/f'{n}-topology.svg',topology('实验拓扑 · '+n,lab['devices'],lab['links']))
        output(FIGURES/f'{n}-options.svg',compare('候选方案与取舍 · '+n,c['options'],c['decision']))
        output(FIGURES/f'{n}-walk.svg',steps('逐跳转发 · '+n,[(stage.split(' ',1)[0],stage) for stage in c['flow']],'处理顺序 · 图中字段和设备按当课工单定义'))
        output(FIGURES/f'{n}-proof.svg',steps('关键证据与验收 · '+n,
               [(f'{dev} · {cmd}',note) for dev,cmd,note in lab['checks'][:3]]+[('验收证据',c['accept'])],'示例命令与预期观察位置','orange'))
        for i,demo in enumerate(c['demos'],1):
            state=[(actor+' · '+label,detail) for actor,label,detail in demo['variants'][0]['steps']]
            output(FIGURES/f'{n}-mechanism-{i}.svg',steps(demo['title'],state,demo['context'],'purple'))
        if n in PACKET_FIGURES:
            output(FIGURES/f'{n}-packet.svg',packet(*PACKET_FIGURES[n]))
        fcount+=4+len(c['demos'])+(n in PACKET_FIGURES)
        output(LESSONS/f'{n}.html',lesson_page(c,course,projects))
    for i,p in enumerate(projects,1):
        output(PROJECTS/f'{i:02}.html',project_page(p,i))
    ds=sum(len(c['demos']) for c in course)
    output(DIST/'index.html',home(course,projects,ds,fcount))
    search=[]
    for c in course:
        idx={k:c[k] for k in ('id','title','keywords','project','brief')}
        idx['full']=' '.join(str(c[k]) for k in c if k not in ('id','title','keywords','project','brief'))
        search.append(idx)
    output(ASSETS/'search-index.js','/* global window */\nwindow.COURSE_SEARCH = '+ujson(search)+';\n')
    print(f'{len(projects)} projects / {len(course)} lessons / {fcount} figures + overview / {ds} interactions / {sum(len(v) for v in captures.values())} sample files')
    return course,projects

if __name__=='__main__':
    build()
