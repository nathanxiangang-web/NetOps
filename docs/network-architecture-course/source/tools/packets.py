"""Build deterministic Ethernet PCAP samples for Wireshark exercises."""
from ipaddress import IPv4Address, IPv6Address
from pathlib import Path
from struct import pack

MAC_PC=bytes.fromhex('020000000010')
MAC_R1=bytes.fromhex('020000000011')
MAC_R2=bytes.fromhex('020000000022')
MAC_P=bytes.fromhex('020000000033')
MAC_P2=bytes.fromhex('020000000034')
MAC_APP=bytes.fromhex('020000000044')

def eth(source,destination,protocol,payload):
    return destination+source+pack('!H',protocol)+payload

def checksum(data):
    if len(data)%2: data+=b'\0'
    n=sum((data[i]<<8)+data[i+1] for i in range(0,len(data),2))
    while n>>16: n=(n&0xffff)+(n>>16)
    return (~n)&0xffff

def icmp(message_type,body):
    data=pack('!BBH',message_type,0,0)+body
    return data[:2]+pack('!H',checksum(data))+data[4:]

def v4(src,dst,proto,payload,ttl=64):
    header=pack('!BBHHHBBH4s4s',0x45,0,20+len(payload),0x3141,0x4000,ttl,proto,0,IPv4Address(src).packed,IPv4Address(dst).packed)
    return header[:10]+pack('!H',checksum(header))+header[12:]+payload

def v6(src,dst,proto,payload,hop=64):
    return pack('!IHBB16s16s',0x60000000,len(payload),proto,hop,IPv6Address(src).packed,IPv6Address(dst).packed)+payload

def arp(op,source,spa,dest,tpa):
    return pack('!HHBBH6s4s6s4s',1,0x0800,6,4,op,source,IPv4Address(spa).packed,dest,IPv4Address(tpa).packed)

def icmpv6(src,dst,ty,body):
    message=pack('!BBH',ty,0,0)+body
    pseudo=IPv6Address(src).packed+IPv6Address(dst).packed+pack('!I3xB',len(message),58)
    return v6(src,dst,58,message[:2]+pack('!H',checksum(pseudo+message))+message[4:],255)

def labels(*entries):
    return b''.join(pack('!I',value<<12 | (int(i==len(entries)-1)<<8) | (62-i)) for i,value in enumerate(entries))

def sample(folder,name,frames):
    p=folder/name
    data=bytearray(pack('<IHHIIII',0xa1b2c3d4,2,4,0,0,65535,1))
    for idx,frame in enumerate(frames):
        frame=frame.ljust(60,b'\0')
        data.extend(pack('<IIII',1733011200,50000*idx,len(frame),len(frame)))
        data.extend(frame)
    p.write_bytes(data)

