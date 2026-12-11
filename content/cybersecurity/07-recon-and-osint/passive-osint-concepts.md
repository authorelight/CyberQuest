---
title: "Recon Without Touching: Passive OSINT"
---
Amara is keen to start scanning. Zainab stops her with a question: "Before you touch anything of ours, what could a stranger learn about TundeMart from the outside?" It is a good question, because that is exactly how the attackers began. Before anyone sent Chidi that text message about his staff email, someone had already found out that Chidi runs TundeMart's IT and that the company has staff email at all.

This first phase of any attack or assessment is called **reconnaissance**, or **recon**: gathering information before acting. In this lesson you will learn the difference between **passive** and **active** recon, read a domain's registration record, see what TundeMart's own website gives away, meet the other public sources attackers use, and keep notes that turn scattered facts into a plan. Everything here uses information anyone can get; the skill is knowing where to look and what it means.

## Passive and active reconnaissance

**Passive recon** gathers information without sending anything unusual to the target's systems: public records, search engines, other people's databases, and the company's website read the way any customer reads it. The target cannot tell you are looking. **Active recon** sends traffic to the target's systems to see how they respond: pinging, scanning ports, trying logins. It can be noticed, it can cause harm, and it always needs written permission.

| Passive | Active |
| --- | --- |
| Domain registration records (WHOIS) | `ping` and `nmap` scans |
| DNS look-ups through a normal resolver | Requesting hidden paths on a web server |
| Certificate logs and search engines | Trying user names or passwords |
| Reading the public website and job adverts | Sending test emails to staff |

Information gathered this way from public sources has a name: **OSINT**, open-source intelligence. "Open" means openly available, not open-source software. Governments, journalists, fraud investigators, attackers and defenders all use it.

%% question q-osint-passive | multi
Which of these are **passive** recon?
%% choice correct
Reading TundeMart's WHOIS record
%% choice correct
Searching public certificate logs for TundeMart's names
%% choice
Running `nmap` against the shop server
%% choice correct
Reading a news article about TundeMart's new delivery vans
%% choice
Trying to log in to the staff VPN with a guessed password
%% explain
WHOIS, certificate logs and news articles come from third parties, so TundeMart's systems never see you. A port scan sends traffic straight to TundeMart's server, which is active and needs permission. Guessing a password is not recon at all: it is an attack.
%% end

## The domain's paperwork: WHOIS

Every domain name is registered through a **registrar**, and the registration record is public through **WHOIS**. Look up TundeMart's domain, and the phishing domain from the text message:

```shell sim label="Analyst workstation"
whois tundemart.example
whois tundemart-staff-login.example
```

TundeMart's record shows a domain registered in 2019 by TundeMart Ltd, expiring in July 2027, with its DNS run by a company called `dnshost.example`. Each of those facts matters:

- The **expiry date** is a business risk. If the domain lapses, anyone can register it and receive TundeMart's email.
- The **name servers** belong to a third party. DNS changes go through that company, and testing their servers would need *their* permission.
- The phishing domain was **created on 9 March**, two days before the text arrived, through a cheap registrar, with the owner hidden. A brand-new look-alike domain is one of the strongest phishing signs there is.

WHOIS output is a list of `Field: value` lines, and some fields repeat. A dictionary of lists holds that neatly:

```python run
whois = """Domain Name: tundemart.example
Registrar: Example Registrar Ltd
Creation Date: 2019-07-14
Registry Expiry Date: 2027-07-14
Registrant Organization: TundeMart Ltd
Name Server: ns1.dnshost.example
Name Server: ns2.dnshost.example"""

record = {}
for line in whois.splitlines():
    field, value = line.split(": ", 1)
    record.setdefault(field, []).append(value)

print(record["Registrar"])
print(record["Name Server"])
```

`setdefault(field, [])` returns the field's list, creating an empty one the first time, and `.append()` adds the value to it. The age of each domain on the day the text message arrived tells the story in numbers:

```python run
from datetime import date

text_arrived = date(2026, 3, 11)
for name, created in [("tundemart.example", "2019-07-14"), ("tundemart-staff-login.example", "2026-03-09")]:
    age = (text_arrived - date.fromisoformat(created)).days
    print(f"{name:<30} {age:>5} days old")
```

## What the company says about itself

A company's own website is built to be read, so reading it as any customer would is passive in practice. The scope letter keeps the public website out of scope for *testing*, so you read its pages and nothing more: no hunting for hidden paths, no automated crawling.

```shell sim label="Analyst workstation"
curl -s https://www.tundemart.example
curl -s https://www.tundemart.example/about
curl -s https://www.tundemart.example/careers
curl -s https://www.tundemart.example/contact
```

Read them as an attacker would. The **About** page names the three people who run the company and says Chidi handles IT. The **Careers** advert lists the technology behind the shop, with version numbers, and mentions an old staging server and a staff VPN. The **Contact** page gives Chidi's email address, which reveals how every address is made. The home page links to the webmail and VPN servers by name.

Python can pull these details out of the page text. The regular expression is the email pattern from Module 5:

```python run
import re

pages = {
    "/about": "Tunde Bakare, founder and managing director. Zainab Yusuf, operations manager. Chidi Okafor, IT and website.",
    "/careers": "You will work with Python 3.10 and Flask, MySQL 8 and nginx 1.18 on Ubuntu 22.04 servers. Apply to careers@tundemart.example with your CV.",
    "/contact": "Orders and deliveries: hello@tundemart.example. Problems with the website: chidi@tundemart.example.",
}
STACK = ["Python", "Flask", "MySQL", "nginx", "Ubuntu"]

for path, text in pages.items():
    emails = re.findall(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", text)
    stack = [word for word in STACK if word in text]
    print(f"{path:<9} emails: {emails}  stack: {stack}")
```

One personal address is enough to work out the pattern for everyone:

```python run
staff = ["Tunde Bakare", "Zainab Yusuf", "Chidi Okafor"]
found = ["hello@tundemart.example", "chidi@tundemart.example", "careers@tundemart.example"]

first_names = {person.split()[0].lower() for person in staff}
for address in found:
    local = address.split("@")[0]
    if local in first_names:
        print(address, "uses the pattern firstname@tundemart.example")

for person in staff:
    print("Probably exists:", person.split()[0].lower() + "@tundemart.example")
```

`{... for person in staff}` builds a set the way square brackets build a list. In a few seconds, from public pages, an attacker has the names, roles and email addresses of everyone who runs the company.

%% redteam The text message needed no hacking
"Hi Chidi, your staff email will be closed today" sounds like it came from inside the company. Every detail in it, his name, his role and the fact that staff email exists, is on TundeMart's own website. Attackers make messages convincing with recon, not magic.
%% end

## Other open sources

The website is one source among many. Professionals check these too:

- **Search engines**: `site:tundemart.example` lists every page a search engine has seen, including forgotten ones; `filetype:pdf` finds documents, which often carry author names in their properties.
- **Archived copies**: the Internet Archive's Wayback Machine keeps old versions of websites, including pages that have since been deleted.
- **Code-sharing sites**: developers sometimes publish code with passwords or keys inside. GitHub and others scan for this, but leaks still happen every day.
- **Internet-wide scan databases** such as Shodan and Censys: someone else has already scanned the whole internet, so reading their results is passive for you.
- **Social media and professional networks**: job titles, team photos with screens in the background, holiday plans.

Documents deserve a closer look, because every PDF or Word file carries hidden **properties** (also called metadata): who wrote it, with which program, and when. Suppose the shop published its price list as a PDF. Its properties might read like this:

```python run
import re

# The properties of a PDF price list, as a shop might publish it
info = "/Title (TundeMart price list, March 2026) /Author (Chidi Okafor) /Creator (Microsoft Word 2016) /CreationDate (D:20260301091500+01'00')"

properties = dict(re.findall(r"/(\w+) \(([^)]*)\)", info))
for key, value in properties.items():
    print(f"{key:<13} {value}")
```

With two groups in the pattern, `re.findall()` returns pairs, and `dict()` turns the pairs into a dictionary. The author's full name confirms the email pattern, and an old program version tells an attacker which booby-trapped documents might work on that computer. Many organisations strip these properties before publishing.

The ethics of OSINT are about people. TundeMart's scope letter puts "staff phones and personal accounts" out of scope, so Chidi's personal social media is not yours to study, however public it is. Collect only what the assessment needs, store it carefully, and never buy, download or use leaked passwords or stolen data, even "to check".

%% question q-osint-ethics | choice
While searching, Amara finds Chidi's personal social media account, full of photos of the office. What should she do?
%% choice
Download the photos in case they show passwords on sticky notes
%% choice correct
Leave it alone: staff personal accounts are out of scope, and she can recommend staff training on what not to post
%% choice
Message Chidi from a fake account to see if he accepts strangers
%% choice
Add it to the report with screenshots of his family
%% explain
Scope covers people as well as machines, and personal accounts are explicitly excluded. A general recommendation about what staff share online helps the company without collecting anyone's private life. Messaging him from a fake account would be phishing, which the rules of engagement forbid.
%% end

## Recording what you find

Recon produces many small facts, and they are only useful if you can find them again. Each note needs the time, the source, what you found and why it matters, as Module 1 taught:

```python run
notes = [
    {"time": "09:20", "source": "whois", "found": "domain registered 2019, DNS run by dnshost.example"},
    {"time": "09:24", "source": "website /about", "found": "staff names and roles"},
    {"time": "09:26", "source": "website /careers", "found": "Python, Flask, MySQL 8, nginx 1.18, Ubuntu 22.04; an old staging server; a VPN"},
    {"time": "09:27", "source": "website /contact", "found": "address format firstname@tundemart.example"},
]
for note in notes:
    print(f"{note['time']}  {note['source']:<17} {note['found']}")
print(len(notes), "notes; next: check the names and servers they mention")
```

These notes already point at the next lessons: names like `mail`, `vpn` and an old staging server to look up in DNS, and machines that are not in Chidi's inventory.

%% blueteam Shrink the public footprint
Use role addresses such as `it@` and `jobs@` on the website instead of personal ones, describe skills in job adverts without version numbers, keep the domain on automatic renewal, and watch for new look-alike domains. Then run this lesson's recon on yourself every few months.
%% end

## Your turn

%% exercise ex-osint-age | How old is that domain?
The phishing domain was created on `2026-03-09`, and the text message arrived on `2026-03-11`. Print the domain's age in days on the day the text arrived.

```output
2
```
%% starter
from datetime import date

created = "2026-03-09"
arrived = "2026-03-11"
# Print the number of days between the two dates
%% solution
from datetime import date

created = "2026-03-09"
arrived = "2026-03-11"
print((date.fromisoformat(arrived) - date.fromisoformat(created)).days)
%% tests
expect_output("2")
check(calls("fromisoformat"), "turns the texts into dates with date.fromisoformat()")
%% hint
`date.fromisoformat("2026-03-09")` turns the text into a date.
%% hint
Subtract the earlier date from the later one and print `.days`.
%% end

%% exercise ex-osint-whois | Read a WHOIS record
Write a function `parse_whois(text)` that takes WHOIS output, one `Field: value` per line, and returns a dictionary from each field name to a **list** of its values, in the order they appear. Skip blank lines, and split each line at the first `": "` only, since values can contain colons.
%% starter
def parse_whois(text):
    # One list of values per field name
    pass
