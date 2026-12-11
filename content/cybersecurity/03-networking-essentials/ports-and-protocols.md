---
title: "Ports, Services and Scanning"
---
Zainab forwards you a message from Chidi: "Our servers only run what they need. Nothing else is open." Zainab adds one line of her own: "Please check."

You cannot check by asking. You check the way an attacker would, from the outside, by knocking on every door of every server and writing down which ones open. The difference is that you have permission, a scope and a notebook. By the end of this lesson you will know what those doors are, which ones are dangerous to leave open, how a scanner finds them, and how to turn a scan into findings with Python.

## Ports: numbered doors

An IP address gets a packet to the right machine. A **port** gets it to the right program on that machine. Think of a block of flats: the IP address is the building, the port is the flat number, and the **service** is whoever lives there and answers the door.

Ports are numbered from 0 to 65,535, separately for TCP and UDP. Ports below 1,024 are **well-known**: the standard homes of standard services. These are worth learning by heart:

| Port | Service | What it does |
| --- | --- | --- |
| 21 | FTP | file transfer (old, unencrypted) |
| 22 | SSH | secure remote login |
| 23 | Telnet | remote login (old, unencrypted) |
| 25 | SMTP | sending email between servers |
| 53 | DNS | turning names into addresses |
| 80 | HTTP | websites, unencrypted |
| 443 | HTTPS | websites, encrypted |
| 445 | SMB | Windows file sharing |
| 3306 | MySQL | a database |
| 3389 | RDP | Windows remote desktop |
| 8080 | HTTP (alternative) | test and development websites |

The program that connects, such as your browser, also needs a port for the replies. It borrows a random high number, which is why you saw ports like `53122` in the packet capture last lesson.

```python run
PORTS = {21: "ftp", 22: "ssh", 23: "telnet", 25: "smtp", 53: "dns", 80: "http",
         443: "https", 445: "smb", 3306: "mysql", 3389: "rdp", 8080: "http-alt"}

for port in [22, 3306, 4444]:
    print(port, PORTS.get(port, "unknown"))
```

`PORTS.get(port, "unknown")` looks the port up and gives `"unknown"` instead of an error when it is missing. Port 4444 is unknown here, but you met it last lesson: the shop server tried to connect out to it.

## Cleartext and encrypted protocols

A **protocol** is the set of rules a service speaks. Some old protocols send everything in **cleartext**: readable by anyone who can see the packets on the way, including passwords. Others **encrypt** everything first. A cleartext protocol is a postcard; an encrypted one is a sealed envelope.

| Cleartext | Encrypted replacement |
| --- | --- |
| Telnet (23) | SSH (22) |
| FTP (21) | SFTP, over SSH (22) |
| HTTP (80) | HTTPS (443) |

Anyone on the same Wi-Fi, a compromised router, or an attacker inside the network can read cleartext traffic with the packet capture you used last lesson. That is why a website should send visitors from HTTP to HTTPS straight away.

```shell sim label="Analyst workstation"
curl -I http://www.tundemart.example
curl -I http://shop.tundemart.internal
```

The public website answers plain HTTP with `301 Moved Permanently` and a `Location` pointing at `https://`: the right behaviour. The internal shop server answers over plain HTTP with `200 OK` and hands out a session cookie, so inside the office, logins and cookies cross the network readable.

```python run
CLEARTEXT = {21, 23, 80}
open_ports = [21, 22, 80, 443, 3389]
for port in open_ports:
    label = "CLEARTEXT" if port in CLEARTEXT else "ok"
    print(port, label)
```

%% question q-port-cleartext | multi
Staff log in to each of these services with a password. Select every one where the password crosses the network readable.
%% choice correct
The file server's FTP service on port 21
%% choice correct
An old router managed with Telnet on port 23
%% choice
The shop server's SSH on port 22
%% choice correct
A login form on the internal shop over `http://`
%% explain
FTP, Telnet and plain HTTP all send what you type as cleartext, passwords included. SSH encrypts everything from the first packet. The fix for each is the encrypted replacement: SFTP, SSH and HTTPS.
%% end

## Scanning: knocking on every door

A **port scanner** tries ports one after another and records the answer. **Open** means a program answered (the SYN-ACK from the handshake). **Closed** means the machine answered "nobody lives here". **Filtered** means no answer at all, usually because a firewall swallowed the knock. The standard scanner is **nmap**.

```python run
replies = {22: "SYN-ACK", 23: "RST", 3389: None}
for port, reply in replies.items():
    if reply == "SYN-ACK":
        state = "open"
    elif reply == "RST":
        state = "closed"
    else:
        state = "filtered"
    print(port, state)
```

`RST` (reset) is the machine's way of saying "nobody here", and `None` is Python's value for "nothing", standing for the silence of a filtered port.

