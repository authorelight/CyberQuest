---
title: "Names and Neighbours: DNS, DHCP and ARP"
---
In every lesson so far you typed names like `shop.tundemart.internal`, and something quietly turned them into numbers. When your workstation joined the network this morning, something gave it the address `10.10.0.5`. And when it sends a packet to the router, something finds the router's network card among all the devices in the office.

Those three helpers are **DNS**, **DHCP** and **ARP**. They run on every network in the world, they were designed for friendly networks where everyone tells the truth, and that makes them favourite targets for attackers. It also makes them excellent witnesses, because they keep records. By the end of this lesson you will use those records to answer a question from Module 1: did anyone at TundeMart open the link in the phishing text?

## DNS: the network's phone book

The **Domain Name System** turns names into addresses, like looking up a name in a phone book to get the number. Your machine does not hold the whole book. It asks a **resolver**, a server whose job is to find answers. If the resolver does not know a name, it asks the servers in charge of that name, then remembers the answer for a while, so the next lookup is instant.

```shell sim label="Analyst workstation"
cat /etc/resolv.conf
cat /etc/hosts
dig shop.tundemart.internal
dig +short tundemart.example
```

`/etc/resolv.conf` names the resolver: the office router, `10.10.0.1`. `/etc/hosts` is a short list on your own machine that is checked **before** DNS, so whatever it says wins. In `dig`'s answer, `300` is the **TTL** (time to live): how many seconds the answer may be remembered. `+short` prints the answer alone.

```python run
hosts = {"localhost": "127.0.0.1", "lab-ws": "10.10.0.5"}
dns = {"shop.tundemart.internal": "10.10.0.21", "tundemart.example": "192.0.2.10"}

def resolve(name):
    if name in hosts:
        return hosts[name]
    return dns.get(name, "NXDOMAIN")

for name in ["lab-ws", "shop.tundemart.internal", "nothere.example"]:
    print(name, "->", resolve(name))
```

`NXDOMAIN` is the DNS word for "no such name". Because the hosts file is checked first, an attacker who can change it can send you anywhere: a bank's name pointing at their own server, for example.

## The kinds of record

A name can hold several kinds of **record**, each answering a different question:

| Record | Answers the question |
| --- | --- |
| `A` | What is this name's IPv4 address? |
| `AAAA` | What is its IPv6 address? |
| `CNAME` | Which other name is this one an alias for? |
| `MX` | Which server receives email for this domain? |
| `TXT` | Any notes the owner publishes, such as email security rules |
| `NS` | Which servers are in charge of this domain's records? |
| `PTR` | Which name belongs to this address? (a reverse lookup) |

```shell sim label="Analyst workstation"
dig +short tundemart.example MX
dig +short tundemart.example TXT
dig +short _dmarc.tundemart.example TXT
dig +short tundemart.example NS
dig -x 10.10.0.21 +short
```

The two `TXT` records protect TundeMart's email. **SPF** (`v=spf1 mx -all`) says only the servers in the `MX` record may send email as `@tundemart.example`, and to fail everything else. **DMARC** (`p=reject`) tells other mail servers to reject messages that fail. Together they stop a scammer from sending email that claims to come from `@tundemart.example`, which is exactly why the phisher in Module 1 used a different name and a text message instead.

```python run
answer = "tundemart.example.\t300\tIN\tMX\t10 mail.tundemart.example."
fields = answer.split()
record = {"name": fields[0], "ttl": int(fields[1]), "type": fields[3], "value": " ".join(fields[4:])}
print(record)
print("Mail for", record["name"], "goes to", record["value"].split()[-1])
```

`\t` inside quotes stands for a tab, the gap `dig` puts between columns, and `split()` with no argument splits at tabs as well as spaces.

%% question q-dns-mx | choice
A supplier's mail server wants to deliver an invoice to `tunde@tundemart.example`. Which record does it look up to find where to send it?
%% choice
`A` for `tundemart.example`
%% choice correct
`MX` for `tundemart.example`
%% choice
`PTR` for the supplier's own address
%% explain
The `MX` (mail exchanger) record names the server that accepts email for a domain, here `mail.tundemart.example`. The sending server then looks up that name's `A` record to get its address.
%% end

