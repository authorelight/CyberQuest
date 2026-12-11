---
title: Packet Router
engine: judge
---
Welcome to **Packet Router**. TundeMart's network needs a set of small, reliable checks: reading packet addresses, sizing networks, keeping scans in scope, spotting ARP tricks, comparing scans and deciding which traffic may pass. Each level is one of those checks. Your program is tested on several inputs, some of them hidden, so make it work in general and not only for the examples.

%% level l1 | Address and port
Packet captures write the address and the port together, separated by a dot: `198.51.100.23.4444`. Read one of these and print the address and the port, separated by a space.

For example, `10.10.0.21.443` gives `10.10.0.21 443`. The address has dots of its own, so split only at the **last** dot: `rsplit(".", 1)`.
%% config
mode: io
par: 2
%% in The suspicious connection
198.51.100.23.4444
%% out
198.51.100.23 4444
%% in The shop website
10.10.0.21.443
%% out
10.10.0.21 443
%% in hidden Your SSH session
10.10.0.5.50010
%% out
10.10.0.5 50010
%% starter
# Read address.port and print the address and the port
%% solution
address, port = input().rsplit(".", 1)
print(address, port)
%% hint
`text.rsplit(".", 1)` makes one split, at the last dot, and gives a list of two pieces.
%% hint
Store the two pieces with `address, port = ...`, then `print(address, port)`.
%% end

%% level l2 | How big is the network?
Read a network in CIDR notation, such as `10.10.0.0/24`, and print how many addresses it contains.

`ipaddress.ip_network()` turns the text into a network, and its `.num_addresses` is the count. (You can also work it out: a `/n` network has `2 ** (32 - n)` addresses.)
%% config
mode: io
par: 2
%% in The office network
10.10.0.0/24
%% out
256
%% in A small server network
192.168.1.0/28
%% out
16
%% in hidden A large network
172.16.0.0/16
%% out
65536
%% in hidden One machine
10.10.0.21/32
%% out
1
%% starter
# Read a network such as 10.10.0.0/24 and print its size
%% solution
import ipaddress
print(ipaddress.ip_network(input()).num_addresses)
%% hint
Start with `import ipaddress`.
%% hint
`ipaddress.ip_network("10.10.0.0/24").num_addresses` is 256.
%% end

%% level l3 | Private, public or loopback?
Read an IPv4 address. Print `LOOPBACK` if it is a loopback address, `PRIVATE` if it is inside one of the private ranges `10.0.0.0/8`, `172.16.0.0/12` or `192.168.0.0/16`, and `PUBLIC` otherwise.

For example, `172.20.1.5` gives `PRIVATE`. Python's `ip.is_private` counts too many ranges as private for this check, so test the three networks yourself with `ip in network`; `ip.is_loopback` is fine to use.
%% config
mode: io
par: 9
%% in The shop server
10.10.0.21
%% out
PRIVATE
%% in The SSH attacker
203.0.113.45
%% out
PUBLIC
%% in This machine
127.0.0.1
%% out
LOOPBACK
%% in hidden Top of the middle range
172.31.0.9
%% out
PRIVATE
%% in hidden One past the middle range
172.32.0.9
%% out
PUBLIC
%% in hidden A home router
192.168.1.1
%% out
PRIVATE
%% starter
import ipaddress

# Read an address and print LOOPBACK, PRIVATE or PUBLIC
%% solution
import ipaddress
ip = ipaddress.ip_address(input())
kind = "PUBLIC"
for network in ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"]:
    if ip in ipaddress.ip_network(network):
        kind = "PRIVATE"
if ip.is_loopback:
    kind = "LOOPBACK"
print(kind)
%% hint
Turn the input into an address with `ipaddress.ip_address(input())`.
%% hint
Start by assuming `"PUBLIC"`, then loop over the three private networks and change your answer if the address is in one of them.
%% hint
Check `ip.is_loopback` too, and print the answer once at the end.
%% end

