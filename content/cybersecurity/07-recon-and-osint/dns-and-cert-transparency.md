---
title: "Names Tell Stories: DNS and Certificate Logs"
---
The careers page mentioned an old staging server and a staff VPN, and the home page linked to webmail. None of those machines are in Chidi's inventory, and nobody has written down their names. Amara's next job is to find every host name that belongs to TundeMart's public domain, `tundemart.example`, using only public sources.

Module 3 showed what DNS records are. This lesson uses them the way recon professionals do: to find who runs which service, to discover hosts nobody linked to, and to tell a well-kept server from a forgotten one. Along the way you will meet a public record that most companies do not know they are writing: **certificate transparency logs**, the single best source of host names on the internet.

## What the records give away

Each kind of DNS record answers a recon question. The `MX` record names the mail server, the `NS` records name whoever runs the domain's DNS, and `TXT` records show email protection and sometimes which online services a company has signed up for.

```shell sim label="Analyst workstation"
dig +short tundemart.example NS
nslookup -type=MX tundemart.example
dig +short tundemart.example TXT
```

`nslookup` is an older tool that asks the same questions; `-type=MX` picks the kind of record. Two findings stand out. The mail server, `mail.tundemart.example`, is TundeMart's own. The name servers belong to `dnshost.example`, a third party, so anything about DNS itself is a conversation with that company, not something to test. The `TXT` record is the SPF rule from Module 3, which is why the phishers needed a look-alike domain.

Host names inside answers are worth collecting. A little Python separates TundeMart's own hosts from other companies':

```python run
answers = {
    "MX": ["10 mail.tundemart.example."],
    "NS": ["ns1.dnshost.example.", "ns2.dnshost.example."],
}
for kind, values in answers.items():
    for value in values:
        host = value.split()[-1].rstrip(".")
        owner = "ours" if host.endswith("tundemart.example") else "a third party"
        print(f"{kind:<3} {host:<25} {owner}")
```

`value.split()[-1]` takes the last word, dropping the `10` priority from the `MX` answer, and `.rstrip(".")` removes the dot DNS puts at the end of every full name.

## Asking for everything: zone transfers

DNS servers can copy a whole **zone**, every record for a domain, to a backup server in one go. This is called a **zone transfer** (`AXFR`). A server that allows it to strangers hands over the complete list of host names. Try it:

```shell sim label="Analyst workstation"
dig axfr tundemart.example
```

`Transfer failed`: good. Open zone transfers were once a common finding; most DNS providers now refuse them by default. Names have to be found another way.

## Guessing names

The oldest way is to guess: try common names such as `www`, `mail`, `vpn` and `dev`, and keep the ones that answer.

```shell sim label="Analyst workstation"
dig +short vpn.tundemart.example
dig +short dev.tundemart.example
host test.tundemart.example
```

`vpn` exists; `dev` and `test` do not. Tools automate this with lists of thousands of common names. Here a dictionary plays the part of the DNS answers the lab gave:

```python run
RECORDED = {
    "www.tundemart.example": "192.0.2.10",
    "mail.tundemart.example": "192.0.2.20",
    "vpn.tundemart.example": "192.0.2.40",
    "staging-old.tundemart.example": "192.0.2.30",
}
wordlist = ["www", "mail", "ftp", "dev", "test", "vpn", "staging", "admin", "api", "shop"]

for word in wordlist:
    name = word + ".tundemart.example"
    if name in RECORDED:
        print(f"{name:<26} {RECORDED[name]}")
print(len(wordlist), "guesses")
```

Guessing has two weaknesses. It only finds names someone thought to try: `staging` was on the list but the real host is `staging-old`. And every guess is a real question that ends up at the company's DNS servers, so thousands of guesses are noisy, closer to active recon than passive.

## Certificate transparency: the public diary of names

Every certificate a public CA issues must be recorded in public **certificate transparency** (CT) logs, or browsers refuse it. The rule exists so that mistakes and forged certificates are caught quickly. A side effect is that the logs are a public diary of every host name with an HTTPS certificate. Anyone can search them, on sites such as crt.sh, without touching the company at all. Amara saved a search:

```shell sim label="Analyst workstation"
head -n 8 evidence/ct-search.txt
grep -c "vpn.tundemart" evidence/ct-search.txt
grep "staging-old" evidence/ct-search.txt
```

