---
title: "Check Scope Before You Touch Anything"
---
After lunch, Amara has a list of twelve names and addresses, and she is ready to scan "everything we found". Zainab asks for one thing first: "For each one, show me why you're allowed to touch it."

Module 1 explained why written permission is the line between security work and crime. This lesson is about the details, because that is where honest people get into trouble: a name that sounds right but points somewhere else, an address inside the right range that nobody listed, a scan that starts an hour late because of a time zone, a server that belongs to someone else. You will read the scope letter as carefully as a lawyer, turn it into checks that run before every action, and learn what to do with the interesting things you find outside it.

## Read the letter like a lawyer

```shell sim label="Analyst workstation"
cat scope.txt
```

Four machines are in scope, each listed by name **and** address. Two machines are out, plus two broader rules: "any address outside `10.10.0.0/24`" and "staff phones and personal accounts". The testing window is 12 to 16 March, 09:00 to 17:00 Lagos time (WAT), and Tunde signed on 10 March.

Python can read the listed machines. Some rules are not lists of addresses, though, and a careful program says so instead of guessing:

%% file scope.txt
TundeMart Ltd: authorised security assessment
Client contact : Tunde Bakare (Managing Director)
Project lead   : Zainab Yusuf (Operations)
Tester         : analyst (CyberQuest trainee)
Window         : 12-16 March 2026, 09:00-17:00 WAT

IN SCOPE
  shop.tundemart.internal     10.10.0.21  online shop web server (web01)
  staging.tundemart.internal  10.10.0.22  staging copy of the shop
  db.tundemart.internal       10.10.0.31  shop database server
  files.tundemart.internal    10.10.0.41  internal file server

OUT OF SCOPE
  pos.tundemart.internal      10.10.0.50  card payment terminals (payment provider)
  gw.tundemart.internal       10.10.0.1   router and firewall (internet provider)
  any address outside 10.10.0.0/24
  staff phones and personal accounts

Signed: T. Bakare, 10 March 2026
%% end

```python run
import ipaddress

scope = {"IN": {}, "OUT": {}}
section = None
for line in open("scope.txt").read().splitlines():
    if line.startswith("IN SCOPE"):
        section = "IN"
    elif line.startswith("OUT OF SCOPE"):
        section = "OUT"
    elif section and line.startswith("  "):
        parts = line.split()
        try:
            ipaddress.ip_address(parts[1])
            scope[section][parts[1]] = parts[0]
        except ValueError:
            print(f"{section:<3} read by hand: {line.strip()}")

print("IN: ", scope["IN"])
print("OUT:", scope["OUT"])
```

`section` remembers which heading the loop is under. `ipaddress.ip_address()` raises a `ValueError` when the second word is not an address, which is how the program spots the two rules written in words.

Now notice what the letter does **not** say. Chidi's laptop (`10.10.0.7`) and the dispatch tablet (`10.10.0.14`) are inside `10.10.0.0/24`, and neither is listed as out of scope. Are they allowed? No: the letter lists what is **in**, and anything not listed is out. Module 1 showed a check written as "the range minus the exclusions". Compare it with the letter's actual list:

```python run
import ipaddress

network = ipaddress.ip_network("10.10.0.0/24")
excluded = {"10.10.0.1", "10.10.0.50"}
listed = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}

for ip in ["10.10.0.21", "10.10.0.7", "10.10.0.14", "10.10.0.50"]:
    range_rule = ipaddress.ip_address(ip) in network and ip not in excluded
    list_rule = ip in listed
    print(f"{ip:<11} range minus exclusions: {str(range_rule):<5}  the letter's list: {list_rule}")
print(network.num_addresses, "addresses in the range,", len(listed), "listed")
```

The range rule would have waved through Chidi's laptop and the tablet. Being inside the range is necessary, not enough. When a letter could be read two ways, ask, and get the answer in writing.

