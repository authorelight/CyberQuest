---
title: "Python for Security Automation: cheat sheet"
---
## Logs into records

```python
month, day, time, host, program, message = line.split(maxsplit=5)
program = program.split("[")[0].rstrip(":")          # sshd[1250]: -> sshd
left, right = message.rsplit(" from ", 1)            # the LAST " from ": attackers choose user names
ip = right.split()[0]
user = left.split(" for ", 1)[1].removeprefix("invalid user ")

try:
    record = parse_line(line)
except ValueError:                                   # line did not fit: count it, report it
    skipped.append(number)

for number, line in enumerate(lines, start=1): ...   # line numbers from 1

from datetime import datetime
gap = datetime.strptime("09:02:37", "%H:%M:%S") - datetime.strptime("09:02:14", "%H:%M:%S")
gap.total_seconds()                                  # 23.0

import csv
for row in csv.DictReader(open("flows.csv")):        # each row a dict of TEXT values
    total += int(row["bytes"])
```

## Regular expressions

| Piece | Matches | | Piece | Matches |
| --- | --- | --- | --- | --- |
| `\d` | a digit | | `+` | one or more |
| `\w` | letter, digit or `_` | | `?` | optional |
| `[a-f0-9]` | one from the set | | `{64}`, `{1,3}` | exactly 64, 1 to 3 |
| `[^\s]` | anything but a space | | `\b` | a word edge |
| `\.` | a real dot | | `.` | any character |

```python
import re
re.findall(r"\b[a-f0-9]{64}\b", text)                          # SHA-256 fingerprints
re.findall(r"\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b", text)    # address candidates
re.findall(r"https?://[^\s\"'<>]+", text)                      # links
text.replace("[.]", ".").replace("hxxp", "http").replace("[at]", "@")   # refang first
list(dict.fromkeys(items))                                     # remove repeats, keep order
ipaddress.ip_address(candidate)                                # ValueError if not real
iocs & set(found_on_this_line)                                 # compare whole values, never `in` on lines
```

Patterns check shape, not meaning: test them on text they should **not** match.

## JSON alerts

| JSON | `{}` | `[]` | `"text"` | `3` | `true`/`false` | `null` |
| --- | --- | --- | --- | --- | --- | --- |
| Python | dict | list | str | int/float | `True`/`False` | `None` |

```python
import json
alerts = json.loads(text)                     # never eval(): JSON only ever builds data
json.dumps(data, indent=2)                    # back to readable text
alert.get("severity", "unknown")              # no KeyError for missing keys
isinstance(value, str)                        # check the type before .lower()
except json.JSONDecodeError: ...              # broken or cut-off input

RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}
def rank(alert):
    return RANK.get(alert.get("severity"), 5) # unknown ranks highest: fail safe
sorted(alerts, key=rank, reverse=True)        # worst first, ties keep their order
by_source.setdefault(alert["src"], []).append(alert["id"])
```

## Checks and reports

```python
finding = {"severity": "high", "title": "Port 3306 open to the whole internet",
           "evidence": "ufw: 3306/tcp ALLOW IN Anywhere"}

def check_something(evidence):                 # evidence in, list of findings out
    return []                                  # [] = this check found nothing (not "secure")

for check, evidence in jobs:
    try:
        findings += check(evidence)
    except Exception as error:                 # a broken check becomes a finding
        findings.append({"severity": "unknown", "title": f"Check {check.__name__} failed",
                         "evidence": repr(error)})

def order(finding):
    return (-RANK.get(finding["severity"], 5), finding["title"])   # worst first, then A to Z

with open("report.md", "w") as report:
    report.write(text)

assert check(known_bad) != [], "must fire"     # test every check on known answers
```

## Commands

```shell
head -3 evidence/auth.log                        # see the shape first
grep -oE "[0-9a-f]{64}" evidence/intel-bulletin.txt     # -E patterns, -o only the match
grep -oE "[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+" FILE | sort | uniq -c
cut -d, -f2,3,6 evidence/flows.csv               # pick CSV columns
find / -perm -o+w -type f                        # files anyone can change
sudo ufw status                                  # firewall rules
```