def build(folder:Path):
    folder.mkdir(parents=True,exist_ok=True)
    ic=icmp(8,pack('!HH',0x8800,9)+b'Network Architect Lab')
    fw=v4('10.10.1.10','10.20.1.10',1,ic)
    sample(folder,'arp-ipv4-hops.pcap',[
        eth(MAC_PC,b'\xff'*6,0x0806,arp(1,MAC_PC,'10.10.1.10',b'\0'*6,'10.10.1.1')),
        eth(MAC_R1,MAC_PC,0x0806,arp(2,MAC_R1,'10.10.1.1',MAC_PC,'10.10.1.10')),
        eth(MAC_PC,MAC_R1,0x0800,fw),
        eth(MAC_R1,MAC_R2,0x0800,v4('10.10.1.10','10.20.1.10',1,ic,63)),
        eth(MAC_R2,MAC_APP,0x0800,v4('10.10.1.10','10.20.1.10',1,ic,62))])
    sample(folder,'mpls-l3vpn-labels.pcap',[
        eth(MAC_R1,MAC_P,0x8847,labels(16022,24010)+fw),
        eth(MAC_P,MAC_R2,0x8847,labels(16032,24010)+fw),
        eth(MAC_R2,MAC_APP,0x8847,labels(24010)+fw),
        eth(MAC_APP,MAC_PC,0x0800,fw)])
    a,b,group='2001:db8:10:1::10','2001:db8:10:1::1','ff02::1:ff00:1'
    target=IPv6Address(b).packed
    sample(folder,'ndp-gateway.pcap',[
        eth(MAC_PC,bytes.fromhex('3333ff000001'),0x86dd,icmpv6(a,group,135,b'\0'*4+target+b'\x01\x01'+MAC_PC)),
        eth(MAC_R1,MAC_PC,0x86dd,icmpv6(b,a,136,pack('!I',0xe0000000)+target+b'\x02\x01'+MAC_R1))])
    mpls_payload=v4('10.254.0.1','10.254.0.4',1,ic)
    sample(folder,'sr-mpls-srgb-swap.pcap',[
        eth(MAC_R1,MAC_P,0x8847,pack('!I',(16040<<12)|0x100|63)+mpls_payload),
        eth(MAC_P,MAC_P2,0x8847,pack('!I',(17040<<12)|0x100|62)+mpls_payload),
        eth(MAC_P2,MAC_R2,0x0800,v4('10.254.0.1','10.254.0.4',1,ic,61))])
    src='2001:db8:ff::1'; d='2001:db8:100:2::80'
    customer=v4('10.1.1.2','10.1.4.2',1,ic)
    sample(folder,'srv6-be-dt4.pcap',[eth(MAC_R1,MAC_P,0x86dd,v6(src,d,4,customer)),
        eth(MAC_P,MAC_R2,0x86dd,v6(src,d,4,customer,63)),
        eth(MAC_R2,MAC_APP,0x0800,v4('10.1.1.2','10.1.4.2',1,ic,63))])
    via='2001:db8:100:4::a'
    two_segments=IPv6Address(d).packed+IPv6Address(via).packed
    def full_srh(sl):
        return pack('!BBBBBBH',4,4,4,sl,1,0,0)+two_segments
    sample(folder,'srv6-dual-path.pcap',[
        eth(MAC_R1,MAC_P,0x86dd,v6(src,d,4,customer)),
        eth(MAC_P,MAC_R2,0x86dd,v6(src,d,4,customer,63)),
        eth(MAC_R1,MAC_P2,0x86dd,v6(src,via,43,full_srh(1)+customer)),
        eth(MAC_P2,MAC_R2,0x86dd,v6(src,d,43,full_srh(0)+customer,63))])
    a,b='2001:db8:100:a::1','2001:db8:100:b::1'
    segment_list=b''.join(IPv6Address(addr).packed for addr in [d,b,a])
    def srh(sl):
        return pack('!BBBBBBH',4,6,4,sl,2,0,0)+segment_list
    sample(folder,'srv6-srh-steps.pcap',[
        eth(MAC_R1,MAC_P,0x86dd,v6(src,a,43,srh(2)+fw,64)),
        eth(MAC_P,MAC_R2,0x86dd,v6(src,b,43,srh(1)+fw,63)),
        eth(MAC_R2,MAC_P,0x86dd,v6(src,b,43,srh(1)+fw,62)),
        eth(MAC_P,MAC_APP,0x86dd,v6(src,d,43,srh(0)+fw,61))])
    inner=eth(MAC_PC,MAC_APP,0x0800,fw)
    raw=pack('!II',0x08000000,10100<<8)+inner
    datagram=pack('!HHHH',55000,4789,len(raw)+8,0)+raw
    sample(folder,'vxlan-vni10100.pcap',[
        inner,eth(MAC_R1,MAC_R2,0x0800,v4('10.254.8.1','10.254.8.2',17,datagram)),inner])
    return {
      '03':[('arp-ipv4-hops.pcap','ARP 与三处 IPv4 抓包点 · 比较 MAC 和 TTL')],
      '27':[('mpls-l3vpn-labels.pcap','标签动作 · 比较各帧的栈顶与栈底')],
      '28':[('mpls-l3vpn-labels.pcap','双层 VPN 标签 · 找到 PHP 与内层标签')],
      '31':[('ndp-gateway.pcap','NDP 网关查询 · 比较 NS/NA 和组播目的')],
      '33':[('sr-mpls-srgb-swap.pcap','SR-MPLS 三段链路 · 16040、17040、PHP')],
      '34':[('srv6-be-dt4.pcap','SRv6 BE · 查找活动 SID 与内层 IPv4')],
      '35':[('srv6-srh-steps.pcap','SRH 三段路径 · 检查 DA、SL 和段列表'),
            ('srv6-dual-path.pcap','双通道对照 · BE 经 P1，显式段经 P2')],
      '38':[('vxlan-vni10100.pcap','VXLAN · 检查 UDP 4789、VNI 及内外层地址')]
    }