Each line is one certificate: when it was logged, when it expires, the names it covers (one certificate can cover several, separated by commas) and the CA. Let's Encrypt certificates last 90 days and are renewed about every two months, so a name that is looked after appears again and again. Group the lines by name:

%% file ct-search.txt
Certificate transparency search: tundemart.example and its subdomains
Saved 12 March 2026 09:00 WAT. Certificates logged in the last 14 months, newest first.
logged      expires     names                                    issuer
2026-02-01  2026-05-02  tundemart.example,www.tundemart.example  Let's Encrypt R11
2026-01-17  2026-04-17  mail.tundemart.example                   Let's Encrypt R11
2026-01-02  2026-04-02  vpn.tundemart.example                    Let's Encrypt R10
2025-12-03  2026-03-03  tundemart.example,www.tundemart.example  Let's Encrypt R10
2025-11-18  2026-02-16  mail.tundemart.example                   Let's Encrypt R10
2025-11-03  2026-02-01  vpn.tundemart.example                    Let's Encrypt R11
2025-10-04  2026-01-02  tundemart.example,www.tundemart.example  Let's Encrypt R11
2025-09-19  2025-12-18  mail.tundemart.example                   Let's Encrypt R11
2025-09-04  2025-12-03  vpn.tundemart.example                    Let's Encrypt R10
2025-08-05  2025-11-03  tundemart.example,www.tundemart.example  Let's Encrypt R10
2025-07-21  2025-10-19  mail.tundemart.example                   Let's Encrypt R10
2025-07-06  2025-10-04  vpn.tundemart.example                    Let's Encrypt R11
2025-06-06  2025-09-04  tundemart.example,www.tundemart.example  Let's Encrypt R11
2025-05-22  2025-08-20  mail.tundemart.example                   Let's Encrypt R11
2025-05-07  2025-08-05  vpn.tundemart.example                    Let's Encrypt R10
2025-04-07  2025-07-06  tundemart.example,www.tundemart.example  Let's Encrypt R10
2025-03-23  2025-06-21  mail.tundemart.example                   Let's Encrypt R10
2025-03-14  2025-06-12  test.tundemart.example                   Let's Encrypt R11
2025-03-08  2025-06-06  vpn.tundemart.example                    Let's Encrypt R11
2025-02-06  2025-05-07  tundemart.example,www.tundemart.example  Let's Encrypt R11
2025-01-22  2025-04-22  mail.tundemart.example                   Let's Encrypt R10
2025-01-20  2025-04-20  staging-old.tundemart.example            Let's Encrypt R10
%% end

```python run
certificates = {}
for line in open("ct-search.txt").read().splitlines()[3:]:
    logged, expires, names, issuer = line.split(maxsplit=3)
    for name in names.split(","):
        certificates.setdefault(name, []).append((logged, expires))

for name, certs in sorted(certificates.items()):
    print(f"{name:<31} {len(certs)} certificate(s), first {min(certs)[0]}, latest expires {max(certs)[1]}")
```

`[3:]` skips the three header lines, and `split(maxsplit=3)` keeps `Let's Encrypt R10` in one piece. Each certificate is stored as a pair `(logged, expires)`; `min()` and `max()` compare pairs by their first item, so they find the earliest and latest certificates.

Two names appear only once. `test` had one certificate in March 2025, and guessing showed it is no longer in DNS: someone tried something and cleaned up. `staging-old` had one certificate in January 2025, which expired in April, and was never renewed. Yet its name still answers:

```shell sim label="Analyst workstation"
dig +short staging-old.tundemart.example
whois 192.0.2.30
```

Put the two sources together and each name gets a verdict:

```python run
today = "2026-03-12"
in_dns = {"tundemart.example", "www.tundemart.example", "mail.tundemart.example", "vpn.tundemart.example", "staging-old.tundemart.example"}
latest = {"tundemart.example": "2026-05-02", "www.tundemart.example": "2026-05-02", "mail.tundemart.example": "2026-04-17",
          "vpn.tundemart.example": "2026-04-02", "test.tundemart.example": "2025-06-12", "staging-old.tundemart.example": "2025-04-20"}

for name, expires in sorted(latest.items()):
    if name not in in_dns:
        verdict = "retired: no longer in DNS"
    elif expires >= today:
        verdict = "maintained"
    else:
        verdict = "FORGOTTEN: still in DNS, certificate lapsed"
    print(f"{name:<31} {verdict}")
```

