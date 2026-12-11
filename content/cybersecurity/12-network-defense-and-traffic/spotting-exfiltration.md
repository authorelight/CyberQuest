---
title: "Spotting Exfiltration: Data Going Out"
---
Every lesson in this module so far has watched traffic coming **in**. The most expensive moment on Thursday went the other way. At 09:12:30 the shop server sent 48,210 bytes to `198.51.100.23`, an address it had never talked to before, and half a minute later it opened a connection to the same address on port 4444. The hosting company's monitoring raised alert A-1005, "Outbound to unknown address", and nobody read it until you did in Module 5.

Data leaving an organisation without permission is called **exfiltration**. This lesson teaches the signs, in flows and in DNS, and why a server that starts conversations deserves a close look.

## What normal looks like for a server

A web server spends its day **answering**. Customers start conversations with it; it replies. The conversations it starts itself go to a short list of places it needs: the database, the DNS server, the update servers. So the first question about any server is simple: who did it start talking to?

```shell sim label="Analyst workstation"
cut -d, -f2- evidence/flows.csv | grep "^10.10.0.21"
```

`cut -d, -f2-` keeps every column from the second onwards, so each line starts with the source address, and `grep "^10.10.0.21"` keeps the lines where the source is web01; `^` means "at the start of the line".

%% file flows.csv
time,src,dst,dst_port,proto,bytes
09:00:02,10.10.0.7,10.10.0.21,443,tcp,5120
09:01:15,10.10.0.9,10.10.0.21,443,tcp,7340
09:02:14,203.0.113.45,10.10.0.21,22,tcp,3400
09:03:10,203.0.113.45,10.10.0.21,80,tcp,1210
09:04:01,203.0.113.45,10.10.0.21,80,tcp,2210
09:05:44,198.51.100.77,10.10.0.21,22,tcp,18300
09:07:20,198.51.100.77,10.10.0.21,80,tcp,1893
09:09:00,10.10.0.21,10.10.0.31,3306,tcp,6400
09:12:30,10.10.0.21,198.51.100.23,80,tcp,48210
09:13:05,10.10.0.21,198.51.100.23,4444,tcp,920
%% end

```python run
import csv

started, answered = set(), set()
for row in csv.DictReader(open("flows.csv")):
    if row["src"] == "10.10.0.21":
        started.add(row["dst"])
    elif row["dst"] == "10.10.0.21":
        answered.add(row["src"])
print("web01 answered:", sorted(answered))
print("web01 started: ", sorted(started))
```

Web01 answered five different addresses, which is its job. It started conversations with two: the database, which it needs, and `198.51.100.23`, which it has no reason to know. Now put each outgoing flow next to a list of known destinations:

```python run
import csv

KNOWN = {("10.10.0.31", "3306"): "the database", ("10.10.0.1", "53"): "DNS"}
for row in csv.DictReader(open("flows.csv")):
    if row["src"] == "10.10.0.21":
        where = f"{row['dst']}:{row['dst_port']}"
        label = KNOWN.get((row["dst"], row["dst_port"]), "NEW")
        print(row["time"], f"{where:20}", f"{int(row['bytes']):6} bytes", label)
```

`KNOWN.get(key, "NEW")` looks the destination up and answers `"NEW"` when it is not on the list. A brand-new destination is the strongest single sign that something has changed, and port 4444 makes it stronger: it is not a port any normal service uses, and attack tools often pick it by default.

| Sign | Why it matters |
| --- | --- |
| A destination the server has never used | servers talk to the same few places every day |
| An unusual port, such as 4444 | normal services use well-known ports |
| A server **starting** the conversation | servers mostly answer |
| More data than usual, or at an odd hour | copying takes bytes, and attackers like quiet times |
| Connections at a steady rhythm | programs call home on a timer; people do not |

## How much, and of what?

48,210 bytes sounds small. Set it beside the kind of data the shop holds, using one of the invented test customers from Module 11:

```python run
sent = 48_210
row = "Test Account A,0800 555 0101,1 Test Street Ikeja Lagos\n"
print(f"one customer row is {len(row)} bytes")
print(f"{sent:,} bytes could hold about {sent // len(row)} rows like it")
```

`{sent:,}` prints the number with a comma between the thousands, and `//` divides and drops the remainder.