```shell sim label="Analyst workstation"
nmap shop.tundemart.internal
nmap staging.tundemart.internal
nmap -p 21,22,23,80,443,3306 shop.tundemart.internal
```

With no options, nmap checks the 1,000 most common ports; `-p` names the exact ports to check. Compare the two servers. Staging, the carefully built copy, has three doors: SSH and the website. The live shop has five: the same three, plus the database on 3306 and a second website on 8080. So much for "nothing else is open".

Knowing a door is open is useful; knowing **who** answers is more useful. `-sV` asks each open port which software and version is behind it.

```shell sim label="Analyst workstation"
nmap -sV shop.tundemart.internal
curl -s http://shop.tundemart.internal:8080/
curl -s http://shop.tundemart.internal:8080/todo.txt
curl -s http://shop.tundemart.internal:8080/db-dump-old.sql
```

Port 8080 is `SimpleHTTPServer`: the Python web server Chidi started in Module 2, still running. It lists two files to anyone who asks. The to-do list explains why it exists, and that it should have been stopped. The second file is a copy of the shop's database. The lab stops you there, and so would a professional: you have found personal data, so you record the exposure and report it at once, without downloading it.

The version numbers matter too. The shop's `OpenSSH 8.9p1 Ubuntu 3ubuntu0.1` is older than staging's `3ubuntu0.10`, so the shop is missing updates. Module 8 shows how to match versions to known weaknesses.

%% redteam Why versions are a gift
An attacker matches version numbers against public lists of known weaknesses, often within minutes. Every version string a server announces saves them a guess.
%% end

%% blueteam Know your baseline
Write down what each server **should** expose: its baseline. Scan on a schedule and compare. Anything new is a question for its owner, and anything unexplained is a finding.
%% end

## Scanning only what you may

A scan is an active test, so everything from Module 1 applies: written permission, scope, and the time window. Scans can also do harm. Old or fragile devices, such as card payment terminals, can freeze when thousands of knocks arrive at once, which is one reason the payment terminals are out of scope.

```shell sim label="Analyst workstation"
nmap pos.tundemart.internal
nmap files.tundemart.internal
```

Real nmap would happily scan the payment terminals; only the lab stops you. Out there, the discipline is yours. The file server, which is in scope, shows FTP on 21 and Windows remote desktop on 3389: a cleartext login and a door that attackers try constantly.

A scan plan written from the scope file is safer than typing addresses from memory.

```python run
scope_lines = [
    "shop.tundemart.internal     10.10.0.21",
    "staging.tundemart.internal  10.10.0.22",
    "db.tundemart.internal       10.10.0.31",
    "files.tundemart.internal    10.10.0.41",
]
for line in scope_lines:
    name = line.split()[0]
    print("nmap -sV", name)
```

## Turning a scan into findings

Scan output is text, so Python can read it. Each open port is a line like `3306/tcp open  mysql`: the port and protocol joined by a slash, then the state, then the service.

```python run
scan = """PORT     STATE SERVICE
22/tcp   open  ssh
80/tcp   open  http
443/tcp  open  ssl/http
3306/tcp open  mysql
8080/tcp open  http"""

found = {}
for line in scan.splitlines():
    fields = line.split()
    if "/tcp" in fields[0] and fields[1] == "open":
        port = int(fields[0].split("/")[0])
        found[port] = fields[2]
print(found)
```

Text in triple quotes, `"""like this"""`, can run over several lines. Now compare the scan with the baseline, the ports the shop server **should** have open:

```python run
found = {22: "ssh", 80: "http", 443: "ssl/http", 3306: "mysql", 8080: "http"}
baseline = {22, 80, 443}

for port in sorted(set(found) - baseline):
    print("UNEXPECTED:", port, found[port])
```

`set(found)` makes a set of the dictionary's keys, the port numbers, and subtracting the baseline leaves only the surprises.

%% question q-port-sets | predict
What does this program print?

```python
open_ports = {21, 22, 23, 80, 443}
cleartext = {21, 23, 80, 110}
print(sorted(open_ports & cleartext))
```
%% answer
[21, 23, 80]
%% explain
`&` keeps only the items that are in **both** sets: the open ports that are also cleartext. Port 110 is cleartext but not open, so it is left out. Subtraction (`-`) finds surprises; `&` finds overlaps.
%% end

## Your turn

%% exercise ex-port-name | Name that port
Write a function `service_name(port)` that returns the service for a port from the `PORTS` dictionary, or `"unknown"` if the port is not in it.
%% starter
PORTS = {21: "ftp", 22: "ssh", 23: "telnet", 53: "dns", 80: "http", 443: "https", 3306: "mysql", 3389: "rdp"}

def service_name(port):
    # Look the port up, with "unknown" as the fallback
    pass