## DNS as a witness

Every lookup passes through the resolver, and TundeMart's router keeps a log of them. Here is the twist: on Wednesday afternoon, Chidi forwarded the phishing text to the staff group chat as a warning, **with the link still in it**. Zainab has exported the router's DNS log for that afternoon.

%% file dns.log
time      client      type  name                           answer
15:02:11  10.10.0.7   A     mail.tundemart.example         192.0.2.20
15:09:48  10.10.0.12  A     www.tundemart.example          192.0.2.10
15:14:40  10.10.0.9   A     tundemart.example              192.0.2.10
15:20:52  10.10.0.14  A     tundemart-staff-login.example  203.0.113.80
15:31:07  10.10.0.7   A     shop.tundemart.internal        10.10.0.21
15:40:19  10.10.0.41  A     update.windows.example         192.0.2.70
16:05:02  10.10.0.14  A     tundemart-staff-login.example  203.0.113.80
16:30:45  10.10.0.9   A     fonts.cdn.example              192.0.2.60
%% end

%% file dhcp-leases.csv
ip,mac,hostname,leased_at
10.10.0.5,02:42:0a:0a:00:05,lab-ws,2026-03-12 08:05
10.10.0.7,8c:85:90:1a:2b:3c,chidi-laptop,2026-03-11 08:40
10.10.0.9,3c:22:fb:91:4e:07,amara-phone,2026-03-11 09:12
10.10.0.12,a4:83:e7:55:10:9d,zainab-phone,2026-03-11 08:55
10.10.0.14,f0:d5:bf:3a:77:21,dispatch-tablet,2026-03-11 07:30
%% end

```shell sim label="Analyst workstation"
grep staff-login evidence/dns.log
whois tundemart-staff-login.example
curl http://tundemart-staff-login.example/verify
```

Two lookups of the phishing name, six minutes after the warning and again at 16:05, both from `10.10.0.14`. `whois` shows the domain was registered on 9 March, two days before the text arrived. Brand-new domains are one of the strongest signs of phishing. The lab refuses the last command, and so should you: never open a phishing link "to see", because the visit itself can tell the attacker that someone took the bait.

```python run
lines = open("dns.log").read().splitlines()
for line in lines[1:]:
    time, client, kind, name, answer = line.split()
    if "staff-login" in name:
        print(time, client, "looked up", name)
```

`time, client, kind, name, answer = line.split()` stores the five columns in five names at once. `lines[1:]` skips the heading.

```python run
from collections import Counter

lines = open("dns.log").read().splitlines()
clients = Counter(line.split()[1] for line in lines[1:])
for client, count in clients.most_common():
    print(client, count)
```

`Counter(... for line in ...)` counts the clients straight from the lines, without building a list first.

## DHCP: how a device gets its address

A phone that joins the office Wi-Fi does not know which address to use. It gets one from a **DHCP** server (Dynamic Host Configuration Protocol), usually the router, in a four-step conversation known as **DORA**:

1. **Discover**: the device shouts to the whole network, "Is there a DHCP server?"
2. **Offer**: the server replies, "You can have `10.10.0.14`."
3. **Request**: "I'll take it."
4. **Acknowledge**: "It's yours for 24 hours."

The loan is called a **lease**. Along with the address, the server hands over the network size, the gateway and the DNS resolver, which is how your workstation knew to ask `10.10.0.1`.

```shell sim label="Analyst workstation"
ip route
cat /var/lib/dhcp/dhclient.leases
grep 10.10.0.14 evidence/dhcp-leases.csv
```

`proto dhcp` in the route shows where the settings came from, and the lease file shows what was handed over: `routers`, `domain-name-servers` and a lease time of 86,400 seconds. The router's lease list answers the question the DNS log raised: `10.10.0.14` is the **dispatch tablet**, the one the delivery riders share.

```python run
leases = {}
for line in open("dhcp-leases.csv").read().splitlines()[1:]:
    ip, mac, hostname, leased_at = line.split(",")
    leases[ip] = hostname

for line in open("dns.log").read().splitlines()[1:]:
    fields = line.split()
    if "staff-login" in fields[3]:
        print(fields[0], leases.get(fields[1], "unknown device"))
```