Nearly nine hundred customers' names, phone numbers and addresses would fit in that one transfer. Whether they did is a different question, and the flow cannot answer it: a flow records **how much, when and where**, never **what**. To know what left, you need the packets, the attacker's program or the server's own logs. Keep that limit in mind when you write findings: "48 KB was sent to an unknown address" is a fact; "customer data was stolen" is, so far, a guess.

## A rhythm that gives it away

Look at the server's live connections and a few packets:

```shell sim label="Web server" host="web01"
ss -tnp
sudo tcpdump -n -c 4
```

At 09:16 web01 fetches `/x.sh` from `198.51.100.23` again, then tries port 4444 again a second later. Remember the cron job from Module 2: every five minutes it runs `/tmp/.cache/update.sh`, which now downloads the attacker's program and runs it, and the program calls home. Malware that checks in on a timer like this is said to **beacon**, and its regularity gives it away. Compare what an hour of these calls would look like with a person visiting a news site:

```python run
from statistics import mean, pstdev

def rhythm(times):
    gaps = [b - a for a, b in zip(times, times[1:])]
    return mean(gaps), pstdev(gaps)

beacon = [0, 301, 599, 902, 1200, 1499, 1801, 2100, 2402, 2699, 3001, 3300]
person = [0, 41, 380, 395, 1220, 1830, 1845, 3100]
for name, times in [("web01 to 198.51.100.23", beacon), ("a person reading news", person)]:
    average, spread = rhythm(times)
    print(f"{name:23} every {average:5.0f} s, give or take {spread:3.0f} s")
```

`zip(times, times[1:])` pairs each time with the next one, so `b - a` is each gap. `pstdev()` from the `statistics` module measures how far the gaps usually stray from their average: small for a machine, large for a person.

The beacon calls every 300 seconds, give or take 2. The person's gaps vary as much as they average. Some malware adds random delays to hide its rhythm, so treat regularity as a clue, never as proof either way.

%% redteam Hiding in DNS
When a company blocks unusual outgoing connections, attackers turn to the one service every machine must use: DNS. Data is written into the **names** being looked up, such as `krsxg5baifrwg33v.t1.tunnel.example`. Each question travels through the company's own DNS server to the attacker's, which owns `tunnel.example` and reads the data out of the names. It is slow, but almost nothing blocks it.
%% end

## Data hidden in names

Here is how a piece of data becomes a DNS name. Base32, the same encoding as the one-time-code secrets in Module 11, turns bytes into letters and digits that are allowed in names:

```python run
import base64

data = b"Test Account A,0800 555 0101"
label = base64.b32encode(data).decode().lower().rstrip("=")
print(len(label), "characters")
print(label + ".t1.tunnel.example")
```

The `b` before the quotes makes `data` **bytes**, the raw form that encodings work on, and `.decode()` turns the result back into ordinary text. DNS ignores capitals, so the label is made lower case, and `.rstrip("=")` removes the padding base32 adds at the end. One part of a DNS name, the text between two dots, may hold at most 63 characters, so a whole file is cut into hundreds of pieces and sent as hundreds of lookups.

Two things give such names away: their first part is **long**, and it looks **random**. Randomness can be measured with **entropy**, the average number of bits of surprise in each character. Names people choose use few characters, often repeated, and score low; encoded data uses many and scores high:

```python run
import math
from collections import Counter

def entropy(text):
    counts = Counter(text)
    return sum(n / len(text) * math.log2(len(text) / n) for n in counts.values())

print("entropy  length  name")
for name in ["www", "mail", "fonts", "tundemart-staff-login", "d3f8a9b2c1e4f5a6b7c8",
             "krsxg5baifrwg33vnz2caqjmga4dambagu2tkibqgeydc"]:
    print(f"{entropy(name):7.2f}  {len(name):6}  {name}")
```

`Counter(text)` counts each character, and `math.log2()` is the logarithm in base 2. You do not need the formula by heart; what matters is that the score rises as text looks more random.

Readable names score low and the encoded data scores highest. But look at the middle: the long phishing name and `d3f8a9b2c1e4f5a6b7c8`, the kind of random label a content-delivery network (CDN) gives the servers that deliver fonts and pictures, score almost as high. Entropy rises with length, and some honest services use random names, so on its own it would raise the false alarms you met in lesson 3. Detectors combine it with the label's length and with how many **different** labels one domain receives: a tunnel sends hundreds, each one new, while a CDN repeats the same few.