%% solution
def parse_whois(text):
    record = {}
    for line in text.splitlines():
        if line.strip():
            field, value = line.split(": ", 1)
            record.setdefault(field, []).append(value)
    return record
%% tests
tundemart = "Domain Name: tundemart.example\nRegistrar: Example Registrar Ltd\nCreation Date: 2019-07-14\nName Server: ns1.dnshost.example\nName Server: ns2.dnshost.example\n"
result = parse_whois(tundemart)
expect(result["Name Server"], ["ns1.dnshost.example", "ns2.dnshost.example"], "a repeated field keeps both values in order")
expect(result["Creation Date"], ["2019-07-14"], "a single value is still a list")
expect(len(result), 4, "four different fields")
expect(parse_whois("\nRegistrar: Cheap Names Online\n\n"), {"Registrar": ["Cheap Names Online"]}, "blank lines are skipped")
expect(parse_whois("Comment: see https://example.org: details"), {"Comment": ["see https://example.org: details"]}, "colons inside a value")
%% hint
Skip a line when `line.strip()` is empty.
%% hint
`line.split(": ", 1)` splits at the first `": "` only.
%% hint
`record.setdefault(field, []).append(value)` creates the list the first time and adds to it every time.
%% end

%% exercise ex-osint-emails | Challenge: where are the addresses?
Write a function `email_report(pages)` that takes a dictionary from page path to page text and returns a dictionary from each `@tundemart.example` email address to a sorted list of the pages it appears on. Make addresses lower-case before comparing, list each page only once per address, and ignore addresses at other domains.

Use the pattern `r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+"` to find addresses.
%% starter
import re

def email_report(pages):
    # Map each tundemart.example address to the pages that show it
    pass
%% solution
import re

def email_report(pages):
    report = {}
    for path, text in pages.items():
        for address in re.findall(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", text):
            address = address.lower()
            if address.endswith("@tundemart.example"):
                report.setdefault(address, set()).add(path)
    return {address: sorted(paths) for address, paths in report.items()}
%% tests
pages = {
    "/contact": "Orders: hello@tundemart.example. Website: chidi@tundemart.example.",
    "/careers": "Apply to careers@tundemart.example with your CV.",
    "/about": "Meet the team.",
    "/press": "Press: news@agency.example or CHIDI@TundeMart.example, or chidi@tundemart.example again.",
}
expect(email_report(pages), {"hello@tundemart.example": ["/contact"], "chidi@tundemart.example": ["/contact", "/press"], "careers@tundemart.example": ["/careers"]}, "the TundeMart pages")
expect(email_report({"/": "No addresses here."}), {}, "no addresses at all")
expect(email_report({"/b": "x@tundemart.example", "/a": "x@tundemart.example"}), {"x@tundemart.example": ["/a", "/b"]}, "pages in sorted order")
%% hint
Loop over `pages.items()`, then over `re.findall(pattern, text)` for each page.
%% hint
Lower-case each address and keep it only if it `endswith("@tundemart.example")`. A set of pages per address ignores repeats: `report.setdefault(address, set()).add(path)`.
%% hint
At the end, turn each set into a sorted list: `{address: sorted(paths) for address, paths in report.items()}`.
%% end

## What you learned

- **Reconnaissance** comes first in every attack and every assessment. **Passive** recon uses public sources and normal visits; **active** recon sends traffic to the target and needs permission.
- **OSINT** is information from open, public sources: WHOIS, DNS, certificate logs, search engines, archives, code sites, scan databases and social media.
- `whois` shows a domain's registrar, dates and name servers. A look-alike domain created two days before a message arrives is a strong phishing sign.
- A company's website can reveal staff names and roles, the email address pattern, its technology and version numbers, and hosts such as webmail and VPN servers.
- OSINT has ethical limits: personal accounts are out of scope, collect only what the work needs, and never touch leaked data.
- Good recon notes record the time, source, finding and why it matters, and they become the plan for the next step.
