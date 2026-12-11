---
title: "Networking Essentials: module quiz"
pass: 70
---
Twelve questions on the whole module: packets and layers, addresses and subnets, ports and scanning, and DNS, DHCP and ARP. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
On the local network, the last hop of a packet's journey is delivered using one kind of address. Which one?
%% choice
The IP address
%% choice correct
The MAC address
%% choice
The port number
%% explain
IP addresses get packets across networks, but on the local network the final delivery uses the **MAC address** of the receiving card, at the link layer. ARP is the helper that finds the MAC address for an IP address.
%% end

%% question q2 | order
Put the lines in order so the program puts the packets back together and prints `two bags of garri`. One line does not belong.
%% lines
packets = [(2, "garri"), (1, "two bags of ")]
packets.sort()
message = ""
for number, text in packets:
    message = message + text
print(message)
%% distractors
packets.reverse()
%% expected
two bags of garri
%% explain
The packets arrived out of order, so they are sorted by their number before the text is joined. Reversing the list would put packet 2 first and print `garritwo bags of `.
%% end

%% question q3 | multi
Select every statement that is true of **TCP**.
%% choice correct
It starts with a three-way handshake: SYN, SYN-ACK, ACK
%% choice correct
It sends lost packets again
%% choice
It is the usual choice for live video calls, because it is faster than UDP
%% choice correct
The receiving program gets the data complete and in order
%% explain
TCP is the careful courier: handshake, numbered packets, acknowledgements and resending. That care costs time, so live calls and DNS lookups usually use UDP, which sends without checking.
%% end

%% question q4 | predict
What does this program print?

```python
import ipaddress
print(ipaddress.ip_network("10.10.0.0/25").num_addresses)
```
%% answer
128
%% explain
A `/25` fixes 25 of the 32 bits, leaving 7 bits free, and 7 bits make 128 combinations. Each extra bit in the prefix halves the network: a `/24` has 256 addresses, a `/25` 128.
%% end

%% question q5 | fill
Fill in the blank so the program checks whether the shop server is inside the network, and prints `True`.

```python
import ipaddress
print(ipaddress.ip_address("10.10.0.21") ___ ipaddress.ip_network("10.10.0.0/24"))
```
%% answer
in
%% expected
True
%% explain
`in` asks whether an address belongs to a network, using the exact bit rules rather than comparing text. It is the heart of every scope check.
%% end

%% question q6 | multi
Select every **private** address.
%% choice correct
`10.200.3.4`
%% choice correct
`192.168.0.10`
%% choice
`172.15.0.1`
%% choice correct
`172.31.255.254`
%% explain
The private ranges are `10.0.0.0/8`, `172.16.0.0/12` (from `172.16.0.0` to `172.31.255.255`) and `192.168.0.0/16`. `172.15.0.1` sits one number below the middle range, so it is a public address.
%% end

%% question q7 | choice
nmap reports a port as **filtered**. What does that usually mean?
%% choice
A program is listening and answered the knock
%% choice
The machine answered that nothing is listening there
%% choice correct
No answer came back at all, usually because a firewall dropped the knock
%% explain
Open means a program answered, and closed means the machine replied that nobody is there. Filtered means silence: something between you and the port, normally a firewall, swallowed the packet.
%% end

%% question q8 | predict
What does this program print?

```python
found = {22, 80, 443, 3306}
baseline = {22, 443}
print(sorted(found - baseline))
```
%% answer
[80, 3306]
%% explain
Subtracting the baseline leaves the open ports nobody expected. `sorted()` turns the set into a list in order, so findings always appear the same way.
%% end

%% question q9 | choice
Your scope is `10.10.0.0/24`, except the router `10.10.0.1` and the payment terminals `10.10.0.50`. Which command stays within it?
%% choice
`nmap 10.10.0.0/24`
%% choice correct
`nmap -sV 10.10.0.31`
%% choice
`nmap -sV 10.10.0.50`
%% explain
Scanning the whole `/24` would include both excluded addresses, and `10.10.0.50` is excluded by name. Scanning the in-scope machines one by one is the safe habit.
%% end

%% question q10 | predict
What does this program print?

```python
hosts = {"bank.example": "203.0.113.66"}
dns = {"bank.example": "192.0.2.50"}
name = "bank.example"
answer = hosts[name] if name in hosts else dns[name]
print(answer)
```
%% answer
203.0.113.66
%% explain
The hosts file is checked before DNS, so its answer wins. That is exactly why attackers who reach a machine like to edit its hosts file: one line sends a trusted name to their own server.
%% end

%% question q11 | multi
Select every DNS record type that tells you something about how TundeMart handles **email**.
%% choice correct
`MX`
%% choice correct
`TXT`, where the SPF and DMARC rules are published
%% choice
`PTR`
%% choice
`NS`
%% explain
`MX` names the server that receives TundeMart's email, and the `TXT` records hold SPF (who may send as `@tundemart.example`) and DMARC (what to do with fakes). `PTR` turns addresses into names, and `NS` names the servers in charge of the domain.
%% end

%% question q12 | fill
Fill in the blank so the program counts how many entries in the ARP table repeat a MAC address that is already listed, and prints `1`.

```python
table = {"10.10.0.1": "aa:aa", "10.10.0.66": "aa:aa", "10.10.0.7": "bb:bb"}
macs = list(table.values())
print(len(macs) - len(___(macs)))
```
%% answer
set
%% expected
1
%% explain
A `set` keeps each MAC address once, so it is one shorter here. One card answering for two addresses, including the router's, is the sign of ARP spoofing.
%% end
