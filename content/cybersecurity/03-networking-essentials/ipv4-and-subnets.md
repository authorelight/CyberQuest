---
title: Addresses and Subnets
---
Your permission letter ends with a line that sounds simple: **anything outside `10.10.0.0/24` is out of scope**. Amara reads it over your shoulder. "So is `10.10.1.7` inside it? And what does the `/24` even mean?"

Getting this wrong has real consequences. Scan one address too many and you have tested a system nobody gave you permission to touch, which can break the law as well as your agreement. In this lesson you will learn to read IP addresses the way computers do, recognise the special ranges every analyst should know by heart, and work out exactly which addresses a network like `10.10.0.0/24` contains, with Python doing the arithmetic.

## What an IPv4 address is

An **IPv4 address** is four numbers separated by dots, such as `10.10.0.21`. Each number is called an **octet** and runs from 0 to 255. That gives about 4.3 billion possible addresses, which sounds like plenty until you count every phone, laptop, server and smart television in the world. The shortage is why the tricks later in this lesson exist, and why a newer system, **IPv6**, uses much longer addresses such as `2001:db8::1`. This course sticks to IPv4, which is still what you meet most.

```python run
address = "10.10.0.21"
parts = address.split(".")
print(parts)
for part in parts:
    number = int(part)
    print(part, "is fine" if 0 <= number <= 255 else "is too big")
```

Python's `ipaddress` module knows all the rules. `ipaddress.ip_address()` turns text into an address, and if the text is not a valid address it raises a `ValueError`. `try` and `except` catch that error so the program can carry on instead of stopping.

```python run
import ipaddress

for text in ["10.10.0.21", "10.10.0.300", "10.10.0", "shop"]:
    try:
        ipaddress.ip_address(text)
        print(text, "is a valid address")
    except ValueError:
        print(text, "is NOT a valid address")
```

## Why 255? Counting in bits

Computers store each octet as 8 **bits**: eight switches, each 0 or 1. Eight switches can make 256 patterns, from `00000000` (0) to `11111111` (255), which is where the limit comes from. A whole address is 32 bits.

```python run
address = "10.10.0.21"
bits = []
for part in address.split("."):
    bits.append(format(int(part), "08b"))
print(address)
print(".".join(bits))
```

`format(21, "08b")` writes 21 in binary (`b`), padded with zeros to 8 digits (`08`). You rarely need to read binary in security work, but it explains everything about subnets in the next sections.

## Private, public and special addresses

Some address ranges are set aside for **private** use inside homes and offices. Every office in the world can reuse them, because they are never sent across the internet:

| Range | Addresses from | to |
| --- | --- | --- |
| `10.0.0.0/8` | `10.0.0.0` | `10.255.255.255` |
| `172.16.0.0/12` | `172.16.0.0` | `172.31.255.255` |
| `192.168.0.0/16` | `192.168.0.0` | `192.168.255.255` |

How do private machines reach the internet, then? The office router performs **NAT** (network address translation): it sends everyone's traffic out under its own single public address and passes the replies back to the right machine. It works like a company switchboard: many extensions inside, one public phone number outside.

Two more ranges are worth knowing. `127.0.0.1` is **loopback**: "this machine", a conversation that never leaves the computer. And three ranges, `192.0.2.0/24`, `198.51.100.0/24` and `203.0.113.0/24`, are reserved for **documentation**: books and courses use them so that no real person's address appears in an example. This course uses them for every "internet" address, including the attackers'.

```python run
import ipaddress

private = [ipaddress.ip_network(n) for n in ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16"]]

def kind(text):
    ip = ipaddress.ip_address(text)
    if ip.is_loopback:
        return "loopback"
    for network in private:
        if ip in network:
            return "private"
    return "public"

for text in ["10.10.0.21", "172.20.1.5", "127.0.0.1", "203.0.113.45"]:
    print(text, kind(text))
```

`[... for n in ...]` builds a list in one line, and `ip in network` asks whether an address belongs to a network. Python also offers `ip.is_private`, but it counts the documentation ranges as private too, so for this course the check above is clearer.

%% question q-ip-private | choice
Which of these addresses is a **private** address?
%% choice correct
`172.20.1.5`
%% choice
`172.32.0.1`
%% choice
`203.0.113.45`
%% explain
The private range `172.16.0.0/12` runs from `172.16.0.0` to `172.31.255.255`, so `172.20.1.5` is inside and `172.32.0.1` falls one step outside. `203.0.113.45` is from a documentation range, standing in for a public internet address in this course.
%% end

## CIDR: describing a whole network

