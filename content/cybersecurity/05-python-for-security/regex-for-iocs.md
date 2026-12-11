---
title: Finding Indicators with Regular Expressions
---
At 08:35 a bulletin arrived in Zainab's inbox from the **Lagos Retail Security Network**, a group of shops that warn each other about attacks. It lists **indicators of compromise** (IOCs): the addresses, links and file fingerprints that other members have seen during attacks. Zainab's question is simple: "Is any of this in our logs?"

Reading one bulletin by eye is possible. Networks like this send several a day, each with dozens of indicators, written by different people in different styles. In this lesson you will teach Python to **recognise the shape** of an indicator, the way you recognise a phone number without knowing which number it is. The tool for describing shapes is the **regular expression**, or **regex**.

## What indicators look like

Here is the bulletin:

```shell sim label="Analyst workstation"
cat evidence/intel-bulletin.txt
```

%% file intel-bulletin.txt
LAGOS RETAIL SECURITY NETWORK: member bulletin LRSN-2026-014
Date: 12 March 2026, 08:30 WAT
TLP:GREEN (share with your staff and IT providers, not publicly)

1. Password guessing and web probing against members' shop servers
   since 10 March. Sources: 203.0.113.45, 203.0.113.46 and 203.0.113.52.
   Tools seen in web logs: sqlmap/1.8 and curl/8.5.0.

2. Staff phishing by SMS. Senders pose as "IT Support".
   Links: hxxp://tundemart-staff-login[.]example/verify
          hxxps://adebayo-foods-login[.]example/secure
   Both domains were registered on 9 March 2026.

3. Malware fetched by hacked servers from hxxp://198.51.100[.]23/x.sh
   x.sh SHA-256: 4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e
   Infected servers then connect to 198.51.100[.]23 on port 4444.

Report sightings to alerts@lrsn[.]example.
Indicators are defanged: read [.] as a dot and hxxp as http.
%% end

`TLP:GREEN` is the **Traffic Light Protocol**: GREEN means "share within your community, not in public". The indicators come in a few kinds:

| Kind | Example from the bulletin | Shape |
| --- | --- | --- |
| IP address | `203.0.113.45` | four numbers from 0 to 255, joined by dots |
| URL (link) | `hxxp://198.51.100[.]23/x.sh` | scheme, `://`, then no spaces |
| Domain | `adebayo-foods-login[.]example` | words joined by dots |
| File fingerprint | `4c4602e3...c1b1e` | exactly 64 hexadecimal characters (a SHA-256 hash, Module 6) |
| Email address | `alerts@lrsn[.]example` | name, `@`, domain |

Many are **defanged**, as you learned in Module 3: `[.]` instead of a dot and `hxxp` instead of `http`, so nobody opens them by accident.

## Describing a shape

A regular expression is a small pattern language. These pieces cover most indicator work:

| Piece | Matches |
| --- | --- |
| `a`, `7`, `-` | that exact character |
| `\d` | any digit, 0 to 9 |
| `[a-f0-9]` | one character from the set: here, a to f or a digit |
| `\.` | a real dot (a bare `.` means "any character") |
| `+` | the piece before it, one or more times |
| `{64}`, `{1,3}` | the piece before it, exactly 64 times, or 1 to 3 times |
| `\b` | a word edge: the start or end of a run of letters and digits |
| `\s`, `[^\s]` | a space-like character; anything except one |

`re.findall(pattern, text)` returns every piece of the text that fits the pattern, as a list. The SHA-256 fingerprint is exactly 64 characters from `0-9` and `a-f`:

```python run
import re

text = open("intel-bulletin.txt").read()
print(re.findall(r"\b[a-f0-9]{64}\b", text))
```

The `r` before the quotes makes a **raw string**, which leaves backslashes alone so that `\b` reaches the regex unchanged. Without the `\b` edges, the pattern would also find the first 64 characters of any longer run of hexadecimal. The lab's `grep` understands the same pattern with `-E`, and `-o` prints only the matching part:

```shell sim label="Analyst workstation"
grep -oE "[0-9a-f]{64}" evidence/intel-bulletin.txt
```

%% question q-re-hash | choice
Which pattern finds a SHA-256 fingerprint, and nothing shorter or longer?
%% choice correct
`\b[a-f0-9]{64}\b`
%% choice
`[a-f0-9]+`
%% choice
`\d{64}`
%% choice
`.{64}`
%% explain
A SHA-256 fingerprint is exactly 64 hexadecimal characters, so the pattern says exactly that, with word edges on both sides. `[a-f0-9]+` also matches short words like `beef` or a session ID; `\d{64}` only allows digits; `.{64}` matches any 64 characters at all.
%% end

## IP addresses

An IPv4 address is one to three digits, a dot, and the same three more times:

```python run
import re

IP = r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b"
sample = "nginx/1.18.0 on 10.10.0.21, scanner 203.0.113.45, typo 999.10.0.1, build 2.4.29.1"
print(re.findall(IP, sample))
```

The version number `1.18.0` has only three parts, so it is ignored. But the pattern only checks the **shape**: `999.10.0.1` fits the shape and is not a real address, because no part may be above 255. Let `ipaddress`, which knows the rules, have the final word:

```python run
import re
import ipaddress

IP = r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b"
sample = "nginx/1.18.0 on 10.10.0.21, scanner 203.0.113.45, typo 999.10.0.1, build 2.4.29.1"

for candidate in re.findall(IP, sample):
    try:
        ipaddress.ip_address(candidate)
        print("address    ", candidate)
    except ValueError:
        print("not valid  ", candidate)
```

Notice what is still wrong: `2.4.29.1` is a build number, and it is also a perfectly valid address. A pattern cannot know the meaning. That is why tools report **candidates** and people judge the context.

Now try the address pattern on the bulletin:

```shell sim label="Analyst workstation"
grep -oE "[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+" evidence/intel-bulletin.txt
```

Three addresses. The bulletin mentions a fourth, the malware server, but it is written `198.51.100[.]23`, and `[.]` is not a dot.

## Refang first

Before searching, undo the defanging (**refang**) with plain replacements. Afterwards, `dict.fromkeys()` removes repeats while keeping the order in which things first appeared:

```python run
import re

def refang(text):
    return text.replace("[.]", ".").replace("hxxp", "http").replace("[at]", "@")

IP = r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b"
clean = refang(open("intel-bulletin.txt").read())
found = re.findall(IP, clean)
print(found)
print(list(dict.fromkeys(found)))
```

A dictionary keeps each key once, in the order added, so turning the list into a dictionary's keys and back into a list drops the repeats. `replace("hxxp", "http")` also turns `hxxps` into `https`, because it changes the matching part and leaves the rest.

Links and email addresses follow the same method. A sentence's full stop can stick to the end of a match, so `rstrip(".")` removes it:

```python run
import re
from urllib.parse import urlsplit

clean = open("intel-bulletin.txt").read().replace("[.]", ".").replace("hxxp", "http")

urls = [u.rstrip(".") for u in re.findall(r"https?://[^\s\"'<>]+", clean)]
print("Links:", urls)
print("Hosts:", [urlsplit(u).hostname for u in urls])
print("Email:", [e.rstrip(".") for e in re.findall(r"[\w.+-]+@[\w.-]+", clean)])
```

`https?` means `http` followed by an optional `s` (`?` makes the piece before it optional), and `[^\s"'<>]+` runs until a space, quote or angle bracket. `\w` matches a letter, digit or underscore.

%% question q-re-findall | predict
What does this program print?

```python
import re
print(re.findall(r"\d+", "port 4444 on 198.51.100.23"))
```
%% answer
['4444', '198', '51', '100', '23']
%% explain
`\d+` means "one or more digits", so every run of digits is a separate match, and dots end a run. `findall()` returns the matches as text, in order. To keep an address whole, the pattern has to include the dots.
%% end

