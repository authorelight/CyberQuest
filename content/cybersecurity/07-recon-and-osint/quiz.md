---
title: "Reconnaissance and OSINT: module quiz"
pass: 70
---
Twelve questions on the whole module: passive and active recon, OSINT sources, DNS and certificate logs, inventories and shadow IT, and checking scope. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
Which of these could TundeMart's own systems notice?
%% choice
Reading TundeMart's entries in public certificate logs
%% choice
Looking up the WHOIS record for `tundemart.example`
%% choice correct
An `nmap` scan of `shop.tundemart.internal`
%% choice
Reading an old copy of the website in a web archive
%% explain
A scan sends packets straight to the shop server, which can log them, so it is active recon and needs permission. The other three ask third parties: certificate log operators, the domain registry and the archive.
%% end

%% question q2 | multi
Which details on TundeMart's public website would help an attacker write a convincing phishing message?
%% choice correct
The names and roles of the three people who run the company
%% choice correct
Chidi's email address, which shows how every staff address is made
%% choice correct
Links to the staff webmail and VPN
%% choice
The fact that plain HTTP visits are redirected to HTTPS
%% explain
Names, roles, the address pattern and the services staff log in to are exactly what makes a message like "your staff email will be closed" believable. A redirect to HTTPS tells an attacker nothing useful about people.
%% end

%% question q3 | predict
What does this program print?

```python
record = {}
for line in ["Name Server: ns1.dnshost.example", "Registrar: Example Registrar Ltd", "Name Server: ns2.dnshost.example"]:
    field, value = line.split(": ", 1)
    record.setdefault(field, []).append(value)
print(len(record), len(record["Name Server"]))
```
%% answer
2 2
%% explain
There are two different fields, `Name Server` and `Registrar`, so the dictionary has two keys. `setdefault` creates the `Name Server` list once and both values are appended to it.
%% end

%% question q4 | fill
Fill in the blank so the program prints the mail server's name without the final dot: `mail.tundemart.example`.

```python
answer = "10 mail.tundemart.example."
print(answer.split()[-1].___("."))
```
%% answer
rstrip
%% expected
mail.tundemart.example
%% explain
`split()[-1]` drops the priority number, and `rstrip(".")` removes the dot DNS puts at the end of a full name. Clean names like this before comparing them with names from other sources.
%% end

%% question q5 | choice
A certificate for `staging-old.tundemart.example` was logged once, in January 2025, and expired in April. The name still resolves today. What is the most likely explanation?
%% choice correct
A server nobody looks after any more is still online
%% choice
It is the most secure server, because it never changes
%% choice
Certificate logs only record each name once
%% choice
The server has moved to the internal network
%% explain
A looked-after server renews its certificate every couple of months, and the logs show each renewal, as they do for `mail` and `vpn`. One lapsed certificate and a live DNS name point to a forgotten server: unpatched, unwatched, and a risk.
%% end

%% question q6 | order
Put the lines in order so the program counts the certificates logged for the mail server and prints `2`. One line does not belong.
%% lines
counts = {}
for line in ["2026-01-17  2026-04-17  mail.tundemart.example  Let's Encrypt R11", "2026-01-02  2026-04-02  vpn.tundemart.example  Let's Encrypt R10", "2025-11-18  2026-02-16  mail.tundemart.example  Let's Encrypt R10"]:
    name = line.split()[2]
    counts[name] = counts.get(name, 0) + 1
print(counts["mail.tundemart.example"])
%% distractors
    name = line.split()[1]
%% expected
2
%% explain
The names are the third column, index 2; index 1 is the expiry date. `counts.get(name, 0) + 1` adds one to the count, starting from 0 the first time a name appears.
%% end

%% question q7 | multi
Which of these are shadow IT at TundeMart?
%% choice correct
The dispatch tablet the delivery riders share, which is in no inventory
%% choice correct
`staging-old.tundemart.example`, still online a year after it was replaced
%% choice correct
The forgotten Python web server on port 8080 of the shop server
%% choice
The payment terminals run by the payment provider
%% explain
Shadow IT is technology in use that the people responsible for security do not know about or look after. The payment terminals are known, listed and managed under contract by a third party.
%% end

%% question q8 | predict
What does this program print?

```python
ips = ["10.10.0.9", "10.10.0.14", "10.10.0.21"]
print(sorted(ips)[0])
```
%% answer
10.10.0.14
%% explain
Text is sorted one character at a time, and at the first difference `1` comes before `9`, so `10.10.0.14` comes first. Sort addresses with `key=ipaddress.ip_address` to compare them as numbers.
%% end

%% question q9 | choice
Amara's laptop clock runs on UTC. She schedules a scan of the shop server for 16:15. What happens?
%% choice
Nothing: the testing window is the same everywhere
%% choice correct
It starts at 17:15 Lagos time, outside the window, so she must reschedule it
%% choice
It starts at 15:15 Lagos time, which is fine
%% choice
The scan is refused automatically by the shop server
%% explain
WAT is UTC plus one hour, so 16:15 UTC is 17:15 in Lagos, after the window closes at 17:00. Nobody is watching then, and the scan breaks the rules of engagement.
%% end

%% question q10 | fill
Fill in the blank so the program checks whether the tablet's address is inside the lab network, and prints `True`.

```python
import ipaddress
print(ipaddress.ip_address("10.10.0.14") ___ ipaddress.ip_network("10.10.0.0/24"))
```
%% answer
in
%% expected
True
%% explain
`in` checks whether an address belongs to a network. Remember that being inside the range does not make the tablet in scope: the scope letter lists only four machines.
%% end

%% question q11 | multi
Which of these would need permission from someone **other than** Tunde before any testing?
%% choice correct
The payment terminals
%% choice correct
The router and firewall
%% choice correct
The name servers at `dnshost.example`
%% choice
The database server, `db.tundemart.internal`
%% explain
The payment provider, the internet provider and the DNS host run those systems, so only they can allow tests. The database server is TundeMart's own and is listed in the signed scope.
%% end

%% question q12 | predict
What does this program print?

```python
IN_SCOPE = {"10.10.0.21", "10.10.0.22"}
DNS = {"staging.tundemart.internal": "10.10.0.22", "staging-old.tundemart.example": "192.0.2.30"}
print([DNS[name] in IN_SCOPE for name in DNS])
```
%% answer
[True, False]
%% explain
Each name is resolved to its address before the scope check. `staging` points at an in-scope address; `staging-old` sounds similar but points outside the lab network.
%% end