Joining two records on a shared value, here the IP address, is the bread and butter of investigations. Leases change over time, which is why the lease list keeps times: an address belongs to a device only for a while.

```python run
from datetime import datetime, timedelta

leased_at = datetime(2026, 3, 12, 8, 5)
expires = leased_at + timedelta(seconds=86400)
print("Lease ends:", expires)
print("Hours:", 86400 // 3600)
```

`datetime` holds a date and time, and adding a `timedelta` (a length of time) moves it forward. `//` divides and drops the remainder.

%% redteam A rogue DHCP server
DHCP believes the first server that answers. An attacker's laptop that answers faster than the router can hand out itself as the gateway and DNS resolver, and then every packet and lookup in the office passes through it.
%% end

## ARP: finding the neighbour's card

IP addresses get a packet to the right network, but the final hop on a local network is delivered by **MAC address**, the link layer from lesson 1. **ARP** (Address Resolution Protocol) bridges the two. Before talking to `10.10.0.1`, a machine shouts to everyone nearby: "Who has `10.10.0.1`? Tell `10.10.0.5`." The router replies with its MAC address, and the answer is kept in a **neighbour table**.

```shell sim label="Shop web server" host="web01"
ip neigh
```

Each line pairs an address with the MAC address that answered for it. `REACHABLE` means recently confirmed; `STALE` means remembered but not checked lately. Compare `10.10.0.9` here with the lease list: the same MAC, `3c:22:fb:91:4e:07`, which is Amara's phone.

ARP has a weakness: any device can answer, and nothing checks the answer. In **ARP spoofing**, an attacker tells everyone "`10.10.0.1` is at **my** MAC address". Traffic meant for the router flows through the attacker's machine first: a **man-in-the-middle** attack. The tell-tale sign is one MAC address answering for two IP addresses.

```python run
table = {
    "10.10.0.1": "aa:bb:cc:00:66:66",
    "10.10.0.5": "02:42:0a:0a:00:05",
    "10.10.0.9": "3c:22:fb:91:4e:07",
    "10.10.0.66": "aa:bb:cc:00:66:66",
}
owners = {}
for ip, mac in table.items():
    owners.setdefault(mac, []).append(ip)
for mac, ips in owners.items():
    if len(ips) > 1:
        print("One card claims several addresses:", mac, ips)
```

`owners.setdefault(mac, [])` gives the list for that MAC address, creating an empty one the first time, so each address can be added to it. In this snapshot, the device at `10.10.0.66` is also claiming to be the router.

%% question q-arp-predict | predict
What does this program print?

```python
table = {"10.10.0.1": "aa:aa", "10.10.0.7": "bb:bb", "10.10.0.66": "aa:aa"}
macs = list(table.values())
print(len(macs), len(set(macs)))
```
%% answer
3 2
%% explain
There are three entries, but a set keeps each value once, and only two different MAC addresses appear. When the two numbers differ, some card is answering for more than one address, which is worth a closer look.
%% end

%% blueteam Warn without arming
When you forward a phishing warning, break the link so nobody can tap it: `hxxp://tundemart-staff-login[.]example`. This is called **defanging**. A DNS block on the router would also have stopped the tablet from reaching the site at all.
%% end

## Your turn

%% exercise ex-dns-type | Read a DNS answer
`answer` holds one line of `dig` output. Print the record type, then the value, separated by a space. The value is everything after the type.

```output
MX 10 mail.tundemart.example.
```
%% starter
answer = "tundemart.example.\t300\tIN\tMX\t10 mail.tundemart.example."
# Print the type and the value
%% solution
answer = "tundemart.example.\t300\tIN\tMX\t10 mail.tundemart.example."
fields = answer.split()
print(fields[3], " ".join(fields[4:]))
%% tests
expect_output("MX 10 mail.tundemart.example.")
check("MX 10" not in source(), "works the answer out from the line")
%% hint
`answer.split()` gives the columns: name, TTL, class, type, and then the value, which may itself contain spaces.
%% hint
The type is `fields[3]`; `" ".join(fields[4:])` glues the rest back together.
%% end

