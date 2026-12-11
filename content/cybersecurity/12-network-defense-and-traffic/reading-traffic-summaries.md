---
title: "Reading Traffic: Saturday's Outage"
---
Saturday morning is TundeMart's busiest time of the week. Families order the week's rice, oil and beans before the markets get hot. On Saturday 7 March, from a little after eight until twenty to ten, the website barely worked. Pages spun and then showed an error. Zainab's phone filled with WhatsApp messages from customers asking whether the shop had closed.

"Was it the hackers?" Tunde asked in Module 1. Now you can answer him. On Saturday, Chidi saved two things from the web server: a summary of the morning's traffic in 10-minute windows, and a sample of 18 lines from that morning's web log, which runs to more than 150,000 lines. Both are in your evidence folder.

## Three ways to look at traffic

Network defenders look at traffic in three levels of detail:

| Level | What it records | Like |
| --- | --- | --- |
| **Packets** | every byte that crossed the wire (`tcpdump`, Module 3) | a recording of a phone call |
| **Flows** | who talked to whom, on which port, how much, when (`flows.csv`, Module 5) | the itemised phone bill |
| **Logs and summaries** | what a program did with each request (`access.log`, Module 4) | the shop's own order book |

Packets show everything but are huge, so most defenders start from flows and summaries and only reach for packets to answer a specific question. Here is Saturday's summary, four of its columns:

```shell sim label="Analyst workstation"
cut -d, -f1,2,4,5 evidence/web-0307.csv
```

Each line is one 10-minute window: when it started, how many requests the web server received, the busiest address and how many requests that address sent. You can probably see the moment things changed without any help. Python can turn that feeling into numbers.

%% file web-0307.csv
time,requests,sources,top_src,top_requests,ok,not_found,failed
07:30,412,58,198.51.100.140,14,405,7,0
07:40,446,61,198.51.100.31,15,438,8,0
07:50,489,64,198.51.100.152,17,480,9,0
08:00,531,69,198.51.100.9,16,521,10,0
08:10,13184,71,203.0.113.52,12600,402,6558,6224
08:20,17402,66,203.0.113.52,16800,214,7397,9791
08:30,17398,63,203.0.113.52,16800,199,7396,9803
08:40,17391,60,203.0.113.52,16800,187,7398,9806
08:50,17377,58,203.0.113.52,16800,176,7395,9806
09:00,17389,61,203.0.113.52,16800,181,7397,9811
09:10,17462,72,203.0.113.52,16800,240,7398,9824
09:20,17401,64,203.0.113.52,16800,198,7397,9806
09:30,14920,66,203.0.113.52,14280,236,6575,8109
09:40,702,84,198.51.100.140,19,690,12,0
09:50,688,86,198.51.100.31,18,677,11,0
10:00,655,81,198.51.100.9,17,645,10,0
%% end

## Finding the moment it changed

Start with a picture. Each `#` below stands for about 500 requests:

```python run
import csv

for row in csv.DictReader(open("web-0307.csv")):
    requests = int(row["requests"])
    print(row["time"], f"{requests:6}", "#" * round(requests / 500))
```

`csv.DictReader` gives each line as a dictionary whose values are text, so `int()` turns the count into a number. `"#" * 35` repeats the character 35 times, and `{requests:6}` pads the number to six characters so the bars line up.

The quiet windows are the shop's **baseline**: what normal looks like. Every judgement about traffic starts from one. Here it is in numbers, along with how far the busiest window strayed from it:

```python run
import csv

rows = list(csv.DictReader(open("web-0307.csv")))
before = [int(r["requests"]) for r in rows if r["time"] < "08:10"]
baseline = sum(before) / len(before)
print(f"normal: {baseline:.1f} requests every 10 minutes, about {baseline / 10:.0f} a minute")

peak = max(rows, key=lambda r: int(r["requests"]))
print(f"busiest window, {peak['time']}: {int(peak['requests']) / baseline:.0f} times normal")
```

Comparing `"07:30" < "08:10"` works on text because both times have two digits for the hour, so they sort like numbers. `max(rows, key=...)` finds the row with the largest value of whatever `key` works out; `lambda r: int(r["requests"])` is a tiny unnamed function that takes a row and gives back its request count.

## One address, or many?

