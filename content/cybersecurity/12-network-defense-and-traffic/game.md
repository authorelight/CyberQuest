---
title: Firewall Engine
engine: judge
---
Welcome to **Firewall Engine**, where you build the tools that watch and guard TundeMart's network. Each level is one job from the module: measuring a flood against a normal morning, finding the loudest address, deciding packets with ordered rules, decoding attacks before matching them, raising an alarm the moment a rate is crossed, banning password guessers, catching a server that calls home and, last, a complete firewall with default policies and limits. Your program is tested on several inputs, some of them hidden and full of tricks, so make it work in general and not only for the examples.

%% level l1 | How many times normal?
Read two lines: the baseline, which is the average number of requests in a normal ten-minute window (a number such as `469.5`), and the number of requests in one window. Print how many times the baseline that window is, rounded to a whole number, followed by `x`, such as `37x`.
%% config
mode: io
par: 3
%% in Saturday at 09:10
469.5
17462
%% out
37x
%% in A normal window
469.5
446
%% out
1x
%% in hidden A whole-number baseline
400
1100
%% out
3x
%% in hidden A quiet window rounds up to 1
469.5
300
%% out
1x
%% in hidden Spaces around the numbers
 469.5 
 17402 
%% out
37x
%% in hidden No traffic at all
469.5
0
%% out
0x
%% in hidden A quieter shop
120.25
1000
%% out
8x
%% starter
baseline = float(input())
count = int(input())
# Print the ratio, rounded, followed by x
%% solution
baseline = float(input())
count = int(input())
print(f"{round(count / baseline)}x")
%% hint
`count / baseline` is how many times the baseline the window is, and `round()` turns it into the nearest whole number.
%% hint
An f-string puts the number and the `x` together: `print(f"{round(count / baseline)}x")`.
%% end

%% level l2 | The loudest address
Read one line: the source address of every request in a window, separated by spaces (there is at least one). Print the address that sent the most requests and its share of all of them as a whole-number percentage, such as `203.0.113.52 75%`. If two addresses sent the same number, print the one that appears first in the line.
%% config
mode: io
par: 4
%% in Three of four
203.0.113.52 198.51.100.140 203.0.113.52 203.0.113.52
%% out
203.0.113.52 75%
%% in Two customers and a scanner
198.51.100.31 203.0.113.52 198.51.100.9 203.0.113.52 203.0.113.52 203.0.113.52 203.0.113.52
%% out
203.0.113.52 71%
%% in hidden A tie goes to the first one seen
10.10.0.7 10.10.0.9 10.10.0.9 10.10.0.7
%% out
10.10.0.7 50%
%% in hidden Only one request
203.0.113.52
%% out
203.0.113.52 100%
%% in hidden Extra spaces between addresses
  10.10.0.7   10.10.0.9  10.10.0.9 
%% out
10.10.0.9 67%
%% in hidden Addresses that start the same way
10.10.0.1 10.10.0.14 10.10.0.14
%% out
10.10.0.14 67%
%% in hidden Everyone once
198.51.100.9 198.51.100.31 198.51.100.140
%% out
198.51.100.9 33%
%% starter
from collections import Counter

addresses = input().split()
# Find the most common address and its share
%% solution
from collections import Counter

addresses = input().split()
top, n = Counter(addresses).most_common(1)[0]
print(top, f"{round(100 * n / len(addresses))}%")
%% hint
`Counter(addresses).most_common(1)` gives a list holding one pair: the most common address and its count. When counts are equal, it keeps the order in which the addresses first appeared.
%% hint
The share is `100 * n / len(addresses)`. Round it, and put `%` after it with an f-string.
%% end