%% exercise ex-dns-resolve | Hosts file first
Write a function `resolve(name, hosts, dns)` that returns the address for `name`. Check the `hosts` dictionary first, then the `dns` dictionary, and return `"NXDOMAIN"` if neither has the name.
%% starter
def resolve(name, hosts, dns):
    # hosts wins, then dns, then "NXDOMAIN"
    pass
%% solution
def resolve(name, hosts, dns):
    if name in hosts:
        return hosts[name]
    if name in dns:
        return dns[name]
    return "NXDOMAIN"
%% tests
hosts = {"lab-ws": "10.10.0.5"}
dns = {"shop.tundemart.internal": "10.10.0.21", "lab-ws": "10.10.0.99"}
expect(resolve("shop.tundemart.internal", hosts, dns), "10.10.0.21", "found in DNS")
expect(resolve("lab-ws", hosts, dns), "10.10.0.5", "the hosts file wins")
expect(resolve("nothere.example", hosts, dns), "NXDOMAIN", "an unknown name")
expect(resolve("bank.example", {"bank.example": "203.0.113.66"}, {"bank.example": "192.0.2.50"}), "203.0.113.66", "a tampered hosts file wins too")
%% hint
Check `if name in hosts:` before looking anywhere else.
%% hint
Return as soon as you find the name. If neither check returns, the last line returns `"NXDOMAIN"`.
%% end

%% exercise ex-dns-who | Challenge: who opened the link?
Write a function `who_looked_up(dns_lines, lease_lines, word)` that answers the investigation in one go. `dns_lines` are the lines of `dns.log` and `lease_lines` the lines of `dhcp-leases.csv`, both starting with a heading line. Return a sorted list of the **host names** of the devices that looked up a name containing `word`, each listed once. A client missing from the leases is listed as `"unknown"`.

For the attached files, `who_looked_up(dns, leases, "staff-login")` returns `["dispatch-tablet"]`.
%% starter
def who_looked_up(dns_lines, lease_lines, word):
    # 1. Build a dictionary from IP address to host name
    # 2. Find the clients that looked up a matching name
    pass
%% solution
def who_looked_up(dns_lines, lease_lines, word):
    names = {}
    for line in lease_lines[1:]:
        fields = line.split(",")
        names[fields[0]] = fields[2]
    found = set()
    for line in dns_lines[1:]:
        fields = line.split()
        if word in fields[3]:
            found.add(names.get(fields[1], "unknown"))
    return sorted(found)
%% tests
dns = open("dns.log").read().splitlines()
leases = open("dhcp-leases.csv").read().splitlines()
expect(who_looked_up(dns, leases, "staff-login"), ["dispatch-tablet"], "the phishing name")
expect(who_looked_up(dns, leases, "tundemart"), ["amara-phone", "chidi-laptop", "dispatch-tablet", "zainab-phone"], "every TundeMart lookup")
expect(who_looked_up(dns, leases, "windows"), ["unknown"], "a server with a fixed address is not in the leases")
expect(who_looked_up(dns, leases, "nothing-matches"), [], "no matches")
%% hint
Lease lines split at commas: the IP address is field 0 and the host name field 2.
%% hint
DNS log lines split at spaces: the client is field 1 and the name looked up is field 3.
%% hint
Collect host names in a set so each appears once, then return `sorted(found)`.
%% end

## What you learned

- **DNS** turns names into addresses through a **resolver**; `/etc/hosts` is checked first and wins. **TTL** says how long an answer may be remembered, and `NXDOMAIN` means no such name.
- Record types: `A`, `AAAA`, `CNAME`, `MX` (mail), `TXT` (including SPF and DMARC email protection), `NS` and `PTR` (reverse).
- DNS logs show which device looked up which name and when; `whois` shows when a domain was registered, and brand-new domains are a phishing sign.
- **DHCP** leases addresses in four steps (**DORA**) and also hands out the gateway and resolver. Lease records link an IP address to a device for a period of time.
- **ARP** finds the MAC address behind a local IP address. **ARP spoofing** puts an attacker in the middle; one MAC answering for several addresses is the sign.
- Defang links in warnings, and never open a phishing link to see what happens.