Writing out every address in a network would be tedious, so networks are written in **CIDR** notation: a starting address, a slash and a number. The number says how many bits, counted from the left, are fixed. Those bits are the **network part**; the rest are the **host part**, free to vary.

In `10.10.0.0/24`, the first 24 bits (the first three octets, `10.10.0`) are fixed and the last 8 bits vary. So the network holds every address from `10.10.0.0` to `10.10.0.255`. Think of a street: `/24` fixes the street name, and the last octet is the house number.

| CIDR | Fixed octets | Addresses |
| --- | --- | --- |
| `/8` | 1 | 16,777,216 |
| `/16` | 2 | 65,536 |
| `/24` | 3 | 256 |
| `/28` | 3 and a half | 16 |
| `/32` | all 4 | 1 (a single machine) |

Each extra bit halves the size. Two addresses in every network are special: the first is the **network address** (the name of the street) and the last is the **broadcast address** (a message to every house at once). The rest can be given to machines.

```python run
import ipaddress

net = ipaddress.ip_network("10.10.0.0/24")
print("Addresses:", net.num_addresses)
print("Network address:", net.network_address)
print("Broadcast address:", net.broadcast_address)
print("Usable by machines:", len(list(net.hosts())))
```

`net.hosts()` gives the usable addresses, and `list()` collects them so `len()` can count them.

%% question q-ip-fill | fill
Fill in the blank so the program prints `256`.

```python
import ipaddress
print(ipaddress.ip_network("10.10.0.0/___").num_addresses)
```
%% answer
24
%% expected
256
%% explain
A `/24` fixes 24 of the 32 bits, leaving 8 bits free, and 8 bits make 256 combinations. A `/16` would leave 16 bits free: 65,536 addresses.
%% end

Now Amara's question can be answered exactly.

```python run
import ipaddress

scope = ipaddress.ip_network("10.10.0.0/24")
for text in ["10.10.0.21", "10.10.1.7", "10.10.0.255", "10.1.0.21"]:
    print(text, "inside" if ipaddress.ip_address(text) in scope else "outside")
```

`10.10.1.7` differs in the third octet, which is part of the fixed street name, so it is on a different street altogether.

%% question q-ip-predict | predict
What does this program print?

```python
import ipaddress
net = ipaddress.ip_network("192.168.1.0/28")
print(net.num_addresses, net.broadcast_address)
```
%% answer
16 192.168.1.15
%% explain
A `/28` leaves 4 bits free, and 4 bits make 16 addresses: `192.168.1.0` to `192.168.1.15`. The last one, `.15`, is the broadcast address. Small networks like this are common for groups of servers.
%% end

## Your network in the lab

Your workstation already told you its network in the last lesson. Look again with this lesson's eyes:

```shell sim label="Analyst workstation"
ip addr
ip route
cat scope.txt
```

`inet 10.10.0.5/24 brd 10.10.0.255` reads as: my address is `10.10.0.5`, my network is a `/24`, and its broadcast address is `10.10.0.255`. Writing an address with its network size like this is called an **interface** address, and Python can work out the network from it.

```python run
import ipaddress

mine = ipaddress.ip_interface("10.10.0.5/24")
print("My address:", mine.ip)
print("My network:", mine.network)
print("Shop server is a neighbour:", ipaddress.ip_address("10.10.0.21") in mine.network)
```

## Scope checks with subnets

`scope.txt` is precise: the network is `10.10.0.0/24`, but two addresses inside it are still out of scope, the router (`.1`) and the card payment terminals (`.50`). The lab enforces this, and refuses whole ranges, because a range quietly includes the exceptions.

```shell sim label="Analyst workstation"
ping -c 1 db.tundemart.internal
ping 10.10.0.50
nmap 10.10.0.0/24
```

A scope check in Python needs both rules: inside the network, and not one of the exceptions.

```python run
import ipaddress

NETWORK = ipaddress.ip_network("10.10.0.0/24")
EXCLUDED = {"10.10.0.1", "10.10.0.50"}

targets = ["10.10.0.21", "10.10.0.50", "10.10.1.7", "10.10.0.31"]
for target in targets:
    allowed = ipaddress.ip_address(target) in NETWORK and target not in EXCLUDED
    print(target, "ALLOWED" if allowed else "REFUSED")
```

%% redteam What an intruder sees in a subnet
An attacker who gets into one machine reads its address and subnet first. A `/24` tells them exactly which 254 neighbours to try next, and a flat network lets them reach every one of them.
%% end

%% blueteam Split the network
Dividing a network into smaller subnets with a firewall between them is called **segmentation**. TundeMart's card terminals sit in the same `/24` as the web server; giving them their own subnet would keep a compromised server away from payments. That is a finding for your report.
%% end

