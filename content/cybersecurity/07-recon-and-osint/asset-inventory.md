---
title: "Know What You Own: Inventory and Shadow IT"
---
By late morning Amara has a long list: public host names from the certificate logs, devices from the router's address leases, machines from the DNS log. Chidi's inventory has six lines. "Is all of this ours?" she asks. "And if it is, why isn't it on the list?"

Those two questions are the heart of this lesson. An **asset inventory** is the list of everything an organisation owns or runs: machines, devices, services, domains and accounts. The best-known security checklist in the world, the **CIS Critical Security Controls**, puts "inventory and control of enterprise assets" first, before firewalls, passwords or anything else, for a simple reason: you cannot patch, monitor, back up or protect something you do not know exists. In this lesson you will compare the official list with what recon found, learn the name for what falls in between, **shadow IT**, and turn the differences into questions with owners.

## The official list

Module 1 introduced Chidi's inventory. Look at its first two columns again:

```shell sim label="Analyst workstation"
cut -d, -f1,2 evidence/inventory.csv
```

`cut -d, -f1,2` keeps the first and second comma-separated columns. Python's `csv` module reads the whole file properly, handling the header for you:

%% file inventory.csv
hostname,ip,owner,os,purpose,in_scope
shop.tundemart.internal,10.10.0.21,Chidi,Ubuntu 22.04,online shop,yes
staging.tundemart.internal,10.10.0.22,Chidi,Ubuntu 22.04,staging shop,yes
db.tundemart.internal,10.10.0.31,Chidi,Ubuntu 22.04,database,yes
files.tundemart.internal,10.10.0.41,Zainab,Windows Server 2016,file shares,yes
pos.tundemart.internal,10.10.0.50,payment provider,vendor appliance,card payments,no
gw.tundemart.internal,10.10.0.1,internet provider,router software,router and firewall,no
%% end

%% file dhcp-leases.csv
ip,mac,hostname,leased_at
10.10.0.5,02:42:0a:0a:00:05,lab-ws,2026-03-12 08:05
10.10.0.7,8c:85:90:1a:2b:3c,chidi-laptop,2026-03-11 08:40
10.10.0.9,3c:22:fb:91:4e:07,amara-phone,2026-03-11 09:12
10.10.0.12,a4:83:e7:55:10:9d,zainab-phone,2026-03-11 08:55
10.10.0.14,f0:d5:bf:3a:77:21,dispatch-tablet,2026-03-11 07:30
%% end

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

```python run
import csv

inventory = {}
for row in csv.DictReader(open("inventory.csv")):
    inventory[row["ip"]] = row

for ip, row in inventory.items():
    print(f"{ip:<11} {row['hostname']:<27} owner: {row['owner']}")
print(len(inventory), "assets,", sum(row["in_scope"] == "yes" for row in inventory.values()), "in scope")
```

`csv.DictReader` turns each line into a dictionary keyed by the header names, so `row["owner"]` reads like English. `sum(...)` counts how many comparisons are `True`. Every machine here is a server or network device with a fixed address and a named owner. That is a good start, and it is not everything.

## What the network says

Devices that join the office network borrow an address from the router (DHCP, from Module 3), and the router keeps a list. The DNS log shows which machines asked for names. Neither cares what is on Chidi's list:

```shell sim label="Analyst workstation"
cut -d, -f1,3 evidence/dhcp-leases.csv
awk '{print $2}' evidence/dns.log | sort | uniq -c
```

The second command prints the second column of each DNS log line (the asking machine), then counts each address once (the `client` line is the header). Compare the sources in Python:

```python run
import csv

leases = {row["ip"]: row["hostname"] for row in csv.DictReader(open("dhcp-leases.csv"))}
inventory_ips = {row["ip"] for row in csv.DictReader(open("inventory.csv"))}

for ip in leases:
    status = "in inventory" if ip in inventory_ips else "NOT IN INVENTORY"
    print(f"{ip:<11} {leases[ip]:<16} {status}")
```

