---
title: "Capstone: An Authorised Security Engagement: cheat sheet"
---
## Words

| Word | Meaning |
| --- | --- |
| Finding | a weakness inside the scope, with evidence: one per cause, however often it was seen |
| Observation | something seen outside the scope, reported for a decision, never tested |
| Incident | something that actually happened, such as the leak of 1 March |
| Limitation | what the test did not cover, written down so nobody assumes it did |
| Likelihood × impact | each from 1 to 3; something already used has likelihood 3 |
| Link strength | how sure a connection is: **confirmed**, **likely** or **possible** |
| ACH | Analysis of Competing Hypotheses: prefer the explanation with the least evidence against it |
| Open question | something the evidence cannot answer; say so instead of guessing |
| Executive summary | one page for the decision-maker: what happened, what it means, what was done, what to decide |
| Redaction | removing secrets and personal details from every excerpt before a report leaves you |
| Retest | checking fixes, under new written permission |
| Regression | something that worked before a change and fails after it |
| Risk acceptance | a signed, dated decision to live with a risk until a set date |

## The four phases (NIST SP 800-115)

| Phase | At TundeMart |
| --- | --- |
| Planning | the letter, the scope, the rules, the window |
| Discovery | mapping hosts, ports, pages and people's public details |
| Attack | testing each weakness without going past the rules |
| Reporting | notes with times from the first morning, then the report and the retest |

## Rating a finding

| Score (likelihood × impact) | Rating |
| --- | --- |
| 9 | Critical |
| 6 | High |
| 3 or 4 | Medium |
| 1 or 2 | Low |

TundeMart's register: 7 Critical, 6 High, 3 Medium, 1 Low. Number findings after sorting, so F-01 is the worst. Before anything goes in the report, check its evidence: no evidence, retest it or leave it out.

## The report, in layers

| Section | For | Holds |
| --- | --- | --- |
| Executive summary | Tunde | one page in plain words, ending with the decisions needed |
| Scope, method, limits | both | the letter, the rules, the dates, what was not tested |
| Incidents | both | the timeline, every link with its strength word |
| Findings | Chidi | rating and why, where, evidence, fix, check |
| Observations | Tunde | out-of-scope things that need a decision |
| Appendices | Chidi | command log, evidence hashes, glossary |

Plain writing: short sentences, everyday words, impact in customers, money and time, bad news first and then what was done about it. Strength words carry over: *may be* for possible, *most likely* for likely.

Prove exposure without copying secrets (rule 5): `curl -sI` shows that `/.env` answers `200` and its length, without anyone reading the password. Deliver encrypted, to named readers, with the passphrase sent another way, and show the draft to the people it describes before the meeting.

## Retest and close

| 12 March | Retest | Status |
| --- | --- | --- |
| failed | passes | fixed |
| failed | fails | still open: needs a fix date or a signed acceptance |
| passed | fails | broken by the change: a regression, blocks closing |
| passed | passes | still works |

- New dates need a new letter; the first window closed at 17:00 on 16 March.
- See every check **fail** where the problem exists before you trust its PASS.
- Check the setting in effect: the SSH server uses the **first** value it reads (`sudo sshd -T` shows them).
- Retest the class of problem: `/.env.bak` and `/.git/config` as well as `/.env`.
- Close out: test accounts deleted, the tester's access removed, evidence handed over and your copies deleted, every open finding accepted in writing, the final report sent.
- Keep checking: run the suite weekly from a root-owned script nobody else can edit, and report what changed.

## Lab commands

```shell sim label="Analyst workstation"
curl -sI https://shop.tundemart.internal/
curl -sI https://staging.tundemart.internal/
curl -sI https://staging.tundemart.internal/.env
openssl s_client -connect staging.tundemart.internal:443 -tls1_1 -cipher "DEFAULT:@SECLEVEL=0" -brief
```

```shell sim label="Web server" host="web01"
grep -E "^(PermitRootLogin|PasswordAuthentication)" /etc/ssh/sshd_config
ss -tln
grep -v nologin /etc/passwd
```

## Python patterns

```python
import ipaddress
import re

def rating(likelihood, impact, exploited=False):
    score = (3 if exploited else likelihood) * impact
    return "Critical" if score == 9 else "High" if score >= 6 else "Medium" if score >= 3 else "Low"

print(rating(2, 3), rating(1, 3, exploited=True))                       # High Critical

by_network = {}
for address in ["203.0.113.62", "198.51.100.140", "203.0.113.45"]:
    net = str(ipaddress.ip_network(address + "/24", strict=False))
    by_network.setdefault(net, []).append(address)
print(by_network)                                                       # a shared range is a clue, not proof

def redact(text):
    text = re.sub(r"(session=)[A-Za-z0-9]+", r"\1[removed]", text)
    text = re.sub(r"(password=)\S+", r"\1[removed]", text, flags=re.IGNORECASE)
    return re.sub(r"\b(\d{4}) \d{3} \d{2}(\d{2})\b", r"\1 *** **\2", text)

print(redact("session=9d41c07be2 DB_PASSWORD=example-only phone 0800 555 0102"))

STATUS = {(False, True): "fixed", (False, False): "still open",
          (True, False): "broken by the change", (True, True): "still works"}
print(STATUS[(True, False)])                                            # broken by the change

last_week = {"ssh": True, "env": True}
this_week = {"ssh": False, "env": True}
print([check for check, ok in this_week.items() if last_week.get(check) != ok])   # ['ssh']
```

## Keep going

Practise only where you are allowed to: OWASP Juice Shop or DVWA on your own computer, CyLab Security Academy (Carnegie Mellon's free challenges, formerly picoCTF), OverTheWire's Bandit, TryHackMe and Hack The Box. Write up each one as finding, evidence, fix and check. Never test anyone's system without written permission.