%% level l3 | First match wins
Write `decide(rules, address, port)`. Each rule is a tuple `(action, source, port)`: the action is `"allow"` or `"deny"`; the source is `"any"`, one address such as `"203.0.113.52"`, or a network such as `"10.10.0.0/24"`; the port is a number, or `None` for every port. Go through the rules in order and return the action of the first rule whose source contains `address` and whose port matches `port`. If no rule matches, return `"deny"`. `WEB01` holds web01's incoming rules after Lesson 2.
%% config
mode: function
function: decide
par: 7
%% prelude
WEB01 = [("deny", "203.0.113.52", None), ("allow", "any", 80), ("allow", "any", 443), ("allow", "10.10.0.0/24", 22)]
%% call A customer on the shop
decide(WEB01, "198.51.100.140", 443)
%% returns
"allow"
%% call SSH from the internet
decide(WEB01, "203.0.113.45", 22)
%% returns
"deny"
%% call hidden The blocked scanner, even on port 80
decide(WEB01, "203.0.113.52", 80)
%% returns
"deny"
%% call hidden SSH from the office
decide(WEB01, "10.10.0.5", 22)
%% returns
"allow"
%% call hidden The database port is closed
decide(WEB01, "10.10.0.5", 3306)
%% returns
"deny"
%% call hidden No rules at all
decide([], "10.10.0.5", 80)
%% returns
"deny"
%% call hidden A block placed too late
decide([("allow", "any", None), ("deny", "203.0.113.52", None)], "203.0.113.52", 80)
%% returns
"allow"
%% call hidden Half a network: .200 is outside 10.10.0.0/25
decide([("allow", "10.10.0.0/25", 22)], "10.10.0.200", 22)
%% returns
"deny"
%% call hidden Port 8080 is not port 80
decide([("allow", "any", 80)], "198.51.100.9", 8080)
%% returns
"deny"
%% call hidden An address that starts like a blocked one
decide([("deny", "203.0.113.5", None), ("allow", "any", None)], "203.0.113.52", 443)
%% returns
"allow"
%% starter
import ipaddress

def decide(rules, address, port):
    for action, source, rule_port in rules:
        # Does the source contain the address? Does the port match?
        pass
    return "deny"
%% solution
import ipaddress

def decide(rules, address, port):
    for action, source, rule_port in rules:
        inside = source == "any" or ipaddress.ip_address(address) in ipaddress.ip_network(source)
        if inside and rule_port in (None, port):
            return action
    return "deny"
%% hint
`ipaddress.ip_address(address) in ipaddress.ip_network(source)` is `True` when the network contains the address, and a single address works as a network of one. Check for `"any"` first, because it is not a network.
%% hint
`rule_port in (None, port)` is `True` for a rule with no port and for a rule with exactly this port. Return the action of the first rule where both checks pass.
%% end

%% level l4 | Decode until it stops changing
Attackers sometimes encode a request twice, so that one round of decoding still hides the attack: `%252E` decodes to `%2E`, which decodes to `.`. Write `normalise(request)` that decodes the text with `unquote()` again and again until decoding changes nothing, then returns it in lower case.
%% config
mode: function
function: normalise
par: 5
%% call Thursday's UNION request
normalise("/api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users")
%% returns
"/api/products?id=3 union select username,password from users"
%% call Encoded twice
normalise("/%252Eenv")
%% returns
"/.env"
%% call hidden Encoded three times
normalise("/%25252Egit/config")
%% returns
"/.git/config"
%% call hidden Nothing to decode
normalise("/products?category=rice")
%% returns
"/products?category=rice"
%% call hidden Capitals only
normalise("/ADMIN")
%% returns
"/admin"
%% call hidden A percent sign that is not a code
normalise("/sale/50%-off")
%% returns
"/sale/50%-off"
%% call hidden Quote marks encoded twice
normalise("/api/products?id=3%2527%2520OR%2520%25271%2527=%25271")
%% returns
"/api/products?id=3' or '1'='1"
%% call hidden An empty request
normalise("")
%% returns
""
%% starter
from urllib.parse import unquote

def normalise(request):
    # Keep decoding while unquote() still changes the text
    return request.lower()
%% solution
from urllib.parse import unquote

def normalise(request):
    while unquote(request) != request:
        request = unquote(request)
    return request.lower()
%% hint
`unquote(request) != request` is `True` while there is still something to decode, so a `while` loop with that condition decodes as many times as needed.
%% hint
Inside the loop, `request = unquote(request)`. After the loop, return `request.lower()`.
%% end