%% level l4 | The scope gate
`NETWORK` and `EXCLUDED` are given to you: the scope network as text, `"10.10.0.0/24"`, and a set of addresses inside it that are still out of scope. Read one line and print:

- `INVALID` if it is not a valid IPv4 address
- `ALLOWED` if it is inside `NETWORK` and not in `EXCLUDED`
- `REFUSED` otherwise

`ipaddress.ip_address()` raises a `ValueError` for invalid text; catch it with `try` and `except ValueError:`.
%% config
mode: io
par: 8
%% prelude
NETWORK = "10.10.0.0/24"
EXCLUDED = {"10.10.0.1", "10.10.0.50"}
%% in The database server
10.10.0.31
%% out
ALLOWED
%% in The payment terminals
10.10.0.50
%% out
REFUSED
%% in A typing mistake
10.10.0.256
%% out
INVALID
%% in hidden Another network
10.10.1.7
%% out
REFUSED
%% in hidden The router
10.10.0.1
%% out
REFUSED
%% in hidden A name, not an address
shop.tundemart.internal
%% out
INVALID
%% starter
import ipaddress

# NETWORK and EXCLUDED already exist
%% solution
import ipaddress
text = input()
try:
    ip = ipaddress.ip_address(text)
    allowed = ip in ipaddress.ip_network(NETWORK) and text not in EXCLUDED
    print("ALLOWED" if allowed else "REFUSED")
except ValueError:
    print("INVALID")
%% hint
Put the address check inside `try:`, and print `INVALID` in `except ValueError:`.
%% hint
Inside the `try`, combine both rules with `and`: `ip in ipaddress.ip_network(NETWORK) and text not in EXCLUDED`.
%% end

%% level l5 | ARP watch
Write a function `suspicious_macs(table)`. `table` is a dictionary from IP address to MAC address, like the output of `ip neigh`. Return a sorted list of the MAC addresses that answer for **more than one** IP address, the sign of ARP spoofing.

For example, `suspicious_macs({"10.10.0.1": "aa:aa", "10.10.0.66": "aa:aa", "10.10.0.9": "bb:bb"})` returns `["aa:aa"]`.
%% config
mode: function
function: suspicious_macs
par: 5
%% call A spoofed router
suspicious_macs({"10.10.0.1": "aa:aa", "10.10.0.66": "aa:aa", "10.10.0.9": "bb:bb"})
%% returns
["aa:aa"]
%% call A healthy table
suspicious_macs({"10.10.0.1": "02:42:0a:0a:00:01", "10.10.0.5": "02:42:0a:0a:00:05"})
%% returns
[]
%% call hidden Two cards, three claims each
suspicious_macs({"a": "m2", "b": "m1", "c": "m2", "d": "m1", "e": "m2", "f": "m1"})
%% returns
["m1", "m2"]
%% call hidden An empty table
suspicious_macs({})
%% returns
[]
%% starter
def suspicious_macs(table):
    # Count how many addresses each MAC address answers for
    pass
%% solution
def suspicious_macs(table):
    counts = {}
    for mac in table.values():
        counts[mac] = counts.get(mac, 0) + 1
    return sorted(mac for mac in counts if counts[mac] > 1)
%% hint
`table.values()` gives the MAC addresses. Count each one in a dictionary.
%% hint
Then keep the MAC addresses whose count is above 1, and return them sorted.
%% end

%% level l6 | What changed since last month?
Write a function `compare(before, after)`. Both are dictionaries from port number to service name: last month's scan and this month's. Return a list of changes, going through every port that appears in either scan from lowest to highest:

- `"NEW <port> <service>"` for a port open now but not before
- `"GONE <port> <service>"` for a port open before but not now