TundeMart's own DNS log, which you read in Module 3, has nothing like this:

```shell sim label="Analyst workstation"
cat evidence/dns.log
```

Every name is short and readable. The phishing domain is suspicious for other reasons, but it is not a tunnel.

%% blueteam What to do when data is leaving
Do not unplug the server in a panic. Write down what you see, with times, and tell the people running the response, Zainab here. Blocking the address, with `sudo ufw insert 1 deny out to 198.51.100.23`, stops the leak but also tells the attacker you have seen them, and they may have other ways in. Containment is a decision for the incident response plan in Module 14, made with everyone who needs to know.
%% end

%% question q-exfil-signs | multi
For TundeMart's web server, which of these are warning signs?
%% choice correct
Its first-ever connection to an address on the internet
%% choice correct
A connection to port 4444
%% choice correct
Connections to the same address every 300 seconds, give or take two
%% choice
Thousands of answers to customers on port 443
%% choice
Regular connections to the database on port 3306
%% explain
A new destination, an unusual port and a machine-like rhythm all suggest a program calling home. Answering customers is the server's job, and the database is one of the few places it is meant to start conversations with.
%% end

%% question q-exfil-gaps | predict
What does this print?

```python
times = [0, 301, 599, 902]
print([b - a for a, b in zip(times, times[1:])])
```
%% answer
[301, 298, 303]
%% explain
`times[1:]` is `[301, 599, 902]`, so `zip` pairs `(0, 301)`, `(301, 599)` and `(599, 902)`, and each subtraction gives one gap. Three gaps, all close to 300: a beacon's rhythm.
%% end

%% question q-exfil-flow | choice
A flow says web01 sent 48,210 bytes to `198.51.100.23` at 09:12:30. What does it tell you?
%% choice correct
How much was sent, when and to where, but not what the bytes contained
%% choice
That customer data was stolen
%% choice
The name of the program that sent the data
%% choice
Nothing useful, because 48 KB is too small to matter
%% explain
Flows are the phone bill, not the recording. They show that something left and how much, which is enough to raise the alarm, but proving what left needs packets, the attacker's program or the server's own logs. And 48 KB can hold hundreds of customer records.
%% end

## Your turn

%% exercise ex-exfil-new | New destinations
Write `new_destinations(rows, server, known)`. `rows` are flow dictionaries with text values (`"src"`, `"dst"`, `"dst_port"`, ...), `server` is an address and `known` is a set of strings such as `"10.10.0.31:3306"`. Return a sorted list, without repeats, of the `"address:port"` strings that `server` started connections to and that are not in `known`.
%% starter
def new_destinations(rows, server, known):
    found = set()
    # Flows where the server is the source, to a destination not in known
    return sorted(found)
%% solution
def new_destinations(rows, server, known):
    found = set()
    for row in rows:
        where = f"{row['dst']}:{row['dst_port']}"
        if row["src"] == server and where not in known:
            found.add(where)
    return sorted(found)
%% tests
import csv
rows = list(csv.DictReader(open("flows.csv")))
expect(new_destinations(rows, "10.10.0.21", {"10.10.0.31:3306", "10.10.0.1:53"}), ["198.51.100.23:4444", "198.51.100.23:80"], "Thursday's flows")
expect(new_destinations(rows, "10.10.0.21", set()), ["10.10.0.31:3306", "198.51.100.23:4444", "198.51.100.23:80"], "nothing known yet")
expect(new_destinations(rows, "10.10.0.7", set()), ["10.10.0.21:443"], "Chidi's laptop visiting the shop")
twice = [{"src": "a", "dst": "b", "dst_port": "80"}, {"src": "a", "dst": "b", "dst_port": "80"}]
expect(new_destinations(twice, "a", set()), ["b:80"], "repeated flows count once")
%% hint
Build `where = f"{row['dst']}:{row['dst_port']}"` for each row, and keep it when `row["src"] == server and where not in known`.
%% hint
A set ignores repeats, so `found.add(where)` and `return sorted(found)` give each destination once, in order.
%% end

