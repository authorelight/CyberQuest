---
title: Firewalls and Default Deny
---
Saturday's scanner came in through port 443, the same door every customer uses. No firewall could have kept it out without keeping the customers out too. So what is a firewall for? Look at the shop server's:

```shell sim label="Web server" host="web01"
sudo ufw status verbose
```

`ufw`, the "uncomplicated firewall", is the tool Ubuntu uses to manage the firewall built into Linux. The line `Default: deny (incoming)` is good news: anything not on the list is refused. But the list has five open doors, and in Module 8 you found from the outside that two of them should not be there: MySQL on port 3306 and Chidi's forgotten Python file server on 8080, both open to the whole internet.

A firewall cannot tell a good customer from a bad one at an open door. What it does well is decide **which doors exist, and who may use each one**. This lesson is about getting that list right.

## How a firewall decides

Every packet carries a few facts: where it came from (the **source** address), where it is going (the destination address and **port**) and its protocol, TCP or UDP. A firewall compares those facts with its rules, **from the top down**. The first rule that matches decides: allow or deny. If no rule matches, the **default policy** decides.

Think of a guard at a gate with a clipboard. He reads his list from the top and stops at the first line that fits the visitor. If no line fits, the house rule applies: nobody else comes in. That house rule is **default deny**, and it is the most important line on the list, because it covers every visitor nobody thought of.

The firewall is also **stateful**: it remembers each conversation it let in, so the answers can go back out without a rule of their own.

Here is the guard in Python, with the shop's five rules. Rules are numbered from 1, as `ufw status numbered` shows them:

```python run
import ipaddress

RULES = [
    {"action": "allow", "port": 22, "source": "any"},
    {"action": "allow", "port": 80, "source": "any"},
    {"action": "allow", "port": 443, "source": "any"},
    {"action": "allow", "port": 3306, "source": "any"},
    {"action": "allow", "port": 8080, "source": "any"},
]

def matches(rule, packet):
    port_ok = rule["port"] in ("any", packet["port"])
    source_ok = rule["source"] == "any" or ipaddress.ip_address(packet["src"]) in ipaddress.ip_network(rule["source"])
    return port_ok and source_ok

def decide(rules, default, packet):
    for number, rule in enumerate(rules, start=1):
        if matches(rule, packet):
            return f"{rule['action']} (rule {number})"
    return f"{default} (default)"

for src, port in [("198.51.100.140", 443), ("203.0.113.45", 3306), ("198.51.100.77", 22), ("203.0.113.52", 25)]:
    print(f"{src:15} port {port:5} -> {decide(RULES, 'deny', {'src': src, 'port': port})}")
```

`enumerate(rules, start=1)` gives each rule with its number. `rule["port"] in ("any", packet["port"])` is true when the rule covers every port or exactly this one.

A customer reaches the shop, which is right. But a stranger reaches MySQL, and anyone on the internet may try SSH passwords, as `198.51.100.77` did successfully on Thursday. Only the last packet, to a port nobody opened, meets the default.

## Addresses and networks

The `ipaddress` module understands the network notation from Module 3. `10.10.0.0/24` means "every address that starts `10.10.0.`", which is TundeMart's office network:

```python run
import ipaddress

office = ipaddress.ip_network("10.10.0.0/24")
for address in ["10.10.0.7", "10.10.0.255", "10.10.1.7", "198.51.100.77"]:
    print(f"{address:14} in the office: {ipaddress.ip_address(address) in office}")
print(office.num_addresses, "addresses in", office)
print(ipaddress.ip_network("203.0.113.52").num_addresses, "address in a network of one")
```

`ip_address()` reads one address and `ip_network()` reads a range, and `in` checks whether the address falls inside the range. A single address is a network of one, which is how one rule can block one machine.

## Which doors should be open?

Go through the list and ask two questions of every rule: who needs this, and from where?

| Port | What answers | Who needs it | Decision |
| --- | --- | --- | --- |
| 80, 443 | nginx, the shop | every customer, from anywhere | keep open |
| 22 | SSH | Chidi and you, from the office | office network only |
| 3306 | MySQL on web01 | only the shop's own code, on the same machine | close |
| 8080 | Chidi's Python file server | nobody, since the design agency downloaded its file | close, then stop the program (Module 13) |