## Patterns catch more than you meant

A pattern for domains seems quick to write: letters, a dot, letters. Test it on the bulletin before trusting it:

```python run
import re

clean = open("intel-bulletin.txt").read().replace("[.]", ".")
print(re.findall(r"\b[a-z0-9-]+\.[a-z]+\b", clean))
```

It finds the two phishing domains and the network's own domain, and also `x.sh` twice, which is a file name. Every pattern needs testing on text it should **not** match, as well as text it should. A false alarm wastes someone's morning; a missed indicator is worse, so security teams keep a small set of tricky examples and rerun them whenever a pattern changes.

%% redteam Shapes are easy to dodge
Attackers who know which patterns defenders use change the shape: an address written as one big number, a link split across two lines, a fingerprint in capital letters. Bulletins describe what was seen, not everything that could be.
%% end

## Are they in our logs?

Now the real question. The SSH log and the flow records are attached, so search them for the bulletin's addresses. Do not use `ioc in line`: `"10.10.0.2" in "10.10.0.21"` is `True`, because one is the start of the other. Pull the addresses out of each line and compare whole values instead:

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
import re
from collections import Counter

IOCS = {"203.0.113.45", "203.0.113.46", "203.0.113.52", "198.51.100.23"}
IP = r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b"

counts = Counter()
for name in ["auth.log", "flows.csv"]:
    for line in open(name).read().splitlines():
        for ip in IOCS & set(re.findall(IP, line)):
            counts[ip, name] += 1

for ioc in sorted(IOCS):
    places = [f"{name}: {counts[ioc, name]}" for name in ["auth.log", "flows.csv"] if counts[ioc, name]]
    print(f"{ioc:<15}", ", ".join(places) or "not seen")