`{row["ip"]: row["hostname"] for row in ...}` builds a dictionary in one line, the way the set beside it collects every inventory address. Not one device with a lease is listed. Some are expected: `lab-ws` is your own workstation, and staff phones are personal devices, out of scope. But Chidi's laptop has administrator access to every server, and the dispatch tablet is a company device shared by the delivery riders. The DNS log confirms they are active:

```python run
import csv

inventory_ips = {row["ip"] for row in csv.DictReader(open("inventory.csv"))}
dns_clients = set()
for line in open("dns.log").read().splitlines()[1:]:
    if line.strip():
        dns_clients.add(line.split()[1])

print("Asked for names:", sorted(dns_clients))
print("Talking but not listed:", sorted(dns_clients - inventory_ips))
```

Look closely at the first list's order: `10.10.0.12` comes before `10.10.0.7`. Sorting compares text one character at a time, and the character `1` comes before `7`. Addresses need sorting as numbers:

```python run
import ipaddress

ips = ["10.10.0.5", "10.10.0.14", "10.10.0.7", "10.10.0.21", "10.10.0.9"]
print("As text:   ", sorted(ips))
print("As numbers:", sorted(ips, key=ipaddress.ip_address))
```

`key=ipaddress.ip_address` tells `sorted()` to compare each item after turning it into a real address. Small detail, big difference in a report of hundreds of addresses.

%% question q-inv-sets | predict
What does this program print?

```python
inventory = {"10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"}
seen = {"10.10.0.21", "10.10.0.41", "10.10.0.14"}
print(sorted(seen - inventory), len(inventory - seen))
```
%% answer
['10.10.0.14'] 2
%% explain
`seen - inventory` keeps what was seen but is not listed: the tablet. `inventory - seen` keeps the two listed machines that did not show up in this source, so its length is 2. Both directions matter: unknown devices, and listed ones that may be gone.
%% end

## Shadow IT

**Shadow IT** is technology in use without the knowledge or approval of whoever is responsible for security. Recon has found several pieces:

- The **dispatch tablet**: bought by the operations team for the riders, set up by whoever was there. Nobody updates it, nobody knows which accounts are signed in on it, and it visited the phishing site twice on Wednesday.
- **`staging-old.tundemart.example`**: an old server Chidi stopped using a year ago and never switched off. It is still online, unpatched and outside anyone's checks.
- The **forgotten Python web server** on the shop server's port 8080 from Module 3: a service started "for a minute" that is still running.
- **Chidi's laptop**: a known device, but not listed, so nobody checks that its disk is encrypted or its software updated, although it holds the keys to every server.

Shadow IT is rarely anyone being careless on purpose. People create it to get work done when the official way is slow or unknown. The fix is not blame; it is a quick, friendly way to register new devices and services, and regular checks like the ones in this lesson.

%% question q-inv-shadow | choice
Which of these is shadow IT?
%% choice
The shop server, listed in the inventory with Chidi as its owner
%% choice correct
A tablet the delivery team bought and set up themselves, which IT has never seen
%% choice
The router, which the internet provider manages under contract
%% choice
The payment terminals, which the payment provider runs and the inventory lists
%% explain
Shadow IT is technology in use that the people responsible for security do not know about. The router and payment terminals are known and managed by third parties under contract, which is different. The tablet is in daily use and nobody responsible for security has ever looked at it.
%% end

%% redteam Aim at what nobody watches
Attackers look for exactly these devices: the unpatched tablet, the forgotten server, the test service still listening. Nobody is watching their logs, so a break-in there can go unnoticed for months.
%% end

## Comparing by name

Comparing addresses works for the office network. Servers are better compared by name, because an address can change when a machine moves. Clean the names first, as in the last lesson, then look for three things: names that are new, names that are missing, and names whose address has changed. Suppose a scan found the database at a new address:

```python run
inventory = {"shop.tundemart.internal": "10.10.0.21", "db.tundemart.internal": "10.10.0.31", "files.tundemart.internal": "10.10.0.41"}
discovered = {"SHOP.tundemart.internal.": "10.10.0.21", "db.tundemart.internal": "10.10.0.32", "files.tundemart.internal": "10.10.0.41"}

for raw, ip in discovered.items():
    name = raw.strip().lower().rstrip(".")
    if name not in inventory:
        print("NEW    ", name, ip)
    elif inventory[name] != ip:
        print("CHANGED", name, inventory[name], "->", ip)
    else:
        print("ok     ", name)
```

Without cleaning, `SHOP.tundemart.internal.` would have been reported as new. A changed address matters for scope too: the scope letter lists addresses, so if the database really moved, testing the new address needs a written update first.

## From differences to questions

A report that says "five unknown devices" leaves the client to do the work. A useful one gives each difference a likely owner and a question:

```python run
staff = {"chidi": "Chidi", "zainab": "Zainab", "amara": "Amara"}
unknown = {"10.10.0.7": "chidi-laptop", "10.10.0.9": "amara-phone", "10.10.0.12": "zainab-phone", "10.10.0.14": "dispatch-tablet"}

for ip, hostname in unknown.items():
    first = hostname.split("-")[0]
    owner = staff.get(first, "nobody known: ask Zainab")
    print(f"{ip:<11} {hostname:<16} owner: {owner}")
```

`staff.get(first, ...)` returns the second value when the name is not a key. The final step is to propose new inventory rows. Write CSV with the `csv` module rather than joining text with commas:

```python run
import csv
import sys

writer = csv.writer(sys.stdout)
writer.writerow(["hostname", "ip", "owner", "os", "purpose", "in_scope"])
writer.writerow(["dispatch-tablet", "10.10.0.14", "ask Zainab", "unknown", "delivery dispatch, shared", "ask"])
writer.writerow(["staging-old.tundemart.example", "192.0.2.30", "ask Chidi", "unknown", "old staging, still online", "no"])
```

`sys.stdout` is the screen, so the rows are printed. Notice the quotation marks: the purposes contain commas, and `csv` quotes them so the columns stay in place. Joining with commas by hand would have produced a broken file.

%% blueteam Keep the list alive
Compare the inventory with DHCP leases, DNS logs and certificate logs every week, give every asset a named owner, and make registering a new device easier than not registering it. An inventory checked only once a year is out of date by February.
%% end

## Your turn

%% exercise ex-inv-unknown | Not on the list
Print each address in `seen` that is not in `listed`, one per line, sorted as **numbers**.

```output
10.10.0.7
10.10.0.9
10.10.0.14
```
%% starter
import ipaddress

listed = ["10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"]
seen = ["10.10.0.14", "10.10.0.21", "10.10.0.7", "10.10.0.9"]
# Print the unlisted addresses, smallest first
%% solution
import ipaddress

listed = ["10.10.0.21", "10.10.0.22", "10.10.0.31", "10.10.0.41"]
seen = ["10.10.0.14", "10.10.0.21", "10.10.0.7", "10.10.0.9"]
for ip in sorted(set(seen) - set(listed), key=ipaddress.ip_address):
    print(ip)
%% tests
expect_output("10.10.0.7\n10.10.0.9\n10.10.0.14")
check(calls("sorted"), "sorts the addresses")
%% hint
`set(seen) - set(listed)` gives the unlisted addresses.
%% hint
Sort them with `key=ipaddress.ip_address` so `10.10.0.14` comes after `10.10.0.9`.
%% end

%% exercise ex-inv-unmanaged | Devices nobody listed
Write a function `unmanaged(leases, inventory)` where both arguments are lists of rows as `csv.DictReader` gives them (dictionaries with at least `"ip"` and `"hostname"`). Return a list of strings `"ip hostname"` for every lease whose address is not in the inventory, sorted by address as numbers.
%% starter
import ipaddress

def unmanaged(leases, inventory):
    # Leases whose address is not in the inventory, sorted as numbers
    pass
%% solution
import ipaddress

def unmanaged(leases, inventory):
    listed = {row["ip"] for row in inventory}
    found = [row for row in leases if row["ip"] not in listed]
    found.sort(key=lambda row: ipaddress.ip_address(row["ip"]))
    return [row["ip"] + " " + row["hostname"] for row in found]