A sudden jump has two very different explanations. A **flash crowd** is a lot of real people arriving at once, after an advert or a price cut. A **flood** is a machine sending far more requests than any person could. The number of different addresses and the share sent by the busiest one tell them apart:

```python run
import csv

for r in csv.DictReader(open("web-0307.csv")):
    share = int(r["top_requests"]) / int(r["requests"])
    print(r["time"], f"{r['sources']:>3} addresses, busiest {r['top_src']:15} {share:6.1%}")
```

`{share:6.1%}` shows a fraction as a percentage with one decimal place, and `:>3` lines the address counts up on the right.

The number of different addresses hardly moved, between 58 and 72 during the flood, much as before it, while a single address, `203.0.113.52`, sent more than 95 out of every 100 requests. That is a **denial of service (DoS)**: one machine overwhelming a service. When the requests come from thousands of machines at once it is a **distributed** denial of service (DDoS), which is much harder to stop. Saturday's was the simpler kind.

| | Flash crowd | Flood from one address | DDoS |
| --- | --- | --- | --- |
| Number of addresses | rises sharply | about the same | rises sharply |
| Busiest address's share | small | most of the traffic | small |
| Pages asked for | normal shopping pages | odd, repetitive or random | often one heavy page |

## What the customers saw

The last three columns count how the server answered: `ok` for pages that worked, `not_found` for "no such page" answers (4xx), and `failed` for answers in the 5xx family, where the server gave up (Module 4). Subtract the flood's requests and you can see Saturday through a customer's eyes:

```python run
import csv

for r in csv.DictReader(open("web-0307.csv")):
    flood = int(r["top_requests"]) if r["top_src"] == "203.0.113.52" else 0
    customers = int(r["requests"]) - flood
    print(r["time"], f"{customers:4} customer requests, {int(r['ok']) / customers:4.0%} worked")
```

Normally 98 out of every 100 customer requests work. For an hour and a half, about two out of every three failed. At 09:40, when the flood stopped, customers came straight back, and the windows after it are the busiest normal ones of the morning.

## Reading the log lines

The summary says **who** and **how much**. The log says **what**. Count the addresses and the status codes in Chidi's sample:

```shell sim label="Analyst workstation"
cut -d" " -f1 evidence/access-0307.log | sort | uniq -c
awk '{print $9}' evidence/access-0307.log | sort | uniq -c
```

`cut -d" " -f1` keeps the first word of each line, the address. `awk '{print $9}'` prints the ninth word, the status code. `sort | uniq -c` counts how many times each one appears.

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

Python can pull each line apart with the regular expression from Module 5 and show what the busy address wanted:

```python run
import re
from collections import Counter

LINE = re.compile(r'(\S+) - - \[([^\]]+)\] "(\S+) (\S+) [^"]*" (\d{3}) (\d+) "[^"]*" "([^"]*)"')
agents = Counter()
for line in open("access-0307.log"):
    ip, when, method, path, status, size, agent = LINE.match(line).groups()
    agents[agent] += 1
    if ip == "203.0.113.52":
        print(when[12:20], status, path)
print(agents.most_common(2))
```

`when[12:20]` keeps the time, `08:12:30`, from `07/Mar/2026:08:12:30 +0100`, and `most_common(2)` gives the two most frequent user agents with their counts.

No customer asks for `/.git/config`, `/wp-login.php` or `/config.php.bak`. These are names of files that websites sometimes leave lying around by mistake: backups, settings, the admin pages of popular software. A **path-guessing scan** works through a list of tens of thousands of such names, as fast as it can, looking for the few that exist. The user agent `python-requests` says the scan was a script, not a browser.

## Why a scan took the shop down

A request for a page that does not exist should cost almost nothing. At TundeMart it did not. When a page was missing, the shop's code showed a friendly "Did you mean...?" page, and to fill it, it searched the whole product database for something similar. Every guess became a slow database search:

```python run
query_ms = 400       # one "Did you mean...?" search, in milliseconds
at_once = 10         # searches the database can run at the same time
capacity = at_once * 1000 / query_ms

scanner = 16_800 / 600    # requests in a 10-minute window, per second
print(f"the database can run {capacity:.0f} searches a second")
print(f"the scanner alone asked for {scanner:.0f} a second")
```