%% level l5 | When does the alarm go off?
Write `first_alert(times, limit, window)`. `times` are one address's request times in seconds, in order. Return the time of the first request that makes **more than** `limit` requests within `window` seconds, counting that request and every earlier one at most `window` seconds before it. Return `None` if that never happens. `SCAN` holds the first 20 seconds of Saturday's scan, 28 requests a second, and `SHOPPER` holds a customer's clicks.
%% config
mode: function
function: first_alert
par: 6
%% prelude
SCAN = [i / 28 for i in range(28 * 20)]
SHOPPER = [0, 4, 9, 15, 60, 62]
%% call Saturday's scanner, more than 300 a minute
round(first_alert(SCAN, 300, 60), 1)
%% returns
10.7
%% call A shopper never trips it
first_alert(SHOPPER, 20, 60)
%% returns
None
%% call hidden Exactly the limit is allowed
first_alert([0, 1, 2], 3, 10)
%% returns
None
%% call hidden One more than the limit
first_alert([0, 1, 2, 3], 3, 10)
%% returns
3
%% call hidden A burst across the minute mark
first_alert([58, 59, 60, 61], 3, 60)
%% returns
61
%% call hidden Exactly window seconds before still counts
first_alert([0, 1, 2, 10.5, 11], 3, 10)
%% returns
11
%% call hidden Old requests drop out
first_alert([0, 1, 2, 12, 13], 3, 10)
%% returns
None
%% call hidden A burst later in the day
first_alert([0, 100, 200, 300, 300.5, 301], 2, 5)
%% returns
301
%% call hidden No requests
first_alert([], 5, 60)
%% returns
None
%% starter
def first_alert(times, limit, window):
    for i, t in enumerate(times):
        # Count the requests from t - window up to t
        pass
    return None
%% solution
def first_alert(times, limit, window):
    for i, t in enumerate(times):
        recent = [s for s in times[:i + 1] if s >= t - window]
        if len(recent) > limit:
            return t
    return None
%% hint
`times[:i + 1]` is every request up to and including this one. Keep the ones with `s >= t - window`, at most `window` seconds earlier.
%% hint
As soon as `len(recent) > limit`, return `t`. If the loop finishes, nothing tripped the alarm. Splitting time into fixed minutes would miss a burst that crosses a minute mark.
%% end

%% level l6 | Ban the guessers
Write `bans(lines, maxretry, findtime)`, a small fail2ban. Each line comes from web01's SSH log, like this:

`Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2`

Only lines containing `Failed password` count. Ban an address at the failure that gives it `maxretry` failures within `findtime` seconds, counting that failure and the earlier ones at most `findtime` seconds before it. Return a dictionary from each banned address to the time of that failure as text, such as `{"203.0.113.45": "09:02:24"}`. An address is banned once; later failures change nothing. All the lines come from one day, and `AUTH` holds Thursday's 14 lines.
%% config
mode: function
function: bans
par: 14
%% prelude
AUTH = """Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2
Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:16 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:21 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:24 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:30 web01 sshd[1255]: Failed password for invalid user test from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:33 web01 sshd[1255]: Failed password for invalid user oracle from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:37 web01 sshd[1257]: Failed password for chidi from 203.0.113.45 port 40130 ssh2
Mar 12 09:03:02 web01 sshd[1260]: Failed password for invalid user admin from 203.0.113.46 port 51001 ssh2
Mar 12 09:05:40 web01 sshd[1290]: Failed password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:06:02 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash
Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2""".splitlines()
SLOW = [f"Mar 12 10:{m:02d}:00 web01 sshd[2000]: Failed password for root from 203.0.113.46 port 40200 ssh2" for m in (0, 3, 6, 9, 12, 15)]
%% call Thursday, 5 in 10 minutes
bans(AUTH, 5, 600)
%% returns
{"203.0.113.45": "09:02:24"}
%% call Thursday, 2 in 10 minutes
bans(AUTH, 2, 600)
%% returns
{"203.0.113.45": "09:02:16"}
%% call hidden One failure is enough
bans(AUTH, 1, 600)
%% returns
{"203.0.113.45": "09:02:14", "203.0.113.46": "09:03:02", "198.51.100.77": "09:05:40"}
%% call hidden Low and slow: one every three minutes
bans(SLOW, 5, 600)
%% returns
{}
%% call hidden Low and slow, with a longer memory
bans(SLOW, 5, 900)
%% returns
{"203.0.113.46": "10:12:00"}
%% call hidden Exactly findtime apart still counts
bans(SLOW[:3], 3, 360)
%% returns
{"203.0.113.46": "10:06:00"}
%% call hidden Successful logins are not failures
bans([line.replace("Failed", "Accepted") for line in AUTH], 1, 600)
%% returns
{}
%% call hidden An empty log
bans([], 5, 600)
%% returns
{}
%% starter
def bans(lines, maxretry, findtime):
    failures, banned = {}, {}
    for line in lines:
        if "Failed password" not in line:
            continue
        words = line.split()
        # The time is words[2]; the address is the word after "from"
    return banned