## Your turn

%% exercise ex-ip-ends | First and last
`net` is the network `192.168.4.0/22`. Print its network address and its broadcast address, separated by a space.

```output
192.168.4.0 192.168.7.255
```
%% starter
import ipaddress

net = ipaddress.ip_network("192.168.4.0/22")
# Print the first and last address
%% solution
import ipaddress

net = ipaddress.ip_network("192.168.4.0/22")
print(net.network_address, net.broadcast_address)
%% tests
expect_output("192.168.4.0 192.168.7.255")
check("192.168.7.255" not in source(), "works the answer out instead of typing it")
%% hint
A network has `.network_address` and `.broadcast_address`.
%% hint
`print(a, b)` prints both with a space between them.
%% end

%% exercise ex-ip-valid | Check an address by hand
Write a function `is_valid_ip(text)` that returns `True` when `text` is a valid IPv4 address and `False` otherwise, **without** using the `ipaddress` module. A valid address has exactly four parts separated by dots, and each part is made of digits with a value from 0 to 255.
%% starter
def is_valid_ip(text):
    # Four parts, each made of digits, each from 0 to 255
    pass
%% solution
def is_valid_ip(text):
    parts = text.split(".")
    if len(parts) != 4:
        return False
    for part in parts:
        if not part.isdigit() or int(part) > 255:
            return False
    return True
%% tests
expect(is_valid_ip("10.10.0.21"), True, "a normal address")
expect(is_valid_ip("10.10.0.300"), False, "a part above 255")
expect(is_valid_ip("10.10.0"), False, "only three parts")
expect(is_valid_ip("1.2.3.4.5"), False, "five parts")
expect(is_valid_ip("a.b.c.d"), False, "letters")
expect(is_valid_ip("10.10.0.-1"), False, "a negative part")
expect(is_valid_ip("255.255.255.255"), True, "the largest address")
check(not uses("Import") and not uses("ImportFrom"), "works without importing anything")
%% hint
`text.split(".")` gives the parts. Check there are exactly four before looking at them.
%% hint
`part.isdigit()` is `True` only when every character is a digit, so it rejects letters, minus signs and empty parts.
%% hint
Return `False` as soon as one part fails. If the loop finishes, every part passed.
%% end

%% exercise ex-ip-scope | Challenge: the scope checker
Write a function `in_scope(text)` that returns `True` only when `text` is a valid address inside `10.10.0.0/24` and is **not** one of the excluded addresses `10.10.0.1` and `10.10.0.50`. Anything that is not a valid address returns `False` instead of crashing.
%% starter
import ipaddress

NETWORK = ipaddress.ip_network("10.10.0.0/24")
EXCLUDED = {"10.10.0.1", "10.10.0.50"}

def in_scope(text):
    # Valid, inside NETWORK, and not excluded
    pass
%% solution
import ipaddress

NETWORK = ipaddress.ip_network("10.10.0.0/24")
EXCLUDED = {"10.10.0.1", "10.10.0.50"}

def in_scope(text):
    try:
        ip = ipaddress.ip_address(text)
    except ValueError:
        return False
    return ip in NETWORK and text not in EXCLUDED
%% tests
expect(in_scope("10.10.0.21"), True, "the shop server")
expect(in_scope("10.10.0.50"), False, "the card terminals")
expect(in_scope("10.10.0.1"), False, "the router")
expect(in_scope("10.10.1.7"), False, "a different network")
expect(in_scope("banana"), False, "not an address")
expect(in_scope("10.10.0.300"), False, "an impossible address")
%% hint
Put `ipaddress.ip_address(text)` inside `try`, and `return False` in the `except ValueError:` part.
%% hint
After that, combine the two rules with `and`: `ip in NETWORK and text not in EXCLUDED`.
%% end

## What you learned

- An **IPv4 address** is four **octets** from 0 to 255: 32 bits in all. `ipaddress.ip_address()` checks one and raises `ValueError` if it is invalid.
- **Private** ranges (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) are reused inside offices; **NAT** shares one public address. `127.0.0.1` is **loopback**, and three **documentation** ranges stand in for internet addresses in examples.
- **CIDR** (`/24`) says how many bits are fixed: the **network part**. Each extra bit halves the network; the first address is the network address and the last the **broadcast** address.
- `ipaddress.ip_network()` gives sizes and ends, and `ip in network` checks membership exactly.
- A scope check needs the network **and** its exceptions; ranges hide out-of-scope machines.
- **Segmentation** splits a flat network so one compromised machine cannot reach everything.