%% question q-scope-default | choice
The dispatch tablet, `10.10.0.14`, is inside `10.10.0.0/24` and is not named anywhere in the scope letter. May Amara scan it?
%% choice
Yes: it is inside the range, and it is not on the out-of-scope list
%% choice correct
No: only the four listed machines are in scope, so she should ask Zainab for a written decision first
%% choice
Yes, but only with a gentle scan
%% choice
Yes, because it is company property
%% explain
Scope letters list what you may test; everything else is out by default. The tablet is shared by staff and may hold their accounts, which is exactly why it needs an explicit decision. "Gentle" scanning is still scanning.
%% end

## Names are not addresses

Tools connect to **addresses**. A scope letter that lists names leaves a gap, because a name can point anywhere, and it can change. So resolve every name right before you touch it, and check the address you will actually connect to.

```shell sim label="Analyst workstation"
dig +short staging.tundemart.internal
dig +short staging-old.tundemart.example
curl -I https://staging-old.tundemart.example
```

`staging-old` sounds like the in-scope staging server, but it resolves to `192.0.2.30`, outside the lab network, and the lab refuses it, as you should. The same goes for `www.tundemart.example`: you may read it as a customer, never test it.

```python run
IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
DNS = {
    "shop.tundemart.internal": "10.10.0.21",
    "staging.tundemart.internal": "10.10.0.22",
    "staging-old.tundemart.example": "192.0.2.30",
    "www.tundemart.example": "192.0.2.10",
    "pos.tundemart.internal": "10.10.0.50",
}
for name, ip in DNS.items():
    verdict = "may test" if ip in IN_SCOPE else "do not touch"
    print(f"{name:<31} {ip:<11} {verdict}")
```

## Other people's machines

A client can only give permission for systems it controls. Several things TundeMart uses belong to someone else:

- The **payment terminals** are run by the payment provider, and card payment rules forbid unapproved testing.
- The **router** belongs to the internet provider.
- The **DNS servers** belong to `dnshost.example`, as WHOIS showed.
- The **public website** at `192.0.2.10` is probably on a hosting company's server, shared with other companies' websites. Testing it could hit their customers too.

```shell sim label="Analyst workstation"
whois 192.0.2.10
```

In real life, this look-up names the company that owns the address, which tells you whose permission you would need. Cloud providers publish their own rules: some let customers test their own servers without asking, as long as they avoid things like overloading shared systems; others want notice first. Read the rules before the first packet.

%% redteam Attackers ignore scope
Attackers go wherever is weakest, including the hosting company, the DNS provider and the people who look after the payment terminals. That is why a report should mention third parties even when you may not test them: they are part of the real attack surface.
%% end

## Time is part of scope

The window is 09:00 to 17:00 **WAT**, which is UTC plus one hour. Servers and tools often run on UTC, so a scan scheduled for "16:30" on a UTC machine starts at 17:30 in Lagos, outside the window:

```python run
from datetime import datetime, timedelta, timezone

WAT = timezone(timedelta(hours=1))
scheduled = datetime(2026, 3, 12, 16, 30, tzinfo=timezone.utc)
local = scheduled.astimezone(WAT)

print("Scheduled (server clock, UTC):", scheduled.strftime("%H:%M %Z"))
print("Runs in Lagos at:             ", local.strftime("%H:%M"))
print("Inside 09:00-17:00?", 9 <= local.hour < 17)
```

`timezone(timedelta(hours=1))` describes WAT, and `.astimezone()` converts a time from one zone to another. The window matters because it is when Zainab is watching: an alarm at 17:30 reaches nobody who knows a test is running.

%% question q-scope-time | predict
What does this program print?

```python
from datetime import time
start, end = time(9, 0), time(17, 0)
print([start <= t < end for t in [time(8, 59), time(9, 0), time(17, 0)]])
```
%% answer
[False, True, False]
%% explain
The window includes 09:00 (`<=`) but not 17:00 (`<`). Writing the rule as `start <= t < end` makes the edges exact, which is what a scope check needs.
%% end

## A pre-flight check

Put the checks together into one function that runs before every action, and write every decision down with the time, as rule 6 of the rules of engagement asks:

```python run
from datetime import datetime, time

IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
DNS = {"shop.tundemart.internal": "10.10.0.21", "staging-old.tundemart.example": "192.0.2.30"}
log = []

def preflight(target, when):
    ip = DNS.get(target, target)
    if ip not in IN_SCOPE:
        decision = f"REFUSE {target}: {ip} is not in scope"
    elif not time(9) <= when.time() < time(17):
        decision = f"REFUSE {target}: outside the testing window"
    else:
        decision = f"ALLOW {target} ({ip})"
    log.append(when.strftime("%Y-%m-%d %H:%M") + "  " + decision)
    return decision.startswith("ALLOW")

preflight("shop.tundemart.internal", datetime(2026, 3, 12, 14, 5))
preflight("staging-old.tundemart.example", datetime(2026, 3, 12, 14, 6))
preflight("10.10.0.31", datetime(2026, 3, 12, 17, 2))
print("\n".join(log))
```

`DNS.get(target, target)` returns the address for a known name, or the target itself when it is already an address. The log is as valuable as the decision: if anything goes wrong on a server that week, it shows exactly what you did and did not touch.

## When you find something outside scope

Recon always finds things outside scope. The professional response has four steps: **do not test it**, write it down, tell the project lead promptly (the same day for anything that looks dangerous), and recommend what the client should do, including a written scope change if they want it tested.

```python run
found = [
    ("staging-old.tundemart.example", "192.0.2.30", "certificate logs and DNS", "old staging server, still online, certificate lapsed in April 2025"),
    ("vpn.tundemart.example", "192.0.2.40", "certificate logs and the home page", "staff VPN, not in the inventory"),
]
for name, ip, source, note in found:
    print(f"OUT OF SCOPE, NOT TESTED: {name} ({ip})")
    print(f"  Found through: {source}")
    print(f"  Why it matters: {note}")
    print("  Recommendation: Tunde confirms ownership; test only after a written scope update")
```

Resist **scope creep**, the slow drift into "while I'm here, I'll have a quick look". A quick look at the wrong machine can break a contract, a law or a service someone depends on.

%% blueteam If you cannot write the scope, that is a finding
A client who cannot list what they own cannot write a clear scope letter. TundeMart's letter is good for the four servers, and silent about the VPN, the webmail and the old staging server. Each gap belongs in the report as an inventory finding.
%% end

## Your turn

%% exercise ex-scope-two-rules | Inside the range, but listed?
Print two values on one line: whether `10.10.0.14` is inside the network `10.10.0.0/24`, and whether it is in the `listed` set.

```output
True False
```
%% starter
import ipaddress

listed = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
address = "10.10.0.14"
# Print: inside the network?  in the list?
%% solution
import ipaddress

listed = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
address = "10.10.0.14"
print(ipaddress.ip_address(address) in ipaddress.ip_network("10.10.0.0/24"), address in listed)
%% tests
expect_output("True False")
check(calls("ip_network"), "builds the network with ipaddress.ip_network()")
%% hint
`ipaddress.ip_address(address) in ipaddress.ip_network("10.10.0.0/24")` checks the range.
%% hint
`address in listed` checks the list. Print both, separated by a comma inside `print()`.
%% end

%% exercise ex-scope-window | Inside the testing window?
Write a function `in_window(when)` that takes a time in Lagos as text, `"YYYY-MM-DD HH:MM"`, and returns `True` if it falls inside the testing window: from 12 to 16 March 2026 (both days included), between 09:00 (included) and 17:00 (not included).
%% starter
from datetime import datetime, date, time

def in_window(when):
    # Check the day, then the time of day
    pass
%% solution
from datetime import datetime, date, time

def in_window(when):
    moment = datetime.strptime(when, "%Y-%m-%d %H:%M")
    right_day = date(2026, 3, 12) <= moment.date() <= date(2026, 3, 16)
    right_time = time(9, 0) <= moment.time() < time(17, 0)
    return right_day and right_time
%% tests
expect(in_window("2026-03-12 14:05"), True, "Thursday afternoon")
expect(in_window("2026-03-12 08:59"), False, "a minute too early")
expect(in_window("2026-03-16 16:59"), True, "the last minute of the last day")
expect(in_window("2026-03-16 17:00"), False, "17:00 is outside")
expect(in_window("2026-03-17 10:00"), False, "the day after the window")
expect(in_window("2026-03-11 10:00"), False, "the day before the window")
%% hint
`datetime.strptime(when, "%Y-%m-%d %H:%M")` reads the text; `.date()` and `.time()` give its two parts.
%% hint
Check `date(2026, 3, 12) <= moment.date() <= date(2026, 3, 16)` and `time(9, 0) <= moment.time() < time(17, 0)`, and return both joined with `and`.
%% end