%% solution
PORTS = {21: "ftp", 22: "ssh", 23: "telnet", 53: "dns", 80: "http", 443: "https", 3306: "mysql", 3389: "rdp"}

def service_name(port):
    return PORTS.get(port, "unknown")
%% tests
expect(service_name(22), "ssh", "port 22")
expect(service_name(3389), "rdp", "port 3389")
expect(service_name(4444), "unknown", "a port that is not listed")
%% hint
Dictionaries have a `.get()` method that takes a key and a fallback value.
%% hint
`return PORTS.get(port, "unknown")` does it in one line.
%% end

%% exercise ex-port-parse | Read an nmap scan
Write a function `open_ports(lines)` that takes the lines of nmap's output and returns a list of the **open** TCP port numbers, as whole numbers, in the order they appear. Port lines look like `3306/tcp open  mysql`; every other line is skipped.
%% starter
def open_ports(lines):
    # Keep lines whose first field contains /tcp and whose second field is open
    pass
%% solution
def open_ports(lines):
    ports = []
    for line in lines:
        fields = line.split()
        if len(fields) >= 2 and "/tcp" in fields[0] and fields[1] == "open":
            ports.append(int(fields[0].split("/")[0]))
    return ports
%% tests
shop = ["Nmap scan report for shop.tundemart.internal (10.10.0.21)", "PORT     STATE SERVICE", "22/tcp   open  ssh", "80/tcp   open  http", "3306/tcp open  mysql", "", "Nmap done: 1 IP address (1 host up) scanned in 0.41 seconds"]
expect(open_ports(shop), [22, 80, 3306], "the shop server")
expect(open_ports(["21/tcp closed ftp", "22/tcp open ssh"]), [22], "closed ports are skipped")
expect(open_ports(["PORT STATE SERVICE"]), [], "no open ports")
%% hint
Blank lines split into an empty list, so check `len(fields) >= 2` before looking at `fields[0]` and `fields[1]`.
%% hint
`"3306/tcp".split("/")[0]` is `"3306"`; `int()` turns it into a number.
%% end

%% exercise ex-port-findings | Challenge: scan to findings
Write a function `findings(ports, baseline)` that takes a dictionary of open ports (port to service name) and a set of expected ports, and returns a list of findings, going through the ports from lowest to highest:

- `"UNEXPECTED <port> <service>"` if the port is not in `baseline`
- then `"CLEARTEXT <port> <service>"` if the port is in `CLEARTEXT` (21, 23 or 80)

A port can produce both findings. For example, `findings({21: "ftp", 22: "ssh"}, {22})` returns `["UNEXPECTED 21 ftp", "CLEARTEXT 21 ftp"]`.
%% starter
CLEARTEXT = {21, 23, 80}

def findings(ports, baseline):
    # Go through the ports in order and collect the findings
    pass
%% solution
CLEARTEXT = {21, 23, 80}

def findings(ports, baseline):
    result = []
    for port in sorted(ports):
        service = ports[port]
        if port not in baseline:
            result.append(f"UNEXPECTED {port} {service}")
        if port in CLEARTEXT:
            result.append(f"CLEARTEXT {port} {service}")
    return result
%% tests
expect(findings({21: "ftp", 22: "ssh"}, {22}), ["UNEXPECTED 21 ftp", "CLEARTEXT 21 ftp"], "the example")
shop = {22: "ssh", 80: "http", 443: "ssl/http", 3306: "mysql", 8080: "http"}
expect(findings(shop, {22, 80, 443}), ["CLEARTEXT 80 http", "UNEXPECTED 3306 mysql", "UNEXPECTED 8080 http"], "the shop server")
expect(findings({443: "https"}, {443}), [], "nothing to report")
expect(findings({3389: "rdp", 23: "telnet"}, set()), ["UNEXPECTED 23 telnet", "CLEARTEXT 23 telnet", "UNEXPECTED 3389 rdp"], "sorted by port")
%% hint
`for port in sorted(ports):` visits the dictionary's keys from lowest to highest.
%% hint
Use two separate `if` statements, not `if`/`elif`, so a port can produce both findings.
%% hint
An f-string such as `f"UNEXPECTED {port} {service}"` builds the text, with the values inside the braces.
%% end

## What you learned

- A **port** picks the program on a machine; the **service** is the program that answers. Know the common ones: 21, 22, 23, 25, 53, 80, 443, 445, 3306, 3389.
- **Cleartext** protocols (Telnet, FTP, HTTP) can be read on the way; use the **encrypted** replacements (SSH, SFTP, HTTPS).
- A **port scan** marks each port **open**, **closed** or **filtered**. `nmap -p` picks ports and `nmap -sV` asks for versions.
- Scanning is an active test: only in scope, only with permission, and gently. Stop at personal data and report it.
- A **baseline** of expected ports turns a scan into findings: `set(found) - baseline` shows surprises, and `&` shows overlaps.