This is least privilege, from Module 1, applied to a network: open only what someone needs, only to the people who need it. A check like this can run against every server's rules every night:

```python run
RULES = [
    {"action": "allow", "port": 22, "source": "any"},
    {"action": "allow", "port": 80, "source": "any"},
    {"action": "allow", "port": 443, "source": "any"},
    {"action": "allow", "port": 3306, "source": "any"},
    {"action": "allow", "port": 8080, "source": "any"},
]
PUBLIC = {80, 443}     # the only ports the whole internet should reach

for number, rule in enumerate(RULES, start=1):
    if rule["action"] == "allow" and rule["source"] == "any" and rule["port"] not in PUBLIC:
        print(f"rule {number}: port {rule['port']} is open to the whole internet")
```

Chidi has approved these changes in writing for today. One detail matters: you are connected to web01 **over SSH**. Add the new SSH rule before deleting the old one, so there is never a moment when nobody is allowed in:

```shell sim label="Web server" host="web01"
sudo ufw allow from 10.10.0.0/24 to any port 22 proto tcp
sudo ufw delete allow 22/tcp
sudo ufw delete allow 3306/tcp
sudo ufw delete allow 8080/tcp
sudo ufw status numbered
```

Deleting an `allow` rule hands those ports back to the default, which denies them. Three rules are left, each with a reason. Run Thursday's visitors through the new list:

```python run
import ipaddress

NEW_RULES = [
    {"action": "allow", "port": 80, "source": "any"},
    {"action": "allow", "port": 443, "source": "any"},
    {"action": "allow", "port": 22, "source": "10.10.0.0/24"},
]

def decide(rules, default, packet):
    for rule in rules:
        port_ok = rule["port"] in ("any", packet["port"])
        source_ok = rule["source"] == "any" or ipaddress.ip_address(packet["src"]) in ipaddress.ip_network(rule["source"])
        if port_ok and source_ok:
            return rule["action"]
    return default

for src, port, who in [("198.51.100.140", 443, "a customer"), ("203.0.113.45", 3306, "a stranger at MySQL"),
                       ("198.51.100.77", 22, "Thursday's SSH login"), ("10.10.0.7", 22, "Chidi in the office")]:
    print(f"{who:22} -> {decide(NEW_RULES, 'deny', {'src': src, 'port': port})}")
```

With these rules in place on Thursday, the login from `198.51.100.77` would have been refused before a password was even asked for. Chidi can still reach the server from the office, and from home once TundeMart's VPN is set up for him.

One thing the change does not do: the attacker's SSH session from `198.51.100.77`, which `last` showed in Module 11, is still connected. Firewalls check **new** connections; one that is already open carries on. Ending it is part of incident response, in Module 14.

## Order matters

Suppose that at 08:15 on Saturday Chidi had spotted `203.0.113.52` and typed `sudo ufw deny from 203.0.113.52`. ufw adds new rules at the **end** of the list:

```python run
import ipaddress

def matches(rule, packet):
    port_ok = rule["port"] in ("any", packet["port"])
    source_ok = rule["source"] == "any" or ipaddress.ip_address(packet["src"]) in ipaddress.ip_network(rule["source"])
    return port_ok and source_ok

def decide(rules, default, packet):
    for rule in rules:
        if matches(rule, packet):
            return rule["action"]
    return default

web = [{"action": "allow", "port": 80, "source": "any"}, {"action": "allow", "port": 443, "source": "any"}]
block = {"action": "deny", "port": "any", "source": "203.0.113.52"}
scanner = {"src": "203.0.113.52", "port": 443}
print("block added at the end:", decide(web + [block], "deny", scanner))
print("block added at the top:", decide([block] + web, "deny", scanner))
```

`web + [block]` makes a new list with the block at the end, and `[block] + web` puts it first. At the end, the `allow 443` rule matches first and the scanner walks straight past the block. That is why ufw has `insert`:

```shell sim label="Web server" host="web01"
sudo ufw insert 1 deny from 203.0.113.52
sudo ufw status numbered
```

Blocking one address is an emergency brake, not a defence. Thursday's attacker used three addresses in two hours; addresses are cheap. The lasting fixes for Saturday are Chidi's cheap "not found" page and the rate limits in Lesson 3.

## Traffic going out

Look again at the default line: `allow (outgoing)`. Web01 may start a connection to anywhere it likes. On Thursday, once the attacker had changed the cron script, the server itself fetched a program from `198.51.100.23` and then connected to it on port 4444. An **outgoing allow-list**, also called **egress filtering**, lets the server reach only the places it needs. Check Thursday's flows against one:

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

ALLOWED_OUT = {("10.10.0.31", "3306"), ("10.10.0.1", "53")}    # the database and the DNS server

for row in csv.DictReader(open("flows.csv")):
    if row["src"] == "10.10.0.21":
        verdict = "allowed" if (row["dst"], row["dst_port"]) in ALLOWED_OUT else "BLOCKED"
        where = f"{row['dst']}:{row['dst_port']}"
        print(row["time"], f"{where:20}", f"{row['bytes']:>6} bytes", verdict)
```

The allow-list is a **set** of `(address, port)` pairs, and `in` checks whether a flow's pair is on it. Both connections to `198.51.100.23` would have been refused. The connection to the database would still pass, because the shop needs it: egress filtering is one layer, not the whole answer.

Chidi will make this change on Monday, after a week of watching which outgoing connections web01 really makes, so that updates and the payment provider are on the list too. The lab is a safe place to see what it looks like:

```shell sim label="Web server" host="web01"
sudo ufw default deny outgoing
sudo ufw allow out to 10.10.0.1 port 53
sudo ufw allow out to 10.10.0.31 port 3306 proto tcp
sudo ufw status verbose
```

%% redteam Your firewall is visible from outside
In Module 8 your scan saw ports 3306 and 8080 from the office. Criminals see the same from the internet: services that scan every address on the internet every day sell lists of exposed databases and file servers. An open MySQL port is usually found within hours, and password guessing starts soon after.
%% end

%% blueteam Every rule needs a reason
Rules pile up: someone opens a port for a test and nobody closes it. ufw can store a reason with each rule, such as `sudo ufw allow 443/tcp comment 'shop for customers'`. Review the list every few months and delete every rule nobody can explain. Port 8080 would have been caught that way.
%% end

%% question q-fw-first | predict
What does this print?

```python
rules = [("allow", 443), ("deny", "any"), ("allow", 22)]
for action, port in rules:
    if port in ("any", 22):
        print(action)
        break
