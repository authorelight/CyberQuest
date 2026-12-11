---
title: "Networking Essentials: cheat sheet"
---
## Layers and packets

| Layer (TCP/IP) | OSI number | Job | Address |
| --- | --- | --- | --- |
| Application | 7 | what the message means (HTTP, DNS, SSH) | names |
| Transport | 4 | which program; TCP or UDP | ports |
| Internet | 3 | which computer, across networks | IP addresses |
| Link | 2 | next hop on the local network | MAC addresses |

**TCP**: handshake (SYN, SYN-ACK, ACK), numbered, resends, in order. Web, email, SSH.
**UDP**: no handshake, nothing resent, fast. DNS lookups, calls, games.

## Addresses

- IPv4: four octets, 0 to 255 (32 bits). Private: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`. Loopback: `127.0.0.1`.
- CIDR `/n` = first n bits fixed. `/24` = 256 addresses, `/25` = 128, `/16` = 65,536, `/32` = one machine.
- First address = network, last = broadcast. Ranges hide out-of-scope machines: scan hosts one by one.

## Ports

| Port | Service | | Port | Service |
| --- | --- | --- | --- | --- |
| 21 | FTP (cleartext) | | 443 | HTTPS |
| 22 | SSH | | 445 | SMB file sharing |
| 23 | Telnet (cleartext) | | 3306 | MySQL |
| 25 | SMTP email | | 3389 | RDP remote desktop |
| 53 | DNS | | 8080 | alternative web |
| 80 | HTTP (cleartext) | | | |

Scan states: **open** (answered), **closed** (refused), **filtered** (silence, usually a firewall).

## Commands

```shell
ip addr                  # my MAC (link/ether) and IP addresses
ip route                 # gateway ("default via"); proto dhcp = from DHCP
ip neigh                 # ARP table: IP address to MAC address
ping -c 2 HOST           # is it there?
traceroute HOST          # which routers on the way?
nmap HOST                # common ports; -p 22,80 picks; -sV asks versions
dig +short NAME [MX|TXT|NS]   # DNS records; dig -x IP for reverse
whois DOMAIN             # who registered it, and when
sudo tcpdump -c 5        # capture packets (needs admin rights)
```

## DNS, DHCP and ARP

- **DNS** records: `A` address, `AAAA` IPv6, `CNAME` alias, `MX` mail, `TXT` notes (SPF, DMARC), `NS` in charge, `PTR` reverse. `/etc/hosts` is checked first.
- **DHCP** (DORA: Discover, Offer, Request, Acknowledge) leases an address plus gateway and resolver. Lease lists link an IP address to a device over time.
- **ARP** finds the MAC address for an IP address. One MAC claiming several addresses suggests **ARP spoofing**.
- Warn with defanged links: `hxxp://bad-site[.]example`.

## Python patterns from this module

```python
import ipaddress
ip = ipaddress.ip_address("10.10.0.21")        # ValueError if invalid
net = ipaddress.ip_network("10.10.0.0/24")
ip in net                                      # scope check
net.num_addresses, net.broadcast_address
ipaddress.ip_interface("10.10.0.5/24").network

"198.51.100.23.4444".rsplit(".", 1)            # ['198.51.100.23', '4444']
PORTS.get(port, "unknown")                     # lookup with a fallback
sorted(set(found) - baseline)                  # unexpected open ports
open_ports & cleartext                         # overlap of two sets
owners.setdefault(mac, []).append(ip)          # group addresses by MAC
```
