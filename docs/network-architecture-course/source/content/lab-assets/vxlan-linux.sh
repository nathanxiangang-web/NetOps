#!/usr/bin/env bash
# Linux alternative for lesson 38. Requires iproute2, ping, VXLAN and root.
set -euo pipefail
a="nal-vxl-a-$$"
b="nal-vxl-b-$$"
ha="nal-vxl-ha-$$"
hb="nal-vxl-hb-$$"

if (( EUID != 0 )); then
  echo "Run inside an isolated Linux VM as root."
  exit 1
fi

cleanup() {
  for ns in "$ha" "$hb" "$a" "$b"; do
    ip netns del "$ns" 2>/dev/null || true
  done
}
trap cleanup EXIT

for ns in "$ha" "$hb" "$a" "$b"; do
  ip netns add "$ns"
  ip -n "$ns" link set lo up
done

ip -n "$a" link add nka type veth peer name nkb netns "$b"
ip -n "$a" address add 192.0.2.1/30 dev nka
ip -n "$b" address add 192.0.2.2/30 dev nkb
ip -n "$a" link set nka up
ip -n "$b" link set nkb up

leaf() {
  local ns="$1" host="$2" dev="$3" own="$4" remote="$5" hostaddr="$6" vni="$7"
  ip -n "$ns" link add nla type veth peer name nlh netns "$host"
  ip -n "$ns" link add br100 type bridge
  ip -n "$ns" link add vxlan100 type vxlan id "$vni" local "$own" remote "$remote" dev "$dev" dstport 4789
  ip -n "$ns" link set nla master br100
  ip -n "$ns" link set vxlan100 master br100
  for link in nla br100 vxlan100; do ip -n "$ns" link set "$link" up; done
  ip -n "$host" address add "$hostaddr"/24 dev nlh
  ip -n "$host" link set nlh up
}

leaf "$a" "$ha" nka 192.0.2.1 192.0.2.2 10.10.100.1 10100
leaf "$b" "$hb" nkb 192.0.2.2 192.0.2.1 10.10.100.2 "${1:-10100}"

echo "Underlay reachability"
ip netns exec "$a" ping -c 2 -W 1 192.0.2.2
echo "Overlay VNI configuration"
ip -n "$a" -d link show vxlan100
ip -n "$b" -d link show vxlan100
echo "Overlay tenant reachability"
ip netns exec "$ha" ping -c 2 -W 1 10.10.100.2