`16_800` is 16,800 written with an underscore so it is readable, and 600 is the seconds in 10 minutes. With the scanner asking for more than the database could do, every request waited in a queue, including the customers' basket and checkout pages. When a request waited too long, nginx gave up and answered `504 Gateway Timeout` or `502 Bad Gateway`. The shop was not hacked on Saturday; it was too busy answering a robot to serve its customers.

Look at Thursday's `access.log` from Module 4 and you will see that a missing page now comes back as a small 162-byte answer. After Saturday, Chidi made nginx answer unknown addresses itself, without asking the shop's code. That one change makes the next scan cheap.

## Who was it?

Remember the bulletin from the Lagos Retail Security Network in Module 5? It listed three addresses. You found two of them in Thursday's logs, but never the third:

```shell sim label="Analyst workstation"
grep 203.0.113.52 evidence/intel-bulletin.txt
grep "/.env" evidence/access.log evidence/access-0307.log
```

The third address is Saturday's scanner, five days before the bulletin was written. Look at the second command. On Saturday the scanner asked for `/.env`, the file holding the database password, and got `502`: the server was too overloaded to answer. On Thursday, a neighbouring address asked for the same file and got it, `200`. The noisy scan may have knocked the shop over before it could find what it was looking for, and somebody came back for it more quietly. Whether one person did both is a question for the capstone, where you will weigh all the evidence together.

%% redteam Criminals do not mind breaking things
In Module 1 you read that a criminal does not mind if their scan slows a shop down on a busy Saturday. Now you have seen it. Scanning tools can send dozens of requests a second, and a small shop's server may not survive it. This is why your rules of engagement forbid denial of service, and why your own scans, in Module 7, ran slowly and only inside the agreed window.
%% end

%% blueteam Share what you saw
The bulletin said attacks began on 10 March, but TundeMart saw `203.0.113.52` on the 7th. Sending that back to the network, with times and the user agent, helps every other member search their own logs. Sharing works because everyone contributes: a bulletin is only as good as the reports behind it.
%% end

%% question q-traffic-clue | choice
Which clue best shows that Saturday's surge was a flood and not a crowd of real customers?
%% choice correct
One address sent more than 95 out of every 100 requests, while the number of different addresses stayed about the same
%% choice
The total number of requests was much higher than normal
%% choice
Some requests got a 404 answer
%% choice
The surge happened on a Saturday morning
%% explain
A sale or an advert also multiplies the traffic, so a high total alone cannot tell the two apart. What a crowd does not do is come from one address. A few 404s are normal on any day.
%% end

%% question q-traffic-rate | predict
What does this print?

```python
print(f"{16800 / 600:.0f} per second, {16800 / 17402:.0%} of the traffic")
```
%% answer
28 per second, 97% of the traffic
%% explain
16,800 requests in 600 seconds is 28 a second. `:.0%` multiplies the fraction by 100 and rounds it, so 0.9654 becomes `97%`.
%% end

%% question q-traffic-scanner | multi
Which of these requests from Saturday's log look like the scanner rather than a customer?
%% choice correct
`GET /.git/config` from `python-requests/2.31.0`
%% choice correct
`GET /wp-login.php`, on a shop that does not use WordPress
%% choice correct
`GET /config.php.bak` at 08:21:09, one of several requests that second
%% choice
`GET /products?category=rice` from an Android phone
%% choice
`POST /cart/add` that got a `502`
%% explain
The scanner asks for files that are sometimes left behind by mistake, many per second, from a script. The rice page and the basket are what a shopper does; the `502` on the basket was a customer suffering from the flood, not causing it.
%% end

## Your turn

%% exercise ex-traffic-baseline | What normal looks like
Write `baseline(rows, start)` that returns the average `"requests"` of the rows whose `"time"` is earlier than `start`. The rows are dictionaries from `csv.DictReader`, so their values are text. If no row is earlier than `start`, return `0`.
%% starter
def baseline(rows, start):
    counts = []
    # Collect the request counts of the earlier rows, then average them
%% solution
def baseline(rows, start):
    counts = [int(r["requests"]) for r in rows if r["time"] < start]
    if not counts:
        return 0
    return sum(counts) / len(counts)