A server that still answers but that nobody renews certificates for is almost certainly a server nobody patches either. `staging-old` is the "old staging server" from the job advert, still online a year later. It is outside the scope letter, so you will not touch it; you will report it, which the last lesson of this module covers.

%% question q-ct-why | choice
Why do certificate transparency logs reveal so many host names?
%% choice
Companies publish them so customers can find their servers
%% choice correct
Every publicly trusted certificate must be logged publicly, and each one lists the names it covers
%% choice
CT logs record every DNS question anyone asks
%% choice
Attackers upload the names they find to the logs
%% explain
Browsers only accept certificates that appear in the public logs, so every HTTPS host name ends up there, including names nobody linked to. The logs exist to catch wrongly issued certificates; the list of names is a side effect.
%% end

%% redteam Forgotten names can be taken over
If a forgotten name points at an address or a cloud service the company has given up, an attacker who obtains that address or service receives everything sent to the name, and can even get a valid certificate for it. This is called **subdomain takeover**, and forgotten DNS records are how it starts.
%% end

## Cleaning names before comparing

Names collected from different tools come in different shapes: capital letters, a final dot, spaces, and **wildcards** like `*.tundemart.example`, which a certificate uses to cover every name at one level. Compare names only after cleaning them, or the same host will count twice:

```python run
seen = ["WWW.TundeMart.example.", "mail.tundemart.example", "*.tundemart.example", " vpn.tundemart.example ", "www.tundemart.example"]

clean = set()
for name in seen:
    clean.add(name.strip().lower().rstrip(".").removeprefix("*."))
print(sorted(clean))
```

DNS names do not care about capital letters, so lower-casing is safe. `removeprefix("*.")` turns a wildcard into the domain it covers. Once every source is clean, sets show which one found what:

```python run
from_records = {"tundemart.example", "mail.tundemart.example"}
from_website = {"www.tundemart.example", "mail.tundemart.example", "vpn.tundemart.example"}
from_guessing = {"www.tundemart.example", "mail.tundemart.example", "vpn.tundemart.example"}
from_ct = {"tundemart.example", "www.tundemart.example", "mail.tundemart.example", "vpn.tundemart.example",
           "test.tundemart.example", "staging-old.tundemart.example"}

everything = from_records | from_website | from_guessing | from_ct
print(len(everything), "names in total")
print("Only in the certificate logs:", sorted(from_ct - from_records - from_website - from_guessing))
```

`|` joins sets and `-` removes one set's items from another. The certificate logs found everything the other methods found, plus the two names that matter most.

%% question q-ct-sets | predict
What does this program print?

```python
from_ct = {"www", "mail", "vpn", "test", "staging-old"}
found_by_guessing = {"www", "mail", "vpn"}
print(sorted(from_ct - found_by_guessing))
```
%% answer
['staging-old', 'test']
%% explain
Subtracting one set from another keeps the items that are only in the first. `sorted()` turns the result into a list in alphabetical order. These are the names guessing missed and the logs did not.
%% end

%% blueteam Watch your own logs
Free services alert you whenever a certificate is issued for your domain, or for a look-alike such as `tundemart-staff-login.example`. A new certificate nobody at TundeMart asked for is an early warning of phishing or a takeover, often days before anyone is targeted.
%% end

## Your turn

%% exercise ex-dns-mx | The mail server's name
`answer` holds an `MX` answer from `dig +short`. Print only the host name, without the priority number or the final dot.

```output
mail.tundemart.example
```
%% starter
answer = "10 mail.tundemart.example."
# Print the host name only
%% solution
answer = "10 mail.tundemart.example."
print(answer.split()[-1].rstrip("."))
%% tests
expect_output("mail.tundemart.example")
check("10 " not in output(), "the priority number is gone")
check(not output().strip().endswith("."), "the final dot is gone")
%% hint
`answer.split()` gives `["10", "mail.tundemart.example."]`; take the last item with `[-1]`.
%% hint
`.rstrip(".")` removes the final dot.
%% end

%% exercise ex-ct-names | Every name in the logs
Write a function `ct_names(text)` that takes a saved certificate search in the format above (three header lines, then one certificate per line, with its names separated by commas in the third column) and returns a sorted list of the different names, cleaned: lower-case, with any `*.` at the start removed.
%% starter
def ct_names(text):
    # Skip the three header lines, split each line, collect the names
    pass
