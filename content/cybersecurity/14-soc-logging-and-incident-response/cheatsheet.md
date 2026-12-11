---
title: "SOC Logging and Incident Response: cheat sheet"
---
## Words

| Word | Meaning |
| --- | --- |
| SOC | security operations centre: the people who watch for attacks and respond |
| Triage | sorting alerts by urgency, not by arrival |
| True / false positive | the alert describes something that did / did not happen |
| Benign positive | a correct alert about something harmless, such as an expected update |
| Correlation | linking alerts and events that belong to one story |
| Enrichment | adding outside knowledge, such as an intelligence bulletin |
| Defanging | writing `198.51.100[.]23` or `hxxp://` so a link cannot be clicked |
| Timeline | every event from every record, on one clock, in order |
| UTC, ISO 8601 | the reference clock; `2026-03-12T08:05:44Z` (Lagos is UTC + 1) |
| SIEM | collects, normalises, stores, searches and alerts on logs from every machine |
| Kill chain | seven attack stages; break one link and that attack fails |
| ATT&CK tactic / technique | the attacker's goal (why) / their method (how), with IDs such as `T1078` |
| IOC | indicator of compromise: an address, domain, hash or file name |
| Dwell time | from the start of an attack until someone notices |
| Order of volatility | collect what disappears fastest first |
| Chain of custody | who collected each piece of evidence, when, and where it is kept |
| Containment, eradication, recovery | stop it spreading; remove every foothold; return to normal safely |
| Blameless review | asks how the system allowed a mistake, not who to punish |

## Triage and escalation

1. Is it real? 2. Is it bad? 3. Did it work? 4. What is it connected to?

Check the present (`w`, `last`, `ss -tnp`, `ps -ef`), save the output with the time, then escalate:

```
WHAT    someone is logged in to the shop server as emeka
WHEN    since 09:05:44, still connected at 09:15:42
WHERE   web01 (10.10.0.21), from 198.51.100.77
IMPACT  the server runs a program from 198.51.100.23; 48,210 bytes went there
DONE    nothing changed; output saved
NEED    your yes to block both addresses; Chidi to end the session
```

Name the account, never the person. A firewall block stops **new** connections; an open session must be ended.

## Time formats

| Record | Looks like | Read with |
| --- | --- | --- |
| syslog, `auth.log` | `Mar 12 09:05:44` | `"%Y %b %d %H:%M:%S"` after adding the year, then `tzinfo=WAT` |
| nginx | `12/Mar/2026:09:07:20 +0100` | `"%d/%b/%Y:%H:%M:%S %z"` |
| flows, alerts | `09:05:44` | add the date and the zone yourself |
| ISO 8601 | `2026-03-12T09:05:44+01:00` | `datetime.fromisoformat()` |

## The attack, stage by stage

| When (WAT) | What | ATT&CK |
| --- | --- | --- |
| Wed 11 Mar 15:20 | fake page captures the password | `T1598.003` |
| Thu 09:03 | `.env` downloaded | `T1552.001` |
| Thu 09:05 | login with the captured password | `T1078` |
| Thu 09:06 | `sudo` refused | `T1548.003` |
| Thu 09:09 | `update.sh` edited, run by cron | `T1053.003` |
| Thu 09:12 to 09:13 | web01 calls `198.51.100.23`, port 80 and 4444 | `T1071.001`, `T1571` |

The fourteen enterprise tactics, in ATT&CK's order and spelling: `Reconnaissance`, `Resource Development`, `Initial Access`, `Execution`, `Persistence`, `Privilege Escalation`, `Defense Evasion`, `Credential Access`, `Discovery`, `Lateral Movement`, `Collection`, `Command and Control`, `Exfiltration`, `Impact`. Each one not seen is a question to answer.

## The response

| Phase | At TundeMart |
| --- | --- |
| Preparation | rule 7 named Zainab; a one-page playbook comes next |
| Detection and analysis | `w` at 09:15, triage, timeline, ATT&CK |
| Containment | 09:24 firewall blocks; 09:31 account locked, session ended, job disabled |
| Eradication | remove every foothold (accounts, cron, keys, SUID, open ports); change every exposed secret |
| Recovery | root could not be ruled out, so rebuild from the hardening plan, then watch |
| Post-incident activity | blameless review; actions with owners and dates |

NIST's 2012 guide names those four phases; its April 2025 replacement (SP 800-61 Revision 3) files the same work under CSF 2.0's functions.

```
sudo usermod -L -e 1 emeka     # lock and expire: lock before ending the session
sudo pkill -KILL -u emeka      # end every process of the account
sudo kill 1420                 # after the cron line is disabled
```

Personal data at risk: under Nigeria's Data Protection Act 2023 (section 40), tell the NDPC within **72 hours** of becoming aware, and the people affected straight away if the risk to them is high. The decision belongs to the business and its lawyer; the analyst brings facts, unknowns and the clock.

## Lab commands

```shell sim label="Web server" host="web01"
w
ss -tnp
ps -ef
sudo ufw insert 1 deny from 198.51.100.77
sudo ufw deny out to 198.51.100.23
sha256sum /tmp/.cache/update.sh
```

## Python patterns

```python
from datetime import datetime, timedelta, timezone

WAT = timezone(timedelta(hours=1))

def syslog_utc(line, year=2026):                     # "Mar 12 09:05:44 ..." -> UTC
    local = datetime.strptime(f"{year} {line[:15]}", "%Y %b %d %H:%M:%S").replace(tzinfo=WAT)
    return local.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

def nginx_utc(line):                                 # "[12/Mar/2026:09:07:20 +0100]" -> UTC
    stamp = line.split("[", 1)[1].split("]", 1)[0]
    return datetime.strptime(stamp, "%d/%b/%Y:%H:%M:%S %z").astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

def refang(text):
    return text.replace("[.]", ".").replace("hxxp", "http")

print(syslog_utc("Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka"))   # 2026-03-12T08:05:44Z
print(nginx_utc('198.51.100.77 - - [12/Mar/2026:09:07:20 +0100] "GET /search"'))     # 2026-03-12T08:07:20Z
print(refang("hxxp://198.51.100[.]23/x.sh"))                                         # http://198.51.100.23/x.sh

events = [("2026-03-12T08:12:30Z", "flow", "48,210 bytes out"), ("2026-03-12T08:05:44Z", "auth", "emeka login")]
for when, source, text in sorted(events):                                            # a timeline is a sort
    print(when, source, text)

families = {}
for alert_id, source in [("A-1001", "203.0.113.45"), ("A-1003", "198.51.100.77"), ("A-1002", "203.0.113.45")]:
    families.setdefault(source, []).append(alert_id)
print(families)

aware = datetime.fromisoformat("2026-03-12T09:15:42+01:00")
print((aware + timedelta(hours=72)).strftime("%A %d %B %H:%M"))                     # Sunday 15 March 09:15
```
