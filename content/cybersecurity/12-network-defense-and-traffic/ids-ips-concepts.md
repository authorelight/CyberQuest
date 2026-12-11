---
title: "Detecting and Blocking: IDS, IPS and Rate Limits"
---
Nobody at TundeMart knew the shop was down on Saturday until customers started sending WhatsApp messages. The hosting company's monitoring, whose alerts you read in Module 5, raised six alerts on Thursday. On Saturday it raised none. It had rules for password guessing and secret files, but not one for "this address is sending 28 requests a second". Even the secret-file rule stayed quiet: the scanner did ask for `/.env`, but the overloaded shop answered `502`, so nothing was served.

```shell sim label="Analyst workstation"
cat evidence/alerts.json
```

This lesson is about the systems that watch traffic and decide whether something is wrong: how they recognise trouble, why they make mistakes, and how they can stop an attack as well as report it.

## Alarms and guards

An **intrusion detection system (IDS)** watches traffic or logs and raises an alert when something looks wrong. It is a camera: it records and warns, but stops nothing. An **intrusion prevention system (IPS)** sits in the path of the traffic and can act: drop a request, block an address, slow a client down. It is a guard at the door.

| | Sees | Example |
| --- | --- | --- |
| Network-based (NIDS, NIPS) | packets on the wire, for many machines | a box beside the router that reads every packet |
| Host-based (HIDS, HIPS) | one machine's logs and activity | the hosting company's monitoring on web01; fail2ban, later in this lesson |

There are two ways to decide that something is wrong: compare it with known bad patterns, called **signatures**, or compare it with what is normal, using **thresholds** and baselines. Good systems use both.

## Signatures, and why they decode first

A signature is a pattern known to mean trouble, such as the name of an attack tool or a piece of SQL injection. Here are Thursday's attack requests from the web log, as the server logged them:

%% file access.log
10.10.0.7 - - [12/Mar/2026:09:00:02 +0100] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.7 - - [12/Mar/2026:09:00:03 +0100] "GET /css/shop.css HTTP/1.1" 200 2048 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.9 - - [12/Mar/2026:09:01:15 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:01:40 +0100] "POST /cart/add HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
203.0.113.45 - - [12/Mar/2026:09:03:10 +0100] "GET /admin HTTP/1.1" 403 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:11 +0100] "GET /backup.zip HTTP/1.1" 404 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:12 +0100] "GET /.env HTTP/1.1" 200 88 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:04:01 +0100] "GET /api/products?id=3%27%20OR%20%271%27=%271 HTTP/1.1" 500 431 "-" "sqlmap/1.8"
203.0.113.45 - - [12/Mar/2026:09:04:02 +0100] "GET /api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users HTTP/1.1" 500 431 "-" "sqlmap/1.8"
198.51.100.77 - - [12/Mar/2026:09:07:20 +0100] "GET /search?q=%3Cscript%3Ealert(1)%3C/script%3E HTTP/1.1" 200 1893 "-" "Mozilla/5.0 (Windows NT 10.0)"
10.10.0.9 - - [12/Mar/2026:09:08:05 +0100] "GET /login HTTP/1.1" 200 3011 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:08:30 +0100] "POST /login HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
%% end

```python run
from urllib.parse import unquote

for line in open("access.log"):
    if "sqlmap" in line:
        request = line.split('"')[1]
        print("as logged:", request)
        print("decoded:  ", unquote(request))
```

`line.split('"')[1]` takes the text between the first pair of double quotes, the request itself. `unquote()` turns codes such as `%20` (a space) and `%27` (a quote mark) back into the characters they stand for.

A signature looking for `UNION SELECT` would not find it in the logged text, because the space is written `%20`. Attackers encode their requests on purpose, sometimes twice, to slip past signatures that do not decode first. So a good IDS **normalises** the text before matching: decode it, make it lower case, then compare. Here are four signatures run over both web logs:

%% file access-0307.log
198.51.100.140 - - [07/Mar/2026:08:05:12 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
198.51.100.140 - - [07/Mar/2026:08:05:40 +0100] "POST /cart/add HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
203.0.113.52 - - [07/Mar/2026:08:12:30 +0100] "GET /admin HTTP/1.1" 403 162 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:12:30 +0100] "GET /admin.php HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:12:30 +0100] "GET /administrator/ HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:12:31 +0100] "GET /backup HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
198.51.100.31 - - [07/Mar/2026:08:12:31 +0100] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X)"
203.0.113.52 - - [07/Mar/2026:08:21:07 +0100] "GET /backup.zip HTTP/1.1" 504 176 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:21:07 +0100] "GET /backup.tar.gz HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
198.51.100.31 - - [07/Mar/2026:08:21:07 +0100] "GET /products?category=oil HTTP/1.1" 504 176 "-" "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X)"
203.0.113.52 - - [07/Mar/2026:08:21:08 +0100] "GET /.env HTTP/1.1" 502 166 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:21:08 +0100] "GET /.git/config HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
198.51.100.152 - - [07/Mar/2026:08:21:08 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 13)"
203.0.113.52 - - [07/Mar/2026:08:21:08 +0100] "GET /wp-login.php HTTP/1.1" 504 176 "-" "python-requests/2.31.0"
198.51.100.152 - - [07/Mar/2026:08:21:09 +0100] "POST /cart/add HTTP/1.1" 502 166 "-" "Mozilla/5.0 (Android 13)"
203.0.113.52 - - [07/Mar/2026:08:21:09 +0100] "GET /config.php.bak HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:09:38:29 +0100] "GET /zz_old HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
198.51.100.9 - - [07/Mar/2026:09:41:02 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
%% end

```python run
from urllib.parse import unquote

SIGNATURES = {
    "sql injection": "union select",
    "attack tool": "sqlmap",
    "secret file": "/.env",
    "source code": "/.git/",
}
for name in ["access-0307.log", "access.log"]:
    for line in open(name):
        text = unquote(line).lower()
        found = [sig for sig, pattern in SIGNATURES.items() if pattern in text]
        if found:
            print(f"{name:16} {line.split()[0]:13} {found}")
```

`.items()` gives each signature's name and pattern together, and the list comprehension keeps the names whose pattern appears in the line.

## When the alarm is wrong

Make a signature too broad and it fires on innocent traffic. Make it too narrow and it misses the attack. Watch what happens to three customer searches:

```python run
from urllib.parse import unquote

requests = ["/search?q=select%20basmati%20rice", "/search?q=palm%20oil",
            "/search?q=union%20foods%20groundnut%20oil",
            "/api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users"]
for pattern in ["select", "union", "union select"]:
    hits = [r for r in requests if pattern in unquote(r).lower()]
    print(f"{pattern!r:15} matches {len(hits)}: {[unquote(r)[:28] for r in hits]}")
```

`{pattern!r}` prints the pattern with quote marks around it, and `[:28]` shortens each request so the line fits.

Every alert is one of four outcomes:

| | Something bad happened | Nothing bad happened |
| --- | --- | --- |
| **Alert raised** | true positive | **false positive**: a wasted look |
| **No alert** | **false negative**: a missed attack | true negative |

False negatives are dangerous, but false positives are dangerous too: an analyst who receives fifty false alarms a day stops reading them, and misses the real one on day ten. This is called **alert fatigue**, and tuning rules to avoid it is a large part of a security analyst's job.

Notice that Thursday's most damaging moment, the login with Emeka's real password, contained no attack pattern at all. Alert A-1003 caught it another way: the login came from a network that account had never used. That is the second way of deciding, comparing with what is normal.

## Thresholds: catching a flood

A flood has no bad pattern in it; `/backup.zip` is a reasonable thing to ask for once. What gives it away is the **rate**. Compare Saturday's scanner with the busiest real customer:

```python run
scanner = 28 * 60                      # requests a minute
busiest_customer = 19 / 10             # the most any customer sent in a 10-minute window, per minute
limit = 300                            # the alert rule: more than this from one address in a minute

print(f"scanner {scanner} a minute, busiest customer {busiest_customer:.1f} a minute")
print(f"the rule fires {limit / 28:.1f} seconds into the scan, at about 08:12:41")
```

A limit of 300 a minute sits far above any real shopper and far below the scan, so it would have fired within seconds instead of waiting for WhatsApp. Leave plenty of room, though: one address is not always one person. A university, an office or a mobile network can put thousands of people behind a single address.

## From alarm to guard

The SSH log on web01 shows what an automatic guard can do with password guessing. **fail2ban** is a small host-based IPS: it reads the log, counts failures from each address, and adds a firewall rule against any address that fails too often. Here is its logic, with the common settings of five failures in ten minutes, on Thursday's log:

%% file auth.log
Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2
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
Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2
%% end

```python run
import re
from datetime import datetime

failures, banned = {}, {}
for line in open("auth.log"):
    m = re.search(r"^(\w+ +\d+ [\d:]+) .*Failed password for .* from (\S+)", line)
    if not m:
        continue
    when = datetime.strptime("2026 " + m.group(1), "%Y %b %d %H:%M:%S")
    address = m.group(2)
    recent = [t for t in failures.get(address, []) if (when - t).total_seconds() <= 600] + [when]
    failures[address] = recent
    if len(recent) >= 5 and address not in banned:
        banned[address] = when
print("banned:", {a: str(t.time()) for a, t in banned.items()})
print("failures:", {a: len(t) for a, t in failures.items()})
```

`datetime.strptime()` reads the log's time; the year is added because the log leaves it out. `(when - t).total_seconds()` is the gap between two times in seconds, so the list keeps only failures from the last ten minutes, plus this one.

In fail2ban's settings file, `/etc/fail2ban/jail.local`, the same rule takes four lines; `bantime` is how long the ban lasts:

```
[sshd]
enabled  = true
maxretry = 5
findtime = 10m
bantime  = 1h
```

fail2ban would have banned `203.0.113.45` at 09:02:24, after its fifth wrong password. It would **not** have stopped `198.51.100.77`, which failed once and then logged in. Rate limits stop guessing. They cannot stop someone who already has the password; that is the job of the second factor from Module 11.

ufw has a simpler built-in limit: it refuses an address that opens six or more connections in 30 seconds. If SSH must stay open to the internet, it is the least you should do:

```shell sim label="Web server" host="web01"
sudo ufw limit 22/tcp
sudo ufw status
```

Count the right thing, though. On Thursday `203.0.113.45` tried eight passwords over only four connections, because SSH allows several tries on one connection. `ufw limit` would not have noticed; fail2ban, which counts failures, would.

## Rate limiting the shop

For the web shop, the guard belongs in nginx. A **rate limit** lets each address make a steady number of requests and refuses the rest with `429 Too Many Requests`. It works like a bucket of tokens: each address starts with a full bucket of 20, every request takes one, and the bucket refills at 5 tokens a second. A person clicking around never empties it; a script does in a second.

```python run
def bucket(times, rate, burst):
    tokens, last, answers = burst, 0.0, []
    for t in times:
        tokens = min(burst, tokens + (t - last) * rate)
        last = t
        if tokens >= 1:
            tokens -= 1
            answers.append("ok")
        else:
            answers.append("429")
    return answers

scanner = [i / 28 for i in range(28 * 3)]         # 28 requests a second for 3 seconds
shopper = [0.0, 0.4, 0.9, 1.5, 6.0, 6.2]           # a person clicking through pages
for who, times in [("scanner", scanner), ("shopper", shopper)]:
    answers = bucket(times, rate=5, burst=20)
    print(f"{who}: {answers.count('ok')} of {len(times)} requests allowed")
```

Each time a request arrives, the bucket gains `rate` tokens for every second since the last one, never more than `burst`. `min()` keeps it from overflowing. The scanner gets its first 20 requests and then 5 a second; the shopper never notices. In nginx, Chidi's version is three lines:

```
limit_req_zone $binary_remote_addr zone=perclient:10m rate=5r/s;
limit_req zone=perclient burst=20 nodelay;
limit_req_status 429;
```

`$binary_remote_addr` means "one bucket per address", and `10m` sets aside 10 megabytes of memory to remember them all. nginx calls its design a leaky bucket, but with `nodelay` it behaves like the token bucket above: a burst, then a steady rate. With this in place on Saturday, the scan would have crawled along at 5 requests a second, which the database could have handled, and customers would never have known it was there.

%% redteam Staying under the threshold
Attackers know about thresholds. A patient one scans "low and slow": two requests a minute, from many addresses, over days, with a normal browser's user agent instead of `python-requests`. No rate rule catches that. This is why defenders combine thresholds with signatures, baselines and the cheap "not found" page: the aim is not to catch every scan, but to make sure no scan can hurt.
%% end

%% blueteam Watch before you block
A wrong IPS rule does the attacker's work for them: it blocks real customers. Run new rules in **detect only** mode first, as you did with the report-only Content Security Policy in Module 10. Read a week of alerts, adjust the rule until it stays quiet on normal days, and only then let it block.
%% end

%% question q-ids-guard | choice
Which of these is acting as an IPS rather than an IDS?
%% choice correct
fail2ban adding a firewall rule against an address after its fifth failed password
%% choice
The hosting company's monitoring writing an alert to `alerts.json`
%% choice
A dashboard that turns red when the shop answers many `5xx` errors
%% choice
An analyst reading the web log on Monday morning
%% explain
An IPS acts on what it sees: it blocks, drops or slows traffic. The monitoring, the dashboard and the analyst all detect and report, which is what an IDS does.
%% end

%% question q-ids-decode | predict
What does this print?

```python
from urllib.parse import unquote
request = "/api/products?id=3%27%20OR%20%271%27=%271"
print("' or '1'='1" in request.lower(), "' or '1'='1" in unquote(request).lower())
```
%% answer
False True
%% explain
In the logged text the quote marks and spaces are written as `%27` and `%20`, so the pattern is not found. After `unquote()` the request reads `/api/products?id=3' OR '1'='1`, and the lower-case pattern matches.
%% end

%% question q-ids-false | multi
Which of these are **false positives**?
%% choice correct
A "SQL injection" alert on a customer who searched for "select basmati rice"
%% choice correct
An IPS blocking Zainab's stock-taking script, which checks 400 product pages a minute from the office
%% choice
No alert at all during Saturday's scan, which took the shop offline
%% choice
Alert A-1003 for Emeka's account logging in from a network it had never used
%% choice
No alert for a customer buying rice
%% explain
A false positive is an alarm, or a block, when nothing bad happened. Saturday's silence was a false negative, a missed attack; A-1003 was a true positive; and silence for a normal purchase is a true negative. Zainab's script shows why rules need exceptions for known, trusted sources.
%% end

## Your turn

%% exercise ex-ids-signatures | Match the signatures
Write `signature_hits(line, signatures)`. `signatures` maps a name to a lower-case pattern. Decode the line with `unquote()`, make it lower case, and return a **sorted** list of the names whose pattern appears in it.
%% starter
from urllib.parse import unquote

def signature_hits(line, signatures):
    text = unquote(line).lower()
    # Keep the names whose pattern is in text
%% solution
from urllib.parse import unquote

def signature_hits(line, signatures):
    text = unquote(line).lower()
    return sorted(name for name, pattern in signatures.items() if pattern in text)
%% tests
SIGS = {"sql injection": "union select", "attack tool": "sqlmap", "secret file": "/.env", "source code": "/.git/"}
log = open("access.log").read().splitlines()
expect(signature_hits(log[8], SIGS), ["attack tool", "sql injection"], "Thursday's UNION request")
expect(signature_hits(log[6], SIGS), ["secret file"], "the .env download")
expect(signature_hits(log[2], SIGS), [], "a customer's rice page")
expect(signature_hits("GET /%2Egit/config", SIGS), ["source code"], "an encoded dot")
expect(signature_hits("GET /search?q=Union%20Select%20Rice", SIGS), ["sql injection"], "capitals and encoding together")
%% hint
`signatures.items()` gives `(name, pattern)` pairs. Keep a name when `pattern in text`.
%% hint
`sorted(name for name, pattern in signatures.items() if pattern in text)` builds and sorts the list in one go.
%% end

%% exercise ex-ids-threshold | Too many in one window
Write `flood_sources(events, window, limit)`. `events` is a list of `(second, address)` pairs. Split time into windows of `window` seconds (window number `second // window`) and return a sorted list of the addresses that sent **more than** `limit` requests in any one window.
%% starter
from collections import Counter

def flood_sources(events, window, limit):
    counts = Counter()
    # Count each (address, window number) pair
%% solution
from collections import Counter

def flood_sources(events, window, limit):
    counts = Counter()
    for second, address in events:
        counts[(address, second // window)] += 1
    return sorted({address for (address, w), n in counts.items() if n > limit})
%% tests
scan = [(i / 28, "203.0.113.52") for i in range(28 * 3)]
shop = [(0.0, "198.51.100.140"), (20.0, "198.51.100.140"), (45.0, "198.51.100.31")]
expect(flood_sources(scan + shop, 60, 300), [], "84 requests is under 300 a minute")
expect(flood_sources(scan + shop, 1, 20), ["203.0.113.52"], "28 a second is over 20 a second")
expect(flood_sources(shop, 60, 1), ["198.51.100.140"], "two in the same minute")
expect(flood_sources([(59, "a"), (60, "a")], 60, 1), [], "split across two windows")
expect(flood_sources([(1, "a"), (2, "a"), (3, "b"), (4, "b"), (5, "b")], 10, 2), ["b"], "exactly the limit is allowed")
expect(flood_sources([], 60, 10), [], "no traffic")
%% hint
Count with the pair `(address, second // window)` as the key, so each address gets a separate count in each window.
%% hint
`counts.items()` gives `((address, window_number), count)`. Collect the addresses with `count > limit` in a set, so each appears once, then sort it.
%% end

%% exercise ex-ids-bucket | Challenge: a token bucket
Write `token_bucket(times, rate, burst)` for one address. The bucket starts full with `burst` tokens. For each request time in `times` (seconds, in order), first add `(time - previous time) * rate` tokens, never going above `burst`; the previous time starts at `0`. If at least one token is left, take one and answer `"allow"`; otherwise answer `"reject"`. Return the list of answers.
%% starter
def token_bucket(times, rate, burst):
    tokens, last, answers = burst, 0, []
    for t in times:
        # Refill, then allow or reject
        pass
    return answers
%% solution
def token_bucket(times, rate, burst):
    tokens, last, answers = burst, 0, []
    for t in times:
        tokens = min(burst, tokens + (t - last) * rate)
        last = t
        if tokens >= 1:
            tokens -= 1
            answers.append("allow")
        else:
            answers.append("reject")
    return answers
%% tests
expect(token_bucket([0, 0, 0, 0, 0.5, 0.75, 1.0, 3.0], 2, 3), ["allow", "allow", "allow", "reject", "allow", "reject", "allow", "allow"], "a burst, then a trickle")
expect(token_bucket([], 5, 20), [], "no requests")
expect(token_bucket([0.0, 0.4, 0.9, 1.5, 6.0, 6.2], 5, 20).count("allow"), 6, "a shopper is never refused")
expect(token_bucket([i / 28 for i in range(84)], 5, 20).count("allow"), 34, "Saturday's scanner for 3 seconds")
expect(token_bucket([10, 10, 10], 1, 2), ["allow", "allow", "reject"], "the bucket never holds more than burst")
%% hint
Refill first: `tokens = min(burst, tokens + (t - last) * rate)`, then remember `last = t` for the next request.
%% hint
`if tokens >= 1:` take one (`tokens -= 1`) and add `"allow"`; otherwise add `"reject"`. Exactly one token is enough.
%% end

## What you learned

- An **IDS** watches and alerts; an **IPS** sits in the path and acts. Either can watch the network or one host.
- **Signatures** match known bad patterns. Decode and lower-case first, because attackers encode their requests.
- Every alert is a true or false positive or negative. Too many **false positives** cause alert fatigue; a **false negative** is a missed attack.
- Floods have no bad pattern, only a bad **rate**. A threshold of 300 a minute would have caught Saturday's scan within seconds.
- fail2ban, `ufw limit` and nginx's `limit_req` turn detection into prevention. Count the right thing, and run new rules in detect-only mode first.