%% tests
import csv
leases = list(csv.DictReader(open("dhcp-leases.csv")))
inventory = list(csv.DictReader(open("inventory.csv")))
expect(unmanaged(leases, inventory), ["10.10.0.5 lab-ws", "10.10.0.7 chidi-laptop", "10.10.0.9 amara-phone", "10.10.0.12 zainab-phone", "10.10.0.14 dispatch-tablet"], "the office network")
expect(unmanaged([{"ip": "10.10.0.21", "hostname": "web01"}], inventory), [], "a listed server")
expect(unmanaged([{"ip": "10.10.0.100", "hostname": "b"}, {"ip": "10.10.0.20", "hostname": "a"}], []), ["10.10.0.20 a", "10.10.0.100 b"], "numbers, not text")
%% hint
Collect the inventory addresses in a set first: `{row["ip"] for row in inventory}`.
%% hint
Sort the unlisted rows with `key=lambda row: ipaddress.ip_address(row["ip"])`, then build the strings.
%% end

%% exercise ex-inv-reconcile | Challenge: reconcile by name
Write a function `reconcile(inventory, discovered)` where both arguments are dictionaries from host name to address. Names in `discovered` may have capital letters, spaces around them or a final dot; clean them before comparing. Return a sorted list of strings:

- `"NEW name ip"` for a discovered name that is not in the inventory
- `"MISSING name"` for an inventory name that was not discovered
- `"CHANGED name old -> new"` for a name whose address differs
%% starter
def reconcile(inventory, discovered):
    # Clean the discovered names, then compare in both directions
    pass
%% solution
def reconcile(inventory, discovered):
    found = {name.strip().lower().rstrip("."): ip for name, ip in discovered.items()}
    report = []
    for name, ip in found.items():
        if name not in inventory:
            report.append(f"NEW {name} {ip}")
        elif inventory[name] != ip:
            report.append(f"CHANGED {name} {inventory[name]} -> {ip}")
    for name in inventory:
        if name not in found:
            report.append(f"MISSING {name}")
    return sorted(report)
%% tests
inventory = {"shop.tundemart.internal": "10.10.0.21", "db.tundemart.internal": "10.10.0.31", "files.tundemart.internal": "10.10.0.41"}
discovered = {"SHOP.tundemart.internal.": "10.10.0.21", "db.tundemart.internal": "10.10.0.32", " staging-old.tundemart.example ": "192.0.2.30"}
expect(reconcile(inventory, discovered), ["CHANGED db.tundemart.internal 10.10.0.31 -> 10.10.0.32", "MISSING files.tundemart.internal", "NEW staging-old.tundemart.example 192.0.2.30"], "three kinds of difference")
expect(reconcile(inventory, dict(inventory)), [], "everything matches")
expect(reconcile({}, {"A.example.": "192.0.2.1"}), ["NEW a.example 192.0.2.1"], "an empty inventory")
%% hint
Clean every discovered name first, into a new dictionary: `{name.strip().lower().rstrip("."): ip for name, ip in discovered.items()}`.
%% hint
Loop over the cleaned names for `NEW` and `CHANGED`, then over the inventory for `MISSING`.
%% hint
`sorted(report)` puts the strings in order, which also groups them by kind.
%% end

## What you learned

- An **asset inventory** lists everything an organisation runs; the CIS Controls put it first because you cannot protect what you do not know about.
- DHCP leases, DNS logs, certificate logs and scans are independent witnesses: compare them with the inventory using sets, in both directions.
- Sort addresses as numbers with `key=ipaddress.ip_address`, and clean names before comparing them.
- **Shadow IT** is technology in use without the security owner's knowledge: TundeMart has an unmanaged dispatch tablet, a forgotten staging server and a forgotten web service, plus an unlisted administrator laptop.
- Turn differences into questions with likely owners, propose new rows, and write CSV with the `csv` module so commas inside values stay safe.
