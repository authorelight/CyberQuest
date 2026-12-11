---
title: "Reconnaissance and OSINT: cheat sheet"
---
## Passive or active?

| Passive (the target cannot tell) | Active (needs written permission) |
| --- | --- |
| WHOIS, DNS through a normal resolver | `ping`, `nmap`, port scans |
| Certificate transparency logs | Requesting hidden paths, crawling |
| Search engines, archives, scan databases | Trying logins or user names |
| Reading the public website as a customer | Sending anything to staff |

**OSINT** = open-source intelligence: information from public sources. Personal accounts are out of scope; never touch leaked data.

## Look-ups

```shell
whois tundemart.example                    # registrar, dates, name servers
dig +short tundemart.example NS            # who runs DNS (often a third party)
nslookup -type=MX tundemart.example        # the mail server; also NS, TXT
dig +short tundemart.example TXT           # SPF and other rules
dig axfr tundemart.example                 # zone transfer: should fail
dig +short vpn.tundemart.example           # does a guessed name exist?
grep "staging-old" evidence/ct-search.txt  # certificate log entries for a name
curl -s https://www.tundemart.example/about   # read public pages, nothing more
```

## What to look for

| Source | Clues |
| --- | --- |
| WHOIS | domain age and expiry, registrar, name servers; a days-old look-alike is a phishing sign |
| Website | staff names and roles, email pattern, technology and versions, links to webmail and VPN |
| `MX`, `NS`, `TXT` | mail server, DNS provider, email rules, services in use |
| Certificate logs | every HTTPS name, including unlinked ones; renewals show what is looked after |

A name still in DNS whose certificates stopped renewing is a **forgotten server** and a **subdomain takeover** risk.

## Python patterns

```python
record.setdefault(field, []).append(value)            # repeated WHOIS fields
re.findall(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", text)     # email addresses
name.strip().lower().rstrip(".").removeprefix("*.")  # clean a host name
logged, expires, names, issuer = line.split(maxsplit=3)   # one CT line
names.split(",")                                      # one certificate, many names
everything = from_ct | from_dns                       # join sources
only_ct = from_ct - from_dns                          # what only one source found
sorted(ips, key=ipaddress.ip_address)                 # addresses as numbers
csv.DictReader(open("inventory.csv"))                 # rows as dictionaries
csv.writer(sys.stdout).writerow([...])                # quotes commas safely
```

## Inventory and shadow IT

- Compare the inventory with DHCP leases, DNS logs, certificate logs and scans, in **both** directions: unknown devices, missing entries, changed addresses.
- **Shadow IT**: technology in use that security owners do not know about. At TundeMart: the dispatch tablet, `staging-old`, the port 8080 web server, the unlisted admin laptop.
- Give every difference a likely owner and a question; propose new inventory rows.

## Scope checks

- Listed = in; **everything else is out**, even inside the right range.
- Resolve names right before acting and check the **address** you will touch.
- Third-party systems need the third party's permission: payment provider, internet provider, DNS host, web host, cloud.
- Time zones: WAT = UTC + 1. `datetime(..., tzinfo=timezone.utc).astimezone(WAT)`.

```python
def preflight(target, dns, when):
    ip = target if is_address(target) else dns.get(target)   # resolve first
    # then: ip in IN_SCOPE?  inside 12-16 March, 09:00-17:00?  log the decision
```

Out-of-scope finds: **do not test**, write them down, tell the project lead, recommend a written scope change. Resist scope creep.