%% exercise ex-scope-preflight | Challenge: the pre-flight check
Write a function `preflight(target, dns, when)` that decides whether a target may be tested. `target` is a host name or an address, `dns` is a dictionary from names to addresses, and `when` is `"YYYY-MM-DD HH:MM"` in Lagos time. Check in this order and return the first matching answer:

- `"REFUSE NO DNS"` if `target` is not an address and is not in `dns`
- `"REFUSE OUT OF SCOPE"` if the address is not in `IN_SCOPE`
- `"REFUSE OUTSIDE WINDOW"` if `when` is outside 12 to 16 March 2026, 09:00 to 17:00
- otherwise `"ALLOW "` followed by the address

Use `ipaddress.ip_address()` to tell an address from a name: it raises `ValueError` for a name.
%% starter
import ipaddress
from datetime import datetime, date, time

IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}

def preflight(target, dns, when):
    # Resolve, then check scope, then check the window
    pass
%% solution
import ipaddress
from datetime import datetime, date, time

IN_SCOPE = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}

def preflight(target, dns, when):
    try:
        ip = str(ipaddress.ip_address(target))
    except ValueError:
        if target not in dns:
            return "REFUSE NO DNS"
        ip = dns[target]
    if ip not in IN_SCOPE:
        return "REFUSE OUT OF SCOPE"
    moment = datetime.strptime(when, "%Y-%m-%d %H:%M")
    if not (date(2026, 3, 12) <= moment.date() <= date(2026, 3, 16) and time(9) <= moment.time() < time(17)):
        return "REFUSE OUTSIDE WINDOW"
    return "ALLOW " + ip
%% tests
dns = {"shop.tundemart.internal": "10.10.0.21", "staging-old.tundemart.example": "192.0.2.30", "pos.tundemart.internal": "10.10.0.50"}
expect(preflight("shop.tundemart.internal", dns, "2026-03-12 14:05"), "ALLOW 10.10.0.21", "the shop by name")
expect(preflight("10.10.0.31", dns, "2026-03-13 09:00"), "ALLOW 10.10.0.31", "the database by address")
expect(preflight("staging-old.tundemart.example", dns, "2026-03-12 14:06"), "REFUSE OUT OF SCOPE", "a name that resolves outside")
expect(preflight("dev.tundemart.example", dns, "2026-03-12 14:07"), "REFUSE NO DNS", "a name that does not resolve")
expect(preflight("10.10.0.14", dns, "2026-03-12 14:08"), "REFUSE OUT OF SCOPE", "the tablet is not listed")
expect(preflight("shop.tundemart.internal", dns, "2026-03-12 17:00"), "REFUSE OUTSIDE WINDOW", "17:00")
expect(preflight("pos.tundemart.internal", dns, "2026-03-20 03:00"), "REFUSE OUT OF SCOPE", "scope is checked before time")
%% hint
Try `ipaddress.ip_address(target)` first; in the `except ValueError:` branch, look the name up in `dns`, returning `"REFUSE NO DNS"` if it is missing.
%% hint
Check `IN_SCOPE` next, and only then read the time with `datetime.strptime(when, "%Y-%m-%d %H:%M")`.
%% hint
The window check is the same as in the last exercise; put `not` in front of it to catch times outside.
%% end

## What you learned

- Read the scope letter exactly: what is listed is in; everything else is out by default, even inside the right range. Ask, in writing, when it could be read two ways.
- Names are not addresses: resolve right before acting and check the address you will touch. `staging-old` sounds in scope and is not.
- Systems run by third parties (payment provider, internet provider, DNS host, web host, cloud) need **their** permission.
- Time is part of scope, and time zones move it: 16:30 UTC is 17:30 in Lagos.
- A **pre-flight check** resolves, checks scope and time, and logs every decision with the time.
- Out-of-scope discoveries are reported, not tested, with a recommendation; resist **scope creep**.