```

`&` between two sets keeps only what is in both: the bulletin's addresses that appear on this line. A `Counter` can count pairs, such as an address and a file name together. `", ".join(places) or "not seen"` uses the words "not seen" when the list is empty.

Three of the four addresses hit. The fourth, `203.0.113.52`, is a useful answer too: it attacked other shops but not this one, so far. Now check the malware link on the shop server itself:

```shell sim label="The shop server" host="web01"
grep -n "198.51.100.23" /tmp/.cache/update.sh
```

The bulletin's malware address is inside the hijacked cron script from Module 2. Other shops were hit by the same people, with the same tools.

%% blueteam Share back, safely
When you find a match, tell the network, so the next shop can act sooner. Defang every indicator in your message and respect the TLP colour you received it under.
%% end

## Your turn

%% exercise ex-ioc-hashes | Find the fingerprints
`text` holds part of an incident note. Use `re.findall()` to print a list of every SHA-256 fingerprint in it: exactly 64 characters from `0-9` and `a-f`, with word edges on both sides. The 32-character session ID must not match.

```output
['4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e', 'a3f1c2d4e5b6978877665544332211ffeeddccbbaa99887766554433221100ab']
```
%% starter
import re

text = """x.sh 4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e
session 7c1f9e04a2b86d35f0e1c7a9b4d25e68 (not a fingerprint)
dropper a3f1c2d4e5b6978877665544332211ffeeddccbbaa99887766554433221100ab"""
# Print a list of the SHA-256 fingerprints
%% solution
import re

text = """x.sh 4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e
session 7c1f9e04a2b86d35f0e1c7a9b4d25e68 (not a fingerprint)
dropper a3f1c2d4e5b6978877665544332211ffeeddccbbaa99887766554433221100ab"""
print(re.findall(r"\b[a-f0-9]{64}\b", text))
%% tests
expect_output("['4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e', 'a3f1c2d4e5b6978877665544332211ffeeddccbbaa99887766554433221100ab']")
check(calls("findall"), "uses re.findall()")
%% hint
The pattern is a character set, `[a-f0-9]`, repeated exactly 64 times: `{64}`.
%% hint
Add `\b` at both ends, and write the pattern as a raw string: `r"\b[a-f0-9]{64}\b"`.
%% end

%% exercise ex-ioc-refang | Refang
Write a function `refang(text)` that undoes the three common kinds of defanging: `[.]` becomes `.`, `hxxp` becomes `http` (so `hxxps` becomes `https`), and `[at]` becomes `@`. Everything else stays as it is.

For example, `refang("hxxps://adebayo-foods-login[.]example/secure")` returns `"https://adebayo-foods-login.example/secure"`.
%% starter
def refang(text):
    # Undo the three kinds of defanging
    pass
%% solution
def refang(text):
    return text.replace("[.]", ".").replace("hxxp", "http").replace("[at]", "@")
%% tests
expect(refang("hxxps://adebayo-foods-login[.]example/secure"), "https://adebayo-foods-login.example/secure", "a defanged link")
expect(refang("198.51.100[.]23"), "198.51.100.23", "an address")
expect(refang("alerts[at]lrsn[.]example"), "alerts@lrsn.example", "an email address")
expect(refang("hxxp://198.51.100[.]23/x.sh and 10.10.0.21"), "http://198.51.100.23/x.sh and 10.10.0.21", "a mix")
expect(refang("nothing to change"), "nothing to change", "plain text")
%% hint
`text.replace(old, new)` returns a new text with every `old` swapped for `new`.
%% hint
Chain the three replacements: `text.replace("[.]", ".").replace(...).replace(...)`.
%% end

%% exercise ex-ioc-ips | Challenge: every real address
Write a function `extract_ips(text)` that returns a list of the IPv4 addresses in `text`:

- refang `[.]` first, so defanged addresses count
- find candidates with an address pattern
- keep only valid addresses (check each with `ipaddress.ip_address()`)
- keep each address once, in the order it first appears

For the attached bulletin the result is `["203.0.113.45", "203.0.113.46", "203.0.113.52", "198.51.100.23"]`.
%% starter
import re
import ipaddress

def extract_ips(text):
    # Refang, find candidates, keep valid ones, once each
    pass
%% solution
import re
import ipaddress

def extract_ips(text):
    text = text.replace("[.]", ".")
    found = []
    for candidate in re.findall(r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b", text):
        try:
            ipaddress.ip_address(candidate)
        except ValueError:
            continue
        if candidate not in found:
            found.append(candidate)
    return found
%% tests
expect(extract_ips(open("intel-bulletin.txt").read()), ["203.0.113.45", "203.0.113.46", "203.0.113.52", "198.51.100.23"], "the bulletin")
expect(extract_ips("bad 999.1.2.3, good 10.10.0.21 and 10.10.0.21, defanged 192.0.2[.]8, version 1.18.0"), ["10.10.0.21", "192.0.2.8"], "repeats, defanging and impossible addresses")
expect(extract_ips("no addresses here"), [], "nothing to find")
%% hint
Start with `text = text.replace("[.]", ".")`, then loop over `re.findall(pattern, text)`.
%% hint
Inside the loop, `try` `ipaddress.ip_address(candidate)` and `continue` to the next candidate in the `except ValueError:` part.
%% hint
Only append a candidate if it is `not in` your list yet; that keeps the first-seen order.
%% end

## What you learned

- **Indicators of compromise** are the addresses, links, domains, fingerprints and emails seen in attacks; bulletins share them, usually **defanged**, under a **TLP** colour.
- A **regular expression** describes a shape: `\d`, `[a-f0-9]`, `\.`, `+`, `{64}` and `\b` cover most indicator work. `re.findall()` returns every match; write patterns as raw strings, `r"..."`.
- Patterns check shape, not meaning: confirm addresses with `ipaddress`, and remember that a valid address can still be a version number.
- **Refang** before searching, strip trailing full stops, and remove repeats with `dict.fromkeys()`.
- Test every pattern on text it should not match; compare whole values (sets and `&`), never `in` on raw lines.
- The bulletin's addresses matched TundeMart's logs, and its malware link sits in the hijacked cron script.
