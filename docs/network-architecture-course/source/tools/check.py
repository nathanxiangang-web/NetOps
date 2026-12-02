"""Check all rendered course pages, asset relationships, lab manifests and PCAP structures."""
import re
import struct
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET
from ipaddress import ip_interface, IPv4Address, IPv6Address

from build import DIST, load_data
from packets import checksum

class Document(HTMLParser):
    def __init__(self,path):
        super().__init__(convert_charrefs=True)
        self.ids=[]
        self.targets=[]
        self.details=0
        self.figures=0
        self.mains=0
        self.codes=0
        self.feed(path.read_text(encoding='utf-8'))
    def handle_starttag(self,tag,attributes):
        attrs=dict(attributes)
        if 'id' in attrs: self.ids.append(attrs['id'])
        if tag=='details' and attrs.get('class')=='exercise': self.details+=1
        if tag=='button' and 'data-copy' in attrs: self.codes+=1
        if tag=='figure': self.figures+=1
        if tag=='main': self.mains+=1
        for prop in ('href','src'):
            if attrs.get(prop): self.targets.append(attrs[prop])

def frames(p):
    data=p.read_bytes()
    assert struct.unpack_from('<IHHIIII',data)==(0xa1b2c3d4,2,4,0,0,65535,1),p
    offset=24
    result=[]
    while offset<len(data):
        _,_,size,wire=struct.unpack_from('<IIII',data,offset)
        assert size==wire and size>=60,p
        start=offset+16
        offset=start+size
        result.append(data[start:offset])
    assert offset==len(data),p
    return result

def check_samples():
    folder=DIST/'assets/pcap'
    a=frames(folder/'arp-ipv4-hops.pcap')
    assert len(a)==5
    assert [x[20:22] for x in a[:2]]==[b'\x00\x01',b'\x00\x02']
    assert [x[22] for x in a[2:]]==[64,63,62]
    assert [IPv4Address(x[30:34]) for x in a[2:]]==[IPv4Address('10.20.1.10')]*3
    assert len({x[:6] for x in a[2:]})==3
    assert all(checksum(x[14:34])==0 for x in a[2:])
    labels=frames(folder/'mpls-l3vpn-labels.pcap')
    for frame,values in zip(labels,[[16022,24010],[16032,24010],[24010]]):
        assert frame[12:14]==b'\x88\x47'
        for i,label in enumerate(values):
            word=struct.unpack_from('!I',frame,14+4*i)[0]
            assert label==word>>12 and ((word>>8)&1)==(i==len(values)-1)
    n=frames(folder/'ndp-gateway.pcap')
    assert [x[54] for x in n]==[135,136] and all(x[21]==255 for x in n)
    for x in n:
        size=int.from_bytes(x[18:20],'big')
        pseudo=x[22:54]+struct.pack('!I3xB',size,58)
        assert checksum(pseudo+x[54:54+size])==0
    b=frames(folder/'srv6-be-dt4.pcap')
    assert b[0][20]==4 and b[1][20]==4 and b[0][38:54]==b[1][38:54]
    s=frames(folder/'srv6-srh-steps.pcap')
    assert [x[57] for x in s]==[2,1,1,0]
    assert [x[21] for x in s]==[64,63,62,61]
    for x in s:
        assert x[55:57]==b'\x06\x04' and x[58]==2
        active=x[57]
        assert x[38:54]==x[62+active*16:78+active*16]
    m=frames(folder/'sr-mpls-srgb-swap.pcap')
    assert [x[12:14] for x in m]==[b'\x88\x47',b'\x88\x47',b'\x08\x00']
    assert [struct.unpack_from('!I',x,14)[0]>>12 for x in m[:2]]==[16040,17040]
    assert m[2][22]==61 and IPv4Address(m[2][30:34])==IPv4Address('10.254.0.4')
    dual=frames(folder/'srv6-dual-path.pcap')
    assert [x[20] for x in dual]==[4,4,43,43] and [x[57] for x in dual[2:]]==[1,0]
    assert [IPv6Address(x[38:54]) for x in dual[2:]]==[IPv6Address('2001:db8:100:4::a'),IPv6Address('2001:db8:100:2::80')]
    assert dual[0][:6]!=dual[2][:6] and dual[1][6:12]!=dual[3][6:12]
    x=frames(folder/'vxlan-vni10100.pcap')
    assert struct.unpack_from('!H',x[1],36)[0]==4789
    assert int.from_bytes(x[1][46:49],'big')==10100
    assert x[1][50:50+len(x[0])].rstrip(b'\0')==x[0].rstrip(b'\0')

def check_labs(lessons):
    for c in lessons:
        lab=c['lab']
        ports={(d,i):(v4,v6) for d,i,v4,v6,_ in lab['ports']}
        assert len(ports)==len(lab['ports']),c['id']
        for a,ai,b,bi,_,_ in lab['links']:
            assert (a,ai) in ports and (b,bi) in ports, (c['id'],a,ai,b,bi)
            for x,y in zip(ports[(a,ai)],ports[(b,bi)]):
                if '/' in x and '/' in y:
                    aa=ip_interface(x)
                    bb=ip_interface(y)
                    assert aa.network==bb.network and aa.ip!=bb.ip, (c['id'],x,y)
        assert lab['actions'] and lab['checks'],c['id']
        for device in lab['devices']:
            if device['config']:
                assert device['lines'][0]=='system-view' and device['config'].endswith('\nreturn'),device
        assert len(c['quiz'])>=3 and len(c['case'])==2 and len(c['variant'])==2

def main():
    lessons,projects=load_data()
    docs={p.resolve():Document(p) for p in DIST.rglob('*.html')}
    assert len(docs)==61 and len(projects)==10
    total_figures=0
    for path,doc in docs.items():
        assert doc.mains==1,path
        assert all(n==1 for n in Counter(doc.ids).values()),path
        if path.parent.name=='lessons':
            c=lessons[int(path.stem)-1]
            assert {'task','design','theory','walk','lab','proof','accept','practice','refs'}<=set(doc.ids),path
            assert doc.details>=7 and doc.figures>=4 and doc.codes>=3,path
            assert len([i for i in doc.ids if i.startswith('demo-')])==len(c['demos']),path
            total_figures+=doc.figures
        for target in doc.targets:
            u=urlsplit(target)
            if u.scheme or u.netloc: continue
            dest=(path.parent/unquote(u.path)).resolve() if u.path else path
            assert dest.is_file(),(path,target)
            if dest.suffix=='.html' and u.fragment:
                assert unquote(u.fragment) in docs[dest].ids,(path,target)
    figures=list((DIST/'assets/figures').glob('*.svg'))
    assert len(figures)==total_figures+1
    for path in figures:
        el=ET.parse(path).getroot()
        assert el.get('viewBox') and el.get('aria-label'),path
    assert sum(len(c['demos']) for c in lessons)==24
    check_labs(lessons)
    for i in (33,34,35):
        lab=lessons[i-1]['lab']
        picture=(DIST/f'assets/figures/{i}-topology.svg').read_text(encoding='utf-8')
        assert all('>'+d['name']+'<' in picture for d in lab['devices']),i
        assert all(d['lines'][-1]=='commit' for d in lab['devices'] if d['config']),i
    check_samples()
    caps=len(list((DIST/'assets/pcap').glob('*.pcap')))
    print(f'PASS · {len(docs)} pages, {total_figures} lesson figures, 24 models, 50 lab manifests, {caps} distinct PCAP fixtures')

if __name__=='__main__':
    main()