```
%% answer
deny
%% explain
The first rule only covers port 443. The second covers every port, so it matches and `break` stops the loop. The `allow 22` rule below it can never decide anything: in firewalls, the first match wins.
%% end

%% question q-fw-ssh | choice
You are logged in to web01 over SSH and want SSH open only to the office. Why add `allow from 10.10.0.0/24 to any port 22` **before** deleting `allow 22/tcp`?
%% choice correct
So there is never a moment when no rule allows a new SSH connection, which could lock you and Chidi out
%% choice
Because ufw refuses to delete a rule while another rule for the same port is missing
%% choice
Because deleting the old rule first would end every open SSH session at once
%% choice
Because rules for the office network must always come first in the list
%% explain
Firewalls check new connections, so your current session survives either way. But if the old rule goes first and anything goes wrong before the new one is added, the next SSH connection is refused and nobody can get back in without walking to the machine.
%% end

%% question q-fw-egress | multi
On Thursday, which of these would an outgoing allow-list of only DNS and the database have stopped?
%% choice correct
Web01 fetching `x.sh` from `198.51.100.23` on port 80
%% choice correct
Web01 connecting to `198.51.100.23` on port 4444
%% choice
The attacker logging in over SSH as `emeka`
%% choice
Web01 talking to the database on port 3306
%% choice
Saturday's scan of the shop on port 443
%% explain
Egress filtering controls connections the server **starts**. The SSH login and the scan were incoming, and the database is on the allow-list because the shop needs it.
%% end

## Your turn

%% exercise ex-fw-match | Does this rule match?
Write `matches(rule, packet)`. A rule has `"port"` (a number or `"any"`) and `"source"` (an address, a network such as `"10.10.0.0/24"`, or `"any"`). A packet has `"src"` and `"port"`. Return `True` if the rule covers the packet's port **and** its source address.
%% starter
import ipaddress

def matches(rule, packet):
    port_ok = rule["port"] == "any" or rule["port"] == packet["port"]
    # Now the source: "any", or the address must be inside the network
%% solution
import ipaddress

def matches(rule, packet):
    port_ok = rule["port"] == "any" or rule["port"] == packet["port"]
    source_ok = rule["source"] == "any" or ipaddress.ip_address(packet["src"]) in ipaddress.ip_network(rule["source"])
    return port_ok and source_ok
%% tests
office_ssh = {"action": "allow", "port": 22, "source": "10.10.0.0/24"}
expect(matches(office_ssh, {"src": "10.10.0.7", "port": 22}), True, "Chidi's laptop over SSH")
expect(matches(office_ssh, {"src": "198.51.100.77", "port": 22}), False, "SSH from the internet")
expect(matches(office_ssh, {"src": "10.10.0.7", "port": 443}), False, "the right address, another port")
expect(matches(office_ssh, {"src": "10.10.0.255", "port": 22}), True, "the last address in the office")
expect(matches(office_ssh, {"src": "10.10.1.7", "port": 22}), False, "a neighbouring network")
expect(matches({"action": "deny", "port": "any", "source": "203.0.113.52"}, {"src": "203.0.113.52", "port": 443}), True, "one address, every port")
expect(matches({"action": "allow", "port": 443, "source": "any"}, {"src": "203.0.113.52", "port": 443}), True, "anyone on 443")
%% hint
`ipaddress.ip_address(packet["src"]) in ipaddress.ip_network(rule["source"])` checks whether the address is inside the network, and a single address works as a network of one.
%% hint
Write `source_ok = rule["source"] == "any" or ...`; `or` stops at `"any"` before trying to read it as a network. Then `return port_ok and source_ok`.
%% end

%% exercise ex-fw-decide | First match wins
Write `decide(rules, default, packet)` that returns the `"action"` of the **first** rule that matches the packet, or `default` if none does. `matches()` from the last exercise is ready for you.
%% starter
import ipaddress

def matches(rule, packet):
    port_ok = rule["port"] == "any" or rule["port"] == packet["port"]
    source_ok = rule["source"] == "any" or ipaddress.ip_address(packet["src"]) in ipaddress.ip_network(rule["source"])
    return port_ok and source_ok

def decide(rules, default, packet):
    # Return the action of the first matching rule
%% solution
import ipaddress

def matches(rule, packet):
    port_ok = rule["port"] == "any" or rule["port"] == packet["port"]
    source_ok = rule["source"] == "any" or ipaddress.ip_address(packet["src"]) in ipaddress.ip_network(rule["source"])
    return port_ok and source_ok

def decide(rules, default, packet):
    for rule in rules:
        if matches(rule, packet):
            return rule["action"]
    return default
%% tests
NEW = [{"action": "allow", "port": 22, "source": "10.10.0.0/24"},
       {"action": "allow", "port": 80, "source": "any"},
       {"action": "allow", "port": 443, "source": "any"}]
expect(decide(NEW, "deny", {"src": "198.51.100.140", "port": 443}), "allow", "a customer")
expect(decide(NEW, "deny", {"src": "198.51.100.77", "port": 22}), "deny", "SSH from the internet")
expect(decide(NEW, "deny", {"src": "10.10.0.5", "port": 22}), "allow", "SSH from the office")
expect(decide(NEW, "deny", {"src": "203.0.113.45", "port": 3306}), "deny", "MySQL from outside")
block = {"action": "deny", "port": "any", "source": "203.0.113.52"}
expect(decide([block] + NEW, "deny", {"src": "203.0.113.52", "port": 443}), "deny", "block at the top")
expect(decide(NEW + [block], "deny", {"src": "203.0.113.52", "port": 443}), "allow", "block at the end")
expect(decide([], "allow", {"src": "10.10.0.9", "port": 25}), "allow", "no rules, default allow")
%% hint
Loop over the rules in order and `return rule["action"]` as soon as `matches(rule, packet)` is true.
%% hint
Put `return default` after the loop, not inside it, so every rule gets its turn first.
%% end

%% exercise ex-fw-hidden | Challenge: rules that never decide anything
A rule is **hidden** if a single earlier rule matches every packet it would match, so it can never be the first match. Write `hidden_rules(rules)` that returns the numbers (counting from 1) of the hidden rules. An earlier rule covers a later one when:

- its port is `"any"` or the same as the later rule's port, **and**
- its source is `"any"`, or the later rule's source is a network (not `"any"`) that lies inside it. `ipaddress.ip_network(a).subnet_of(ipaddress.ip_network(b))` is `True` when network `a` lies inside network `b`.
%% starter
import ipaddress

def covers(earlier, later):
    port_ok = earlier["port"] == "any" or earlier["port"] == later["port"]
    # source: earlier "any" covers everything; later "any" is only covered by "any"
    pass

def hidden_rules(rules):
    hidden = []
    # For each rule, does any earlier rule cover it?
    return hidden
%% solution
import ipaddress

def covers(earlier, later):
    port_ok = earlier["port"] == "any" or earlier["port"] == later["port"]
    if earlier["source"] == "any":
        source_ok = True
    elif later["source"] == "any":
        source_ok = False
    else:
        source_ok = ipaddress.ip_network(later["source"]).subnet_of(ipaddress.ip_network(earlier["source"]))
    return port_ok and source_ok

def hidden_rules(rules):
    hidden = []
    for i, rule in enumerate(rules):
        if any(covers(earlier, rule) for earlier in rules[:i]):
            hidden.append(i + 1)
    return hidden
%% tests
def R(action, port, source):
    return {"action": action, "port": port, "source": source}
expect(hidden_rules([R("deny", 3306, "any"), R("allow", 3306, "10.10.0.0/24")]), [2], "the office allow comes too late")
expect(hidden_rules([R("allow", 22, "10.10.0.0/24"), R("deny", 22, "any")]), [], "narrow first, then broad is fine")
expect(hidden_rules([R("allow", "any", "10.10.0.0/24"), R("deny", 22, "10.10.0.5")]), [2], "one address inside the office")
expect(hidden_rules([R("allow", 22, "10.10.0.0/25"), R("allow", 22, "10.10.0.0/24")]), [], "a wider network is not hidden")
expect(hidden_rules([R("allow", 80, "any"), R("allow", 443, "any"), R("deny", "any", "203.0.113.52")]), [], "no single rule covers every port")
expect(hidden_rules([R("allow", 443, "any"), R("allow", 80, "any"), R("deny", 443, "203.0.113.52"), R("deny", 80, "203.0.113.52")]), [3, 4], "both blocks come too late")
expect(hidden_rules([]), [], "no rules")
%% hint
In `covers`, deal with the sources in three steps: earlier `"any"` covers everything; otherwise a later `"any"` is not covered; otherwise compare the two networks with `subnet_of`.
%% hint
In `hidden_rules`, `rules[:i]` is every rule before rule `i`, and `any(covers(earlier, rule) for earlier in rules[:i])` asks whether one of them covers it. Add `i + 1`, because rules are numbered from 1.
%% end

## What you learned

- A firewall checks each new connection against its rules from the top; the **first match** decides, and the **default policy** covers everything else. Default deny is the most important rule.
- It decides which doors exist and who may use each. It cannot tell a customer from a scanner at an open door.
- Web01 now allows the shop to everyone, SSH only from the office, and nothing else. Add new access before removing old access, and remember that open connections carry on.
- New ufw rules go at the end; use `insert 1` for a block that must come first. Blocking single addresses is an emergency brake.
- **Egress filtering** limits where the server itself may connect, and would have stopped Thursday's download and port 4444.