%% solution
def bans(lines, maxretry, findtime):
    failures, banned = {}, {}
    for line in lines:
        if "Failed password" not in line:
            continue
        words = line.split()
        h, m, s = map(int, words[2].split(":"))
        now = h * 3600 + m * 60 + s
        address = words[words.index("from") + 1]
        recent = [t for t in failures.get(address, []) if now - t <= findtime] + [now]
        failures[address] = recent
        if len(recent) >= maxretry and address not in banned:
            banned[address] = words[2]
    return banned
%% hint
`words[2]` is the time, such as `09:02:14`. `h, m, s = map(int, words[2].split(":"))` splits it into numbers, and `h * 3600 + m * 60 + s` turns it into seconds since midnight, so two times can be subtracted. The address is the word after `from`: `words[words.index("from") + 1]`.
%% hint
Keep a list of recent failure times for each address in `failures`. For each new failure, keep the old times with `now - t <= findtime`, add `now`, and ban the address when the list reaches `maxretry`, unless it is banned already.
%% end

%% level l7 | Calling home
Write `beacons(flows, tolerance)`. Each flow is a dictionary with text values, like a row from `csv.DictReader`: `{"time": "09:12:30", "src": "10.10.0.21", "dst": "198.51.100.23", "dst_port": "80", ...}`. Group the flows by source, destination and port; they may come in any order. A group is a beacon if it has **at least four** flows and, with its times in order, every gap between neighbours is within `tolerance` seconds of the average gap. Return a sorted list of the beacons, each written like `"10.10.0.21 -> 198.51.100.23:80"`.

`HOUR` holds what an hour of web01's flows would look like if nobody stopped the cron job, and `make_flow(time, src, dst, port)` builds one flow. Not every steady rhythm is an attack: the hosting company's uptime checker opens the shop every 60 seconds, exactly. A list of beacons is a list of things to look at, not a verdict.
%% config
mode: function
function: beacons
par: 13
%% prelude
def make_flow(time, src, dst, port, size="920"):
    return {"time": time, "src": src, "dst": dst, "dst_port": port, "proto": "tcp", "bytes": size}

def clock_text(seconds):
    return f"{seconds // 3600:02d}:{seconds // 60 % 60:02d}:{seconds % 60:02d}"

HOUR = []
for k, j in enumerate([0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0]):
    HOUR.append(make_flow(clock_text(33000 + 300 * k + j), "10.10.0.21", "198.51.100.23", "80", "1449"))
    HOUR.append(make_flow(clock_text(33001 + 300 * k + j), "10.10.0.21", "198.51.100.23", "4444"))
for k in range(60):
    HOUR.append(make_flow(clock_text(33030 + 60 * k), "192.0.2.90", "10.10.0.21", "443", "5120"))
for t in ["09:12:05", "09:13:10", "09:31:40", "09:58:02"]:
    HOUR.append(make_flow(t, "198.51.100.140", "10.10.0.21", "443", "7340"))
for t in ["09:20:44", "09:47:13"]:
    HOUR.append(make_flow(t, "198.51.100.31", "10.10.0.21", "443", "5120"))
for t in ["09:11:02", "09:11:40", "09:19:15", "09:33:50", "09:34:05", "09:52:30"]:
    HOUR.append(make_flow(t, "10.10.0.21", "10.10.0.31", "3306", "6400"))
for t in ["09:14:00", "09:40:10", "09:41:00", "10:02:33"]:
    HOUR.append(make_flow(t, "10.10.0.21", "10.10.0.1", "53", "180"))