%% solution
def ct_names(text):
    names = set()
    for line in text.splitlines()[3:]:
        for name in line.split(maxsplit=3)[2].split(","):
            names.add(name.lower().removeprefix("*."))
    return sorted(names)
%% tests
saved = open("ct-search.txt").read()
expect(ct_names(saved), ["mail.tundemart.example", "staging-old.tundemart.example", "test.tundemart.example", "tundemart.example", "vpn.tundemart.example", "www.tundemart.example"], "the saved search")
small = "search\nsaved\nlogged expires names issuer\n2026-01-01  2026-04-01  *.Dev.Tundemart.example,API.tundemart.example  Let's Encrypt R11\n2026-02-01  2026-05-02  api.tundemart.example  Let's Encrypt R10\n"
expect(ct_names(small), ["api.tundemart.example", "dev.tundemart.example"], "a wildcard, capitals and a repeat")
%% hint
`text.splitlines()[3:]` skips the header lines, and `line.split(maxsplit=3)[2]` is the names column.
%% hint
Split the names column at commas, then clean each name with `.lower().removeprefix("*.")` and add it to a set.
%% end

%% exercise ex-ct-status | Challenge: maintained or forgotten?
Write a function `name_status(text, in_dns, today)` that takes a saved certificate search, a set of names that still answer in DNS and today's date (`YYYY-MM-DD`). Return a dictionary from each name in the search to:

- `"NO DNS"` if the name is not in `in_dns`
- `"MAINTAINED"` if it is in DNS and its latest certificate's expiry date is today or later
- `"FORGOTTEN"` if it is in DNS but every certificate for it has expired
%% starter
def name_status(text, in_dns, today):
    # Find each name's latest expiry, then decide
    pass
%% solution
def name_status(text, in_dns, today):
    latest = {}
    for line in text.splitlines()[3:]:
        logged, expires, names, issuer = line.split(maxsplit=3)
        for name in names.split(","):
            latest[name] = max(latest.get(name, ""), expires)
    status = {}
    for name, expires in latest.items():
        if name not in in_dns:
            status[name] = "NO DNS"
        elif expires >= today:
            status[name] = "MAINTAINED"
        else:
            status[name] = "FORGOTTEN"
    return status
%% tests
saved = open("ct-search.txt").read()
dns = {"tundemart.example", "www.tundemart.example", "mail.tundemart.example", "vpn.tundemart.example", "staging-old.tundemart.example"}
expect(name_status(saved, dns, "2026-03-12"), {"tundemart.example": "MAINTAINED", "www.tundemart.example": "MAINTAINED", "mail.tundemart.example": "MAINTAINED", "vpn.tundemart.example": "MAINTAINED", "test.tundemart.example": "NO DNS", "staging-old.tundemart.example": "FORGOTTEN"}, "the lab on 12 March")
expect(name_status(saved, dns, "2026-04-10")["vpn.tundemart.example"], "FORGOTTEN", "if the VPN certificate is not renewed by 10 April")
expect(name_status(saved, dns, "2026-04-02")["vpn.tundemart.example"], "MAINTAINED", "the last valid day")
%% hint
Keep each name's latest expiry date in a dictionary: `latest[name] = max(latest.get(name, ""), expires)`. Dates written `YYYY-MM-DD` compare correctly as text.
%% hint
Then loop over `latest.items()` and check `in_dns` first, then compare the date with `today`.
%% end

## What you learned

- DNS records are recon clues: `MX` names the mail server, `NS` shows who runs DNS (often a third party), and `TXT` shows email rules and services.
- **Zone transfers** (`dig axfr`) would list every name, but well-run servers refuse them, as TundeMart's did.
- **Guessing** names with a word list finds common names only, and every guess reaches the company's DNS servers.
- **Certificate transparency logs** record every public certificate, so they list host names nobody linked to; regular renewals show which hosts are looked after.
- `staging-old.tundemart.example` is still in DNS with a certificate that lapsed a year ago: a forgotten server, and a candidate for **subdomain takeover** if its address is ever given up.
- Clean names (lower-case, no final dot, no `*.`) before comparing, then use set operations to see what each source found.
