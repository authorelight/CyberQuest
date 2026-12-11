---
title: "Network Defence and Traffic Analysis: cheat sheet"
---
## Words

| Word | Meaning |
| --- | --- |
| Baseline | what normal looks like; Saturday's was about 470 requests in ten minutes |
| Flow record | one connection: time, source, destination, port and bytes. How much, when and where, never what |
| Top talker | the address sending the most traffic |
| Firewall | decides which connections may pass, by address, port and direction |
| Default deny | anything no rule allows is refused |
| First match | rules are read from the top, and the first one that fits decides |
| Ingress, egress | traffic coming in; traffic going out |
| IDS | intrusion detection system: watches and alerts |
| IPS | intrusion prevention system: sits in the path and blocks |
| Network-based, host-based | watches the wire for many machines; watches one machine's logs and activity |
| Signature | a pattern known to mean trouble, such as `union select` or `sqlmap` |
| Normalise | decode and lower-case text before matching it |
| Threshold | an alert when a count or a rate goes past a limit |
| False positive, false negative | an alarm or block when nothing bad happened; a missed attack |
| Alert fatigue | so many false alarms that the real one is missed |
| Rate limit | a cap on requests from each address; the rest get `429 Too Many Requests` |
| Token bucket | each request takes a token; tokens come back at a steady rate, up to a burst size |
| fail2ban | reads logs and bans addresses that fail too often |
| Exfiltration | data leaving without permission |
| Beacon | malware checking in on a timer |
| DNS tunnelling | data hidden in the names being looked up |
| Entropy | how random text looks, in bits per character |

## Reading traffic

- Build a baseline from normal windows before you judge a busy one.
- Find the top talker and its share of all the traffic.
- Read the answers: many `404`s mean someone is guessing names; `502` and `504` mean the server is struggling.
- Read the user agent: scripts often say what they are (`python-requests`, `sqlmap`, `curl`).
- Ask why the server could not cope. Saturday's slow "not found" page managed about 25 a second against a scan of 28.

## ufw

| Command | What it does |
| --- | --- |
| `sudo ufw status verbose` | the rules and the default policies |
| `sudo ufw status numbered` | the rules with numbers, for `insert` and `delete` |
| `sudo ufw default deny incoming` | refuse anything coming in that no rule allows |
| `sudo ufw default deny outgoing` | the same for traffic going out; then allow each destination |
| `sudo ufw allow 443/tcp` | allow a port from anywhere |
| `sudo ufw allow from 10.10.0.0/24 to any port 22` | allow a port from one network only |
| `sudo ufw insert 1 deny from 203.0.113.52` | block an address at the top, so it wins |
| `sudo ufw limit 22/tcp` | refuse an address's sixth connection within 30 seconds |
| `sudo ufw allow out to 10.10.0.1 port 53` | allow one destination out |
| `sudo ufw delete allow 3306/tcp` | remove a rule |

Change a firewall only with permission, keep your own way in (SSH from the office) before closing others, and check `status` after every change.

## Rate limits and bans

```
# nginx: 5 requests a second from each address, bursts of 20, 429 for the rest
# (the first line goes in the http block, the next two in a server or location block)
limit_req_zone $binary_remote_addr zone=perclient:10m rate=5r/s;
limit_req zone=perclient burst=20 nodelay;
limit_req_status 429;

# fail2ban, /etc/fail2ban/jail.local: ban after 5 failures in 10 minutes, for 1 hour
[sshd]
enabled  = true
maxretry = 5
findtime = 10m
bantime  = 1h
```

- Rate limits stop guessing and floods. They cannot stop someone who has the real password: that needs a second factor.
- Count the right thing: `ufw limit` counts connections, fail2ban counts failed passwords.
- Leave room for many people behind one address, and run new rules in detect-only mode before they block.

## Signs of data going out

| Sign | Thursday's example |
| --- | --- |
| A server starting a conversation | web01 connecting to `198.51.100.23` |
| A destination never used before | `198.51.100.23` |
| An unusual port | 4444 |
| Unusual volume or timing | 48,210 bytes at 09:12:30 |
| A steady rhythm | the cron job, every five minutes |
| Long, random-looking DNS labels, many per domain | none in TundeMart's DNS log |

Write findings that say only what the evidence shows: "48 KB went to an unknown address" is a fact; "customer data was stolen" needs more proof.

## Lab commands

```shell sim label="Analyst workstation"
cut -d" " -f1 evidence/access-0307.log | sort | uniq -c
cut -d, -f2- evidence/flows.csv | grep "^10.10.0.21"
cat evidence/alerts.json
```

```shell sim label="Web server" host="web01"
sudo ufw status verbose
ss -tnp
sudo tcpdump -n -c 4
```

## Python patterns

```python
import ipaddress, math
from collections import Counter
from urllib.parse import unquote

def decide(rules, address, port):                      # first match wins, then default deny
    for action, source, rule_port in rules:
        inside = source == "any" or ipaddress.ip_address(address) in ipaddress.ip_network(source)
        if inside and rule_port in (None, port):
            return action
    return "deny"
RULES = [("deny", "203.0.113.52", None), ("allow", "any", 443), ("allow", "10.10.0.0/24", 22)]
print(decide(RULES, "203.0.113.52", 443), decide(RULES, "10.10.0.7", 22))   # deny allow

def normalise(text):                                   # decode until nothing changes
    while unquote(text) != text:
        text = unquote(text)
    return text.lower()
print(normalise("/%252Eenv"), "union select" in normalise("id=3%20UNION%20SELECT"))   # /.env True

def bucket(times, rate, burst):                        # a token bucket for one address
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
print(bucket([i / 28 for i in range(84)], 5, 20).count("allow"))   # 34 of Saturday's 84

def gaps(times):
    return [b - a for a, b in zip(times, times[1:])]
beat = gaps([0, 301, 599, 902, 1200])
print(max(beat) - min(beat))                           # 5: a steady rhythm

def entropy(text):
    counts = Counter(text)
    return sum(n / len(text) * math.log2(len(text) / n) for n in counts.values())
print(round(entropy("www"), 2), round(entropy("krsxg5baifrwg33vnz2caqjm"), 2))   # 0.0 4.25
```