%% exercise ex-exfil-beacon | Does it beat like a clock?
Write `looks_like_beacon(times, tolerance)`. `times` are connection times in seconds, in order. Return `True` if there are **at least four** connections and every gap between neighbours is within `tolerance` seconds of the average gap; otherwise return `False`.
%% starter
def looks_like_beacon(times, tolerance):
    if len(times) < 4:
        return False
    gaps = [b - a for a, b in zip(times, times[1:])]
    # Compare every gap with the average gap
%% solution
def looks_like_beacon(times, tolerance):
    if len(times) < 4:
        return False
    gaps = [b - a for a, b in zip(times, times[1:])]
    average = sum(gaps) / len(gaps)
    return all(abs(gap - average) <= tolerance for gap in gaps)
%% tests
expect(looks_like_beacon([0, 301, 599, 902, 1200, 1499], 5), True, "every five minutes, give or take")
expect(looks_like_beacon([0, 41, 380, 395, 1220, 1830], 60), False, "a person browsing")
expect(looks_like_beacon([0, 300, 600], 5), False, "too few to judge")
expect(looks_like_beacon([0, 60, 120, 240], 10), False, "one gap twice as long")
expect(looks_like_beacon([0, 60, 120, 180], 0), True, "a perfect clock")
%% hint
`abs(gap - average)` is how far one gap strays from the average, whichever way.
%% hint
`all(abs(gap - average) <= tolerance for gap in gaps)` is `True` only if every gap is close enough.
%% end

%% exercise ex-exfil-dns | Challenge: spot a DNS tunnel
Write `tunnel_suspects(queries, min_length, min_count)`. Each query is a DNS name such as `"krsxg5baifrwg33v.t1.tunnel.example"`. Its **domain** is its last two parts (`"tunnel.example"`) and its **first label** is the part before the first dot. Return a sorted list of the domains that received at least `min_count` **different** first labels that are each at least `min_length` characters long.
%% starter
def tunnel_suspects(queries, min_length, min_count):
    labels = {}
    for name in queries:
        parts = name.lower().split(".")
        domain = ".".join(parts[-2:])
        # Collect the long first labels for each domain
    return sorted(domain for domain, seen in labels.items() if len(seen) >= min_count)
%% solution
def tunnel_suspects(queries, min_length, min_count):
    labels = {}
    for name in queries:
        parts = name.lower().split(".")
        domain = ".".join(parts[-2:])
        if len(parts[0]) >= min_length:
            labels.setdefault(domain, set()).add(parts[0])
    return sorted(domain for domain, seen in labels.items() if len(seen) >= min_count)
%% tests
Q = ["www.tundemart.example", "fonts.cdn.example", "mail.tundemart.example",
     "krsxg5baifrwg33vnz2caqjm.t1.tunnel.example", "ga4dambagu2tkibqgeydc.t2.tunnel.example",
     "mzxw6ytboi2dqmrsgq3dmnzy.t3.tunnel.example", "tundemart-staff-login.example"]
expect(tunnel_suspects(Q, 16, 3), ["tunnel.example"], "three long, different labels")
expect(tunnel_suspects(Q, 16, 4), [], "not enough of them")
cdn = ["d3f8a9b2c1e4f5a6b7c8.cdn.example"] * 10
expect(tunnel_suspects(cdn, 16, 3), [], "the same long label many times is a cache, not a tunnel")
expect(tunnel_suspects(["AAAAAAAAAAAAAAAAAAAA.x.Tunnel.Example", "aaaaaaaaaaaaaaaaaaaa.y.tunnel.example"], 16, 2), [], "capitals do not make a label different")
expect(tunnel_suspects([], 16, 1), [], "no queries")
%% hint
`labels.setdefault(domain, set())` returns the domain's set, creating an empty one the first time, so `.add(parts[0])` can follow directly.
%% hint
Only add the first label when `len(parts[0]) >= min_length`. The `return` line in the starter already keeps the domains with enough different labels.
%% end

## What you learned

- **Exfiltration** is data leaving without permission. Watch what your servers **start**: a web server mostly answers, and talks to a short, known list of places.
- Warning signs: a new destination, an unusual port such as 4444, unusual volume or timing, and a steady rhythm.
- Flows tell you how much, when and where, never what. Write findings that say only what the evidence shows.
- Malware **beacons** on a timer, so its gaps are regular; a person's are not.
- **DNS tunnelling** hides data in long, random-looking names; length, entropy and many different labels for one domain give it away.