Ports in both scans are not listed. `set(before) | set(after)` gives every port from both, once each.
%% config
mode: function
function: compare
par: 8
%% call The shop server
compare({22: "ssh", 80: "http", 443: "https"}, {22: "ssh", 80: "http", 443: "https", 3306: "mysql", 8080: "http"})
%% returns
["NEW 3306 mysql", "NEW 8080 http"]
%% call After a clean-up
compare({21: "ftp", 22: "ssh", 3389: "rdp"}, {22: "ssh"})
%% returns
["GONE 21 ftp", "GONE 3389 rdp"]
%% call hidden Both kinds, in port order
compare({23: "telnet", 443: "https"}, {22: "ssh", 443: "https"})
%% returns
["NEW 22 ssh", "GONE 23 telnet"]
%% call hidden Nothing changed
compare({22: "ssh"}, {22: "ssh"})
%% returns
[]
%% starter
def compare(before, after):
    # Go through every port in either scan, lowest first
    pass
%% solution
def compare(before, after):
    changes = []
    for port in sorted(set(before) | set(after)):
        if port not in before:
            changes.append(f"NEW {port} {after[port]}")
        elif port not in after:
            changes.append(f"GONE {port} {before[port]}")
    return changes
%% hint
`sorted(set(before) | set(after))` lists every port once, lowest first.
%% hint
A port missing from `before` is new: take its service from `after`. A port missing from `after` is gone: take its service from `before`.
%% hint
An f-string such as `f"NEW {port} {after[port]}"` builds each line.
%% end

%% level l7 | The firewall
A firewall checks its rules **in order**, and the first rule that matches decides. Write a function `decide(rules, source, port)` that returns `"ALLOW"` or `"DENY"` for a connection from the address `source` to the number `port`.

Each rule is a tuple `(action, rule_port, rule_source)`. `rule_port` is a port number or `"any"`, and `rule_source` is a network such as `"10.10.0.0/24"` or `"any"`. If no rule matches, return `"DENY"`.

`RULES` is given to you: SSH only from the office, the website from anywhere, and nothing else. For example, `decide(RULES, "203.0.113.45", 22)` returns `"DENY"`.
%% config
mode: function
function: decide
par: 8
%% prelude
RULES = [
    ("ALLOW", 22, "10.10.0.0/24"),
    ("DENY", 22, "any"),
    ("ALLOW", 443, "any"),
    ("ALLOW", 80, "any"),
    ("DENY", "any", "any"),
]
%% call Chidi's laptop over SSH
decide(RULES, "10.10.0.7", 22)
%% returns
"ALLOW"
%% call The password guesser
decide(RULES, "203.0.113.45", 22)
%% returns
"DENY"
%% call A customer visiting the shop
decide(RULES, "203.0.113.45", 443)
%% returns
"ALLOW"
%% call hidden The database from the office
decide(RULES, "10.10.0.7", 3306)
%% returns
"DENY"
%% call hidden No rules at all
decide([], "10.10.0.7", 22)
%% returns
"DENY"
%% call hidden The first match wins
decide([("DENY", 80, "203.0.113.0/24"), ("ALLOW", 80, "any")], "203.0.113.45", 80)
%% returns
"DENY"
%% call hidden A different source, a different answer
decide([("DENY", 80, "203.0.113.0/24"), ("ALLOW", 80, "any")], "10.10.0.9", 80)
%% returns
"ALLOW"
%% starter
import ipaddress

def decide(rules, source, port):
    # Check each rule in order; the first match decides
    pass
%% solution
import ipaddress

def decide(rules, source, port):
    for action, rule_port, rule_source in rules:
        port_ok = rule_port == "any" or rule_port == port
        source_ok = rule_source == "any" or ipaddress.ip_address(source) in ipaddress.ip_network(rule_source)
        if port_ok and source_ok:
            return action
    return "DENY"
%% hint
Loop over the rules with `for action, rule_port, rule_source in rules:`.
%% hint
A rule matches when the port matches (or is `"any"`) **and** the source matches (or is `"any"`). Use `ipaddress` to test whether `source` is inside `rule_source`.
%% hint
Return the action of the first rule that matches. After the loop, return `"DENY"`.
%% end

%% level l8 | Boss: the outbound watch
A web server answers visitors; it should rarely start conversations with the internet. Write a function `alerts(lines, allowed_ports)` that reads packet capture lines and returns a list of alerts for **outbound** traffic on unexpected ports.