HOUR.sort(key=lambda row: row["time"])
%% call Two seconds either way
beacons(HOUR, 2)
%% returns
["10.10.0.21 -> 198.51.100.23:4444", "10.10.0.21 -> 198.51.100.23:80", "192.0.2.90 -> 10.10.0.21:443"]
%% call Exactly on time only
beacons(HOUR, 0)
%% returns
["192.0.2.90 -> 10.10.0.21:443"]
%% call hidden In a mixed-up order
beacons(HOUR[1::2] + HOUR[::2], 2)
%% returns
["10.10.0.21 -> 198.51.100.23:4444", "10.10.0.21 -> 198.51.100.23:80", "192.0.2.90 -> 10.10.0.21:443"]
%% call hidden Three flows are too few to judge
beacons([make_flow(t, "10.10.0.21", "198.51.100.23", "80") for t in ["10:00:00", "10:05:00", "10:10:00"]], 5)
%% returns
[]
%% call hidden The same address on two ports is two groups
beacons([make_flow(t, "10.10.0.21", "198.51.100.23", p) for t, p in [("10:00:00", "80"), ("10:05:00", "4444"), ("10:10:00", "80"), ("10:15:00", "4444"), ("10:20:00", "80"), ("10:25:00", "4444")]], 5)
%% returns
[]
%% call hidden One late check-in breaks the rhythm
beacons([make_flow(t, "10.10.0.21", "198.51.100.23", "80") for t in ["10:00:00", "10:05:00", "10:10:00", "10:20:00"]], 5)
%% returns
[]
%% call hidden Across the hour
beacons([make_flow(t, "10.10.0.21", "198.51.100.23", "80") for t in ["09:55:00", "10:00:01", "10:04:59", "10:10:00"]], 2)
%% returns
["10.10.0.21 -> 198.51.100.23:80"]
%% call hidden No flows
beacons([], 5)
%% returns
[]
%% starter
def beacons(flows, tolerance):
    groups = {}
    for row in flows:
        h, m, s = map(int, row["time"].split(":"))
        key = f"{row['src']} -> {row['dst']}:{row['dst_port']}"
        # Add this flow's time, in seconds, to its group
    found = []
    # Check each group's rhythm
    return sorted(found)
%% solution
def beacons(flows, tolerance):
    groups = {}
    for row in flows:
        h, m, s = map(int, row["time"].split(":"))
        key = f"{row['src']} -> {row['dst']}:{row['dst_port']}"
        groups.setdefault(key, []).append(h * 3600 + m * 60 + s)
    found = []
    for key, times in groups.items():
        times.sort()
        gaps = [b - a for a, b in zip(times, times[1:])]
        if len(times) >= 4 and all(abs(g - sum(gaps) / len(gaps)) <= tolerance for g in gaps):
            found.append(key)
    return sorted(found)
%% hint
`groups.setdefault(key, [])` gives the key's list, creating an empty one the first time, so `.append(h * 3600 + m * 60 + s)` can follow directly.
%% hint
For each group, sort its times, make the gaps with `zip(times, times[1:])`, and keep the key when there are at least four times and `all(abs(g - average) <= tolerance for g in gaps)`, where `average` is `sum(gaps) / len(gaps)`.
%% end

%% level l8 | Boss: the firewall engine
Build a small ufw. Write `ufw(rules, defaults, packets)` that returns `"allow"` or `"deny"` for each new connection in `packets`, in order.

- Each rule is a tuple `(direction, action, address, port)`: the direction is `"in"` or `"out"`; the action is `"allow"`, `"deny"` or `"limit"`; the address is `"any"`, one address or a network; the port is a number, or `None` for every port.
- Each packet is a tuple `(time, direction, address, port)`: the time in seconds, and the address at the other end, where the connection comes from for `"in"` and where it goes for `"out"`.
- The first rule with the same direction whose address and port both match decides. If no rule matches, `defaults[direction]` decides.
- A `limit` rule counts every attempt it decides, for each address separately, allowed or not. It answers `"deny"` when this attempt is the sixth or more from that address within 30 seconds, counting this one and the earlier ones at most 30 seconds before it, and `"allow"` otherwise.

