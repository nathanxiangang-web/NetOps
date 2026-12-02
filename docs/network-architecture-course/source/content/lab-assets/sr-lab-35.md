# 第 35 课实验 · SRv6 显式绕行、失效与回退

## 业务假设

一笔关键业务从 PC1 访问 PC2，原本经 P1。模拟决定让正向流改经 P2，回程暂保留 P1，用同一个目标做对照。

| 路径 | 正向 | 回程 |
| --- | --- | --- |
| BE 配置基线 | PE1 → P1 → PE2 | PE2 → P1 → PE1 |
| 显式段引流 | PE1 → P2 → PE2 | PE2 → P1 → PE1 |
| P2 的 End 行为丢失后回退 | PE1 → P1 → PE2 | PE2 → P1 → PE1 |

课页提供独立华为 NetEngine 的两条承载支路与 BE VPN 基线。P1 支路 IS-IS 成本 20，P2 支路成本 80。Linux 实验用独立的静态路由控制等效路径，核心及客户接口地址与课页对照。

## Linux 试验

```bash
sudo bash srv6-linux.sh te
sudo bash srv6-linux.sh fault
```

1. BE 运行时，外目的为 PE2 的 End.DT4 SID 2001:db8:100:2::80，单段 reduced 模式没有 SRH。先确认 PC1→PC2 成功。
2. 切到显式段时，入口依次执行 P2 End 和 PE2 End.DT4。SRH 列表按索引存放 [PE2, P2]。到达 P2 时 SL=1；P2 更新 DA 到 PE2，SL=0；PE2 解封装并查 GOV 表。两段完整 SRH 外层开销 40+8+2×16=80 B。
3. 用 P2 End SID 的包计数判别经过该节点且执行了行为。成功 Ping 仍要核查回程不变。用 PE2 Local SID 计数验证解封装。
4. fault 轮删掉 P2 的 End。P2 仍是 IPv6 路由器，但收不到预期的本地行为，正向 Ping 应失败。脚本把 PE1 还原到 BE 后，同一目的应重新可达。
5. 实验记录写清差异。这里通过手动撤回引流进行回退。生产若计划自动保护，还要验收探测、无效候选路径判定、备路径可行性与时间门限。

## NetEngine 上预置可选 Policy 对象

以下增量以 NE40E V800R024C10 系列 SRv6 Policy 语法作参考。先建好课页所示 Locator 和双通道 BE 基线，查看 P2 的 End 与远端 Locator，再在支持该命令族的 PE1 配置。候选列表用于承载到远端 PE，实际 L3VPN 由实例分类、Color、下一跳及设备隧道策略完成引流。配置对象与把业务绑定到对象是两次验收。

```text
system-view
segment-routing ipv6
srv6-te-policy locator GOVLOC
segment-list GOVP2
index 10 sid ipv6 2001:db8:100:4::a
quit
srv6-te policy GOVP2 endpoint 2001:db8:ff::2 color 101
binding-sid 2001:db8:100:1::450
candidate-path preference 100
segment-list GOVP2
quit
quit
quit
commit
return
```

这段配置**只定义 Policy 对象**。是否支持 Endpoint SID 追加、按业务前缀染色或对应 VPNv4 迭代，要以目标版本的 Configuration Guide 为准，本课以 Linux 台架演示完整的实际引流动作。查看设备提供的 SRv6 TE Policy 查询命令，确认 Color=101、Endpoint、候选和有效段。VRP 参考版本与板卡有差异，切换前不让对象承载实际业务。复核若失败，撤销 Policy 和其 Segment List，再验证原 BE 流。

## 通过标准

记录三种状态的入口、活动 SID、P2 命中计数、PE2 行为和正反向探测。说明三段教学 PCAP 与两段 Linux 试验各自的 SL 初值和 MTU 开销。比较正向绕行和业务端到端恢复时间。
