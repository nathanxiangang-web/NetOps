#!/usr/bin/env bash
# Lesson 34/35: isolated Linux SRv6 L3VPN data-plane exercise.
# Requires an isolated Linux VM with IPv6, VRF, SRv6 LWT & End.DT4, iproute2, and iputils ping.
set -euo pipefail
mode="${1:-te}"
case "$mode" in
  be|vrf-fault|te|fault) ;;
  *) echo "Usage: $0 [be|vrf-fault|te|fault]" >&2; exit 2 ;;
esac
if (( EUID != 0 )); then
  echo 'Run as root inside an isolated Linux VM.' >&2
  exit 1
fi
for cmd in ip sysctl ping; do command -v "$cmd" >/dev/null; done

pe1="nal-pe1-$$"
pe2="nal-pe2-$$"
p1="nal-p1-$$"
p2="nal-p2-$$"
pc1="nal-pc1-$$"
pc2="nal-pc2-$$"
created=()
cleanup() {
  for ns in "${created[@]}"; do ip netns del "$ns" 2>/dev/null || true; done
}
trap cleanup EXIT
for ns in "$pe1" "$pe2" "$p1" "$p2" "$pc1" "$pc2"; do
  ip netns add "$ns"
  created+=("$ns")
  ip -n "$ns" link set lo up
done

pair() {
  local left="$1" left_if="$2" right="$3" right_if="$4"
  ip -n "$left" link add "$left_if" type veth peer name "$right_if" netns "$right"
  ip -n "$left" link set "$left_if" up
  ip -n "$right" link set "$right_if" up
}

underlay() {
  local left="$1" left_if="$2" right="$3" right_if="$4" prefix="$5"
  pair "$left" "$left_if" "$right" "$right_if"
  ip -n "$left" -6 address add "$prefix"::1/64 dev "$left_if" nodad
  ip -n "$right" -6 address add "$prefix"::2/64 dev "$right_if" nodad
  ip netns exec "$left" sysctl -qw net.ipv6.conf.all.forwarding=1 "net.ipv6.conf.$left_if.seg6_enabled=1"
  ip netns exec "$right" sysctl -qw net.ipv6.conf.all.forwarding=1 "net.ipv6.conf.$right_if.seg6_enabled=1"
}

underlay "$pe1" primary "$p1" west 2001:db8:12
underlay "$p1" east "$pe2" primary 2001:db8:23
underlay "$pe1" alternate "$p2" west 2001:db8:14
underlay "$p2" east "$pe2" alternate 2001:db8:43

customer() {
  local pe="$1" pc="$2" prefix="$3"
  pair "$pe" access "$pc" eth0
  ip -n "$pe" link add gov type vrf table 100
  ip -n "$pe" link set gov up
  ip -n "$pe" link set access master gov
  ip -n "$pe" address add "$prefix".1/24 dev access
  ip -n "$pc" address add "$prefix".2/24 dev eth0
  ip -n "$pc" route add default via "$prefix".1
  ip netns exec "$pe" sysctl -qw net.ipv4.ip_forward=1 net.vrf.strict_mode=1 net.ipv4.conf.all.rp_filter=0 net.ipv4.conf.access.rp_filter=0
  ip -n "$pe" -4 route add table 100 unreachable default metric 4278198272
}
customer "$pe1" "$pc1" 10.1.1
customer "$pe2" "$pc2" 10.1.4
for ns in "$pe1" "$p2" "$pe2"; do
  ip netns exec "$ns" sysctl -qw net.ipv6.conf.all.seg6_enabled=1
done

sid1=2001:db8:100:1::80
sid2=2001:db8:100:2::80
via_sid=2001:db8:100:4::a
ip -n "$pe1" -6 address add 2001:db8:ff::1/128 dev lo nodad
ip -n "$pe2" -6 address add 2001:db8:ff::2/128 dev lo nodad
ip -n "$pe1" sr tunsrc set 2001:db8:ff::1
ip -n "$pe2" sr tunsrc set 2001:db8:ff::2