- In each line, the source is the third field and the destination the fifth, both written `address.port` (the destination ends with a colon).
- A packet is outbound when its source address is inside `10.10.0.0/24` and its destination address is not.
- For each outbound packet whose destination port (as a number) is not in `allowed_ports`, add `"ALERT <source address> -> <destination address>:<port>"`.
- List each alert once, in the order it first appears.

`CAPTURE` is given to you: six packets from the shop server. `alerts(CAPTURE, {443})` returns `["ALERT 10.10.0.21 -> 198.51.100.23:80", "ALERT 10.10.0.21 -> 198.51.100.23:4444"]`.
%% config
mode: function
function: alerts
par: 13
%% prelude
CAPTURE = [
    "09:16:01.102345 IP 10.10.0.5.50010 > 10.10.0.21.22: Flags [P.], seq 1:53, ack 1, win 501, length 52",
    "09:16:01.140221 IP 10.10.0.21.45820 > 198.51.100.23.80: Flags [P.], seq 1:180, ack 1, win 502, length 179: HTTP: GET /x.sh HTTP/1.1",
    "09:16:01.288310 IP 198.51.100.23.80 > 10.10.0.21.45820: Flags [P.], seq 1:1449, ack 180, win 509, length 1448: HTTP: HTTP/1.1 200 OK",
    "09:16:02.004512 IP 10.10.0.21.51544 > 198.51.100.23.4444: Flags [S], seq 2015, win 64240, length 0",
    "09:16:02.512990 IP 10.10.0.9.53122 > 10.10.0.21.443: Flags [S], seq 88, win 64240, length 0",
    "09:16:02.513101 IP 10.10.0.21.443 > 10.10.0.9.53122: Flags [S.], seq 4410, ack 89, win 65160, length 0",
]
%% call Only HTTPS is expected
alerts(CAPTURE, {443})
%% returns
["ALERT 10.10.0.21 -> 198.51.100.23:80", "ALERT 10.10.0.21 -> 198.51.100.23:4444"]
%% call Web traffic is expected
alerts(CAPTURE, {80, 443})
%% returns
["ALERT 10.10.0.21 -> 198.51.100.23:4444"]
%% call hidden Inside traffic never alerts
alerts([CAPTURE[0], CAPTURE[4], CAPTURE[5]], set())
%% returns
[]
%% call hidden Inbound traffic never alerts
alerts([CAPTURE[2]], set())
%% returns
[]
%% call hidden Repeats are listed once
alerts([CAPTURE[3], CAPTURE[3], CAPTURE[1]], {443})
%% returns
["ALERT 10.10.0.21 -> 198.51.100.23:4444", "ALERT 10.10.0.21 -> 198.51.100.23:80"]
%% call hidden Nothing captured
alerts([], {443})
%% returns
[]
%% starter
import ipaddress

def alerts(lines, allowed_ports):
    inside = ipaddress.ip_network("10.10.0.0/24")
    found = []
    # For each line: find source and destination, check direction and port
    return found
%% solution
import ipaddress

def alerts(lines, allowed_ports):
    inside = ipaddress.ip_network("10.10.0.0/24")
    found = []
    for line in lines:
        fields = line.split()
        src = fields[2].rsplit(".", 1)[0]
        dst, port = fields[4].rstrip(":").rsplit(".", 1)
        outbound = ipaddress.ip_address(src) in inside and ipaddress.ip_address(dst) not in inside
        alert = f"ALERT {src} -> {dst}:{port}"
        if outbound and int(port) not in allowed_ports and alert not in found:
            found.append(alert)
    return found
%% hint
`fields[2].rsplit(".", 1)[0]` is the source address without its port. For the destination, remove the colon first with `rstrip(":")`.
%% hint
Outbound means the source is in `inside` and the destination is not. Use `ipaddress.ip_address()` on both.
%% hint
Build the alert text first, then add it only if the packet is outbound, its port (`int(port)`) is not allowed, and the alert is not already in `found`.
%% end