`WEB01` holds web01's rules at the end of the module, `DEFAULTS` denies anything they do not allow in either direction, and `THURSDAY` holds Thursday's main connections, in seconds after 09:00. Look at which steps the firewall stops and which it cannot: port 80 is open to everyone, so the `/.env` download still gets through. A firewall cannot fix a website that hands out secrets.
%% config
mode: function
function: ufw
par: 16
%% prelude
WEB01 = [
    ("in", "deny", "203.0.113.52", None),
    ("in", "allow", "any", 80),
    ("in", "allow", "any", 443),
    ("in", "allow", "10.10.0.0/24", 22),
    ("out", "allow", "10.10.0.1", 53),
    ("out", "allow", "10.10.0.31", 3306),
]
DEFAULTS = {"in": "deny", "out": "deny"}
THURSDAY = [
    (0, "in", "10.10.0.7", 22),
    (134, "in", "203.0.113.45", 22),
    (192, "in", "203.0.113.45", 80),
    (344, "in", "198.51.100.77", 22),
    (750, "out", "198.51.100.23", 80),
    (785, "out", "198.51.100.23", 4444),
    (790, "out", "10.10.0.31", 3306),
    (800, "in", "203.0.113.52", 443),
]
LIMITED = [("in", "limit", "any", 22)]
%% call Thursday against the finished rules
ufw(WEB01, DEFAULTS, THURSDAY)
%% returns
["allow", "deny", "allow", "deny", "deny", "deny", "allow", "deny"]
%% call Eight quick tries at a limited SSH port
ufw(LIMITED, DEFAULTS, [(t, "in", "203.0.113.45", 22) for t in range(8)])
%% returns
["allow", "allow", "allow", "allow", "allow", "deny", "deny", "deny"]
%% call hidden Thursday's four SSH connections stay under the limit
ufw(LIMITED, DEFAULTS, [(t, "in", "203.0.113.45", 22) for t in (134, 139, 150, 157)])
%% returns
["allow", "allow", "allow", "allow"]
%% call hidden Denied attempts still count
ufw(LIMITED, DEFAULTS, [(t, "in", "203.0.113.45", 22) for t in (0, 1, 2, 3, 4, 5, 31)])
%% returns
["allow", "allow", "allow", "allow", "allow", "deny", "deny"]
%% call hidden Thirty quiet seconds later it may try again
ufw(LIMITED, DEFAULTS, [(t, "in", "203.0.113.45", 22) for t in (0, 1, 2, 3, 4, 5, 36)])
%% returns
["allow", "allow", "allow", "allow", "allow", "deny", "allow"]
%% call hidden Each address is counted separately
ufw(LIMITED, DEFAULTS, [(t, "in", "203.0.113.45" if t % 2 == 0 else "203.0.113.46", 22) for t in range(10)])
%% returns
["allow", "allow", "allow", "allow", "allow", "allow", "allow", "allow", "allow", "allow"]
%% call hidden The office rule comes first, so the limit never sees Chidi
ufw([("in", "allow", "10.10.0.0/24", 22)] + LIMITED, DEFAULTS, [(t, "in", "10.10.0.7", 22) for t in range(8)])
%% returns
["allow", "allow", "allow", "allow", "allow", "allow", "allow", "allow"]
%% call hidden Only the attempts a limit rule decides are counted
ufw([("in", "allow", "any", 80)] + LIMITED, DEFAULTS, [(t, "in", "203.0.113.45", 80) for t in range(5)] + [(5, "in", "203.0.113.45", 22)])
%% returns
["allow", "allow", "allow", "allow", "allow", "allow"]
%% call hidden A rule for the other direction does not match
ufw([("in", "allow", "any", 80)], DEFAULTS, [(0, "out", "198.51.100.23", 80)])
%% returns
["deny"]
%% call hidden Outgoing allowed by default
ufw([("in", "deny", "any", None)], {"in": "deny", "out": "allow"}, [(0, "out", "198.51.100.23", 4444), (1, "in", "10.10.0.7", 22)])
%% returns
["allow", "deny"]
%% call hidden A network rule for traffic going out
ufw([("out", "allow", "10.10.0.0/24", None)], DEFAULTS, [(0, "out", "10.10.0.31", 3306), (1, "out", "10.10.1.31", 3306)])
%% returns
["allow", "deny"]
%% call hidden No packets
ufw(WEB01, DEFAULTS, [])
%% returns
[]
%% starter
import ipaddress

def ufw(rules, defaults, packets):
    attempts, answers = {}, []
    for time, direction, address, port in packets:
        answer = defaults[direction]
        # Find the first matching rule; handle limit rules
        answers.append(answer)
    return answers
%% solution
import ipaddress

def ufw(rules, defaults, packets):
    attempts, answers = {}, []
    for time, direction, address, port in packets:
        answer = defaults[direction]
        for i, (rule_dir, action, where, rule_port) in enumerate(rules):
            inside = where == "any" or ipaddress.ip_address(address) in ipaddress.ip_network(where)
            if rule_dir == direction and inside and rule_port in (None, port):
                answer = action
                if action == "limit":
                    recent = [t for t in attempts.get((i, address), []) if time - t <= 30] + [time]
                    attempts[(i, address)] = recent
                    answer = "deny" if len(recent) >= 6 else "allow"
                break
        answers.append(answer)
    return answers
%% hint
Start each packet with `answer = defaults[direction]`, then loop over `enumerate(rules)` so you know each rule's number. The first rule whose direction, address (as in level 3) and port all match sets `answer` and ends the loop with `break`.
%% hint
For a `limit` rule, keep a list of attempt times for each `(rule number, address)` pair, as fail2ban did in level 6: drop times more than 30 seconds old, add this one, and answer `"deny"` when the list holds 6 or more.
%% end