ip -n "$p1" -6 route add 2001:db8:100:1::/64 via 2001:db8:12::1 dev west
ip -n "$p1" -6 route add 2001:db8:100:2::/64 via 2001:db8:23::2 dev east
ip -n "$p2" -6 route add 2001:db8:100:1::/64 via 2001:db8:14::1 dev west
ip -n "$p2" -6 route add 2001:db8:100:2::/64 via 2001:db8:43::2 dev east
# Main and GOV both resolve the first active segment.
for table in main 100; do
  ip -n "$pe1" -6 route add table "$table" "$sid2"/128 via 2001:db8:12::2 dev primary
  ip -n "$pe1" -6 route add table "$table" "$via_sid"/128 via 2001:db8:14::2 dev alternate
  ip -n "$pe2" -6 route add table "$table" "$sid1"/128 via 2001:db8:23::1 dev primary
done

install_dt4() {
  local pe="$1" sid="$2" vrf="$3" table="$4"
  ip -n "$pe" -6 route replace "$sid"/128 table 90 encap seg6local action End.DT4 vrftable "$table" count dev "$vrf"
}
install_dt4 "$pe1" "$sid1" gov 100
install_dt4 "$pe2" "$sid2" gov 100
ip -n "$pe1" -6 rule add to "$sid1"/128 lookup 90 priority 999
ip -n "$pe2" -6 rule add to "$sid2"/128 lookup 90 priority 999
ip -n "$p2" -6 route add "$via_sid"/128 encap seg6local action End count dev lo

forward() {
  local encap_mode="$1" segments="$2" dev="$3"
  ip -n "$pe1" -4 route replace 10.1.4.0/24 vrf gov encap seg6 mode "$encap_mode" segs "$segments" dev "$dev"
}
forward encap.red "$sid2" primary
ip -n "$pe2" -4 route add 10.1.1.0/24 vrf gov encap seg6 mode encap.red segs "$sid1" dev primary

probe() {
  local expected="$1" rc=0
  ip netns exec "$pc1" ping -n -c 3 -W 1 10.1.4.2 || rc=$?
  if [[ "$expected" == up ]]; then
    if ((rc != 0)); then echo "Expected customer connectivity, ping exit $rc" >&2; return 1; fi
  else
    if ((rc != 1)); then echo "Expected no echo replies (exit 1), got $rc" >&2; return 1; fi
  fi
}

show_path() {
  ip -n "$pe1" -4 -d route show vrf gov
  ip -n "$p2" -6 -s -d route show "$via_sid"/128
  ip -n "$pe2" -6 -s -d route show table 90
}
echo '[1] BE baseline: PE1 -> P1 -> PE2, End.DT4 -> GOV'
probe up
show_path

if [[ "$mode" == vrf-fault ]]; then
  echo '[2] Deliberately bind the same SID to an isolated empty table'
  ip -n "$pe2" link add wrong type vrf table 200
  ip -n "$pe2" link set wrong up
  ip -n "$pe2" -4 route add table 200 unreachable default
  install_dt4 "$pe2" "$sid2" wrong 200
  probe down
  show_path
  echo '[3] Restore service SID lookup to GOV'
  install_dt4 "$pe2" "$sid2" gov 100
  probe up
fi

if [[ "$mode" == te || "$mode" == fault ]]; then
  echo '[2] Switch forward traffic to a full SRH: first P2, then PE2; return via P1'
  forward encap "$via_sid,$sid2" alternate
  probe up
  show_path
  if [[ "$mode" == fault ]]; then
    echo '[3] P2 can still forward IPv6, but its local End behavior is unavailable'
    ip -n "$p2" -6 route del "$via_sid"/128
    probe down
    echo '[4] Roll back PE1 to BE, leaving the failed End action removed'
    forward encap.red "$sid2" primary
    probe up
    show_path
  fi
fi
echo "PASS: $mode"