%% tests
import csv
rows = list(csv.DictReader(open("web-0307.csv")))
expect(baseline(rows, "08:10"), 469.5, "Saturday before the flood")
expect(baseline(rows, "07:50"), 429.0, "the first two windows")
expect(baseline(rows, "07:30"), 0, "no earlier windows")
expect(baseline([{"time": "06:00", "requests": "100"}, {"time": "06:10", "requests": "300"}], "07:00"), 200.0, "two windows of your own")
%% hint
A list comprehension with a condition collects the counts: `[int(r["requests"]) for r in rows if r["time"] < start]`.
%% hint
Check `if not counts: return 0` before dividing, because dividing by `len([])`, which is zero, raises an error.
%% end

%% exercise ex-traffic-talkers | The busiest addresses
Write `top_talkers(lines, n)` that returns a list of `(address, count)` pairs for the `n` addresses that sent the most lines of a web log, busiest first. The address is the first word of each line. If two addresses sent the same number, the one that appears first in the log comes first, which is what `Counter.most_common()` does.
%% starter
from collections import Counter

def top_talkers(lines, n):
    counts = Counter()
    # Count the first word of every line
%% solution
from collections import Counter

def top_talkers(lines, n):
    counts = Counter()
    for line in lines:
        counts[line.split()[0]] += 1
    return counts.most_common(n)
%% tests
log = open("access-0307.log").read().splitlines()
expect(top_talkers(log, 1), [("203.0.113.52", 11)], "Saturday's sample")
expect(top_talkers(log, 3), [("203.0.113.52", 11), ("198.51.100.140", 2), ("198.51.100.31", 2)], "ties keep their order")
mine = ["10.10.0.9 - - x", "10.10.0.7 - - x", "10.10.0.9 - - x"]
expect(top_talkers(mine, 5), [("10.10.0.9", 2), ("10.10.0.7", 1)], "fewer addresses than n")
expect(top_talkers([], 3), [], "an empty log")
%% hint
`line.split()[0]` is the first word of a line, and `counts[address] += 1` counts it.
%% hint
`counts.most_common(n)` returns the `n` largest counts as `(address, count)` pairs, busiest first.
%% end

%% exercise ex-traffic-verdict | Challenge: crowd or flood?
Write `verdict(row, baseline)` for one row of the summary (values are text):

- `"normal"` if `requests` is no more than three times `baseline`
- otherwise `"flood from one address"` if `top_requests` is more than half of `requests`
- otherwise `"busy: many addresses"`, which could be a real crowd or a distributed attack, so a person must look
%% starter
def verdict(row, baseline):
    requests = int(row["requests"])
    top = int(row["top_requests"])
    # normal, flood from one address, or busy: many addresses
%% solution
def verdict(row, baseline):
    requests = int(row["requests"])
    top = int(row["top_requests"])
    if requests <= 3 * baseline:
        return "normal"
    if top > requests / 2:
        return "flood from one address"
    return "busy: many addresses"
%% tests
import csv
rows = {r["time"]: r for r in csv.DictReader(open("web-0307.csv"))}
expect(verdict(rows["07:30"], 469.5), "normal", "a quiet window")
expect(verdict(rows["08:20"], 469.5), "flood from one address", "the flood")
expect(verdict(rows["09:40"], 469.5), "normal", "busy, but within three times normal")
expect(verdict({"requests": "6000", "top_requests": "300"}, 469.5), "busy: many addresses", "a sale with many shoppers")
expect(verdict({"requests": "1500", "top_requests": "1400"}, 500), "normal", "exactly three times normal")
expect(verdict({"requests": "4000", "top_requests": "2000"}, 500), "busy: many addresses", "exactly half is not more than half")
%% hint
Check the three cases in order and return as soon as one matches: first `requests <= 3 * baseline`, then `top > requests / 2`.
%% hint
Anything left after the two `if` statements is a busy window with no single address in charge: `return "busy: many addresses"`.
%% end

## What you learned

- Packets, flows and logs show traffic in decreasing detail. Start with summaries and flows, and reach for packets to answer a specific question.
- Every judgement starts from a **baseline**. Saturday's busiest window was 37 times normal.
- One address sending most of the traffic means a **flood** from one machine (DoS); many new addresses mean a crowd or a **distributed** attack (DDoS).
- Saturday's outage was a path-guessing scan from `203.0.113.52`, an address in the Module 5 bulletin. Each guess triggered a slow database search, so about two in three customer requests failed for an hour and a half.
- The scan asked for `/.env` and failed; on Thursday a neighbouring address asked again and got it. Share what you see with others who can use it.
