---
title: Integrity Vault
engine: judge
---
Welcome to the **Integrity Vault**, the service that keeps TundeMart honest about its data. Each level adds one skill: fingerprinting, checking downloads, decoding, signing, checking signed cookies, verifying a whole list of downloads and watching certificate expiry dates. The last level puts them together into a TLS audit of the company's servers. Your program is tested on several inputs, some of them hidden, so make it work in general and not only for the examples.

%% level l1 | Fingerprint
Read one line of text and print its SHA-256 fingerprint in hexadecimal.

Remember that hash functions need bytes, so encode the text first.
%% config
mode: io
par: 3
%% in A word
garri
%% out
ca41429375d25721ec3ef3cf8613551d8d7a98757ce92230618ac53ed486b8f8
%% in One capital letter
Garri
%% out
f4bac4f4ba7121ec18879b05aaf07cef2b6bf673ae298a2e0a6e708a574d24c3
%% in hidden The company's name
TundeMart
%% out
a4acb5a5bf648594c6f0555c048d7af2c64fb0f91bc8a2cd00fff5115da4089a
%% in hidden Several words
rice and beans
%% out
ba8c6c67cdfffe27035718495fa9e6b11c7519ec614c025baa6346c2986b46d7
%% starter
import hashlib

# Print the SHA-256 fingerprint of the line you read
%% solution
import hashlib
text = input()
print(hashlib.sha256(text.encode()).hexdigest())
%% hint
`input()` gives text; `.encode()` turns it into bytes.
%% hint
`hashlib.sha256(data).hexdigest()` is the fingerprint in hexadecimal.
%% end

%% level l2 | Match or tampered
Read two lines: a published SHA-256 fingerprint, then the contents of a file (one line of text). Print `MATCH` if the file's fingerprint equals the published one, and `TAMPERED` if it does not.

Published fingerprints are often copied with capital letters or stray spaces, so clean the first line before comparing.
%% config
mode: io
par: 5
%% in The vendor's fingerprint
a4acb5a5bf648594c6f0555c048d7af2c64fb0f91bc8a2cd00fff5115da4089a
TundeMart
%% out
MATCH
%% in A changed file
a4acb5a5bf648594c6f0555c048d7af2c64fb0f91bc8a2cd00fff5115da4089a
TundeMart!
%% out
TAMPERED
%% in hidden Copied in capitals with spaces
  CA41429375D25721EC3EF3CF8613551D8D7A98757CE92230618AC53ED486B8F8  
garri
%% out
MATCH
%% in hidden One capital letter in the file
ca41429375d25721ec3ef3cf8613551d8d7a98757ce92230618ac53ed486b8f8
Garri
%% out
TAMPERED
%% starter
import hashlib

# Read the published fingerprint, then the file's text, and compare
%% solution
import hashlib
published = input().strip().lower()
text = input()
fingerprint = hashlib.sha256(text.encode()).hexdigest()
print("MATCH" if fingerprint == published else "TAMPERED")
%% hint
Clean the published value with `input().strip().lower()`.
%% hint
Fingerprint the second line as in level 1, then compare the two with `==`.
%% end

%% level l3 | Decode or refuse
Read one line and print the text it decodes to as Base64. If the line is not valid Base64, or decodes to bytes that are not text, print `NOT BASE64`.

`base64.b64decode(line, validate=True)` refuses characters that are not Base64; without `validate=True`, it quietly skips them. Both kinds of failure raise errors that are kinds of `ValueError`, so one `except ValueError:` catches them.
%% config
mode: io
par: 6
%% in A backup password
bWFuZ29lcy0yMDI0
%% out
mangoes-2024
%% in Not Base64 at all
not base64!
%% out
NOT BASE64
%% in hidden A cookie from Module 4
dXNlcj1hbWFyYTtyb2xlPXN0YWZm
%% out
user=amara;role=staff
%% in hidden Too short
abc
%% out
NOT BASE64
%% in hidden Valid Base64, but not text inside
//79
%% out
NOT BASE64
%% starter
import base64

# Decode the line, or print NOT BASE64
%% solution
import base64
line = input()
try:
    print(base64.b64decode(line, validate=True).decode())
except ValueError:
    print("NOT BASE64")
%% hint
Put the decoding inside `try:`, and print `NOT BASE64` under `except ValueError:`.
%% hint
`base64.b64decode(line, validate=True)` gives bytes; `.decode()` turns them into text, and fails if they are not text.
%% end

%% level l4 | Sign it
Read two lines, a secret key and then a message, and print the message's HMAC-SHA256 tag in hexadecimal.
%% config
mode: io
par: 4
%% in The cookie from the lesson
kitchen-key
user=amara;role=staff
%% out
e507948a9279706615758c2e09d6741f662411fcc4da70f890332affec8b49ee
%% in A payment message
kitchen-key
order=4471;status=paid
%% out
069de63167052e3eaa4c99d702decf3c77809a4568c0730822d183b6707e19b9
%% in hidden A different key
wrong-key
user=amara;role=staff
%% out
1a096e7cc782708741d176fd3d148aa2e0187a74e8bb93ddd05d5da45485a26a
%% in hidden A key with spaces in it
a long and very secret kitchen key
x
%% out
4433059937337bb67c90d5f9d74a7b19f2d5f2e7b5fe68bab41f2d226032f564
%% starter
import hmac
import hashlib

# Read the key and the message, then print the HMAC-SHA256 tag
%% solution
import hmac, hashlib
key = input()
message = input()
print(hmac.new(key.encode(), message.encode(), hashlib.sha256).hexdigest())
%% hint
`hmac.new()` needs the key and the message as bytes: `.encode()` both.
%% hint
Pass `hashlib.sha256` as the third argument and print `.hexdigest()`.
%% end

%% level l5 | Signed and dated
TundeMart's new cookies carry an expiry date inside the signed data, like `user=amara;role=staff;expires=2026-03-31`, followed by a dot and the HMAC-SHA256 tag of that data.

Write a function `check_cookie(key, cookie, today)` that returns:

- `"INVALID"` if the cookie has no dot or its tag is wrong (compare with `hmac.compare_digest()`)
- `"EXPIRED"` if the tag is right but `today` is after the `expires` date
- otherwise the user and role, like `"amara staff"`

Check the tag **first**: a changed cookie is invalid, whatever its date says. Dates are written `YYYY-MM-DD`, so they compare correctly as text.
%% config
mode: function
function: check_cookie
par: 12
%% prelude
AMARA = "user=amara;role=staff;expires=2026-03-31.80c559b61543a4993a7ebb507fb1891f22897168dc0f22ca2a01cfd9e1f72629"
CHIDI = "user=chidi;role=admin;expires=2026-03-12.381c822baf8442ce698dd081629e8d1221c95a8afbd21c12458bc6844d9c89d8"
%% call Amara's cookie today
check_cookie("kitchen-key", AMARA, "2026-03-12")
%% returns
"amara staff"
%% call The same cookie in April
check_cookie("kitchen-key", AMARA, "2026-04-01")
%% returns
"EXPIRED"
%% call A forged role
check_cookie("kitchen-key", AMARA.replace("role=staff", "role=admin"), "2026-03-12")
%% returns
"INVALID"
%% call hidden The last valid day
check_cookie("kitchen-key", CHIDI, "2026-03-12")
%% returns
"chidi admin"
%% call hidden No tag at all
check_cookie("kitchen-key", "user=amara;role=staff;expires=2026-03-31", "2026-03-12")
%% returns
"INVALID"
%% call hidden Forged and out of date
check_cookie("kitchen-key", AMARA.replace("2026-03-31", "2027-03-31"), "2026-04-01")
%% returns
"INVALID"
%% call hidden The wrong key
check_cookie("other-key", AMARA, "2026-03-12")
%% returns
"INVALID"
%% starter
import hmac
import hashlib

def check_cookie(key, cookie, today):
    # Check the tag first, then the date, then return "user role"
    pass
%% solution
import hmac, hashlib
def check_cookie(key, cookie, today):
    if "." not in cookie:
        return "INVALID"
    data, tag = cookie.rsplit(".", 1)
    good = hmac.new(key.encode(), data.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(tag, good):
        return "INVALID"
    fields = dict(part.split("=", 1) for part in data.split(";"))
    if today > fields["expires"]:
        return "EXPIRED"
    return fields["user"] + " " + fields["role"]
%% hint
Split at the last dot with `cookie.rsplit(".", 1)`, recompute the tag from the data and compare with `hmac.compare_digest()`.
%% hint
To read the fields, split the data at `;`, then each part at its first `=`, and store them in a dictionary.
%% hint
`today > fields["expires"]` means the cookie has expired; equal dates are still valid.
%% end

%% level l6 | Check the whole list
Rebuild `sha256sum -c`. Write a function `check_list(sums, files)` where `sums` is the text of a fingerprint list, one `fingerprint  name` per line, and `files` is a dictionary from file name to contents as bytes.

Return one string per listed file, in the list's order: `"name: OK"` if the fingerprint matches, `"name: FAILED"` if it does not, and `"name: FAILED open or read"` if the file is not in `files`. Skip blank lines, and accept fingerprints written in capitals.
%% config
mode: function
function: check_list
par: 13
%% prelude
DOWNLOADS = {
    "pos-update.bin": b"TundeMart POS companion app",
    "pos-update-mirror.bin": b"TundeMart POS companion app\nextra: send card data to 198.51.100.23",
}
SUMS = "b116b44a70e17949fedd398a40a7ad9cc83b2d125ccb90e6688a0af957824bf2  pos-update.bin\nb116b44a70e17949fedd398a40a7ad9cc83b2d125ccb90e6688a0af957824bf2  pos-update-mirror.bin\n"
%% call The two downloads
check_list(SUMS, DOWNLOADS)
%% returns
["pos-update.bin: OK", "pos-update-mirror.bin: FAILED"]
%% call A file that is not there
check_list(SUMS + "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  notes.txt\n", DOWNLOADS)
%% returns
["pos-update.bin: OK", "pos-update-mirror.bin: FAILED", "notes.txt: FAILED open or read"]
%% call hidden Blank lines and capitals
check_list("\nE3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855  empty.txt\n\n", {"empty.txt": b""})
%% returns
["empty.txt: OK"]
%% call hidden A name with a space in it
check_list("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  price list.csv\n", {"price list.csv": b""})
%% returns
["price list.csv: OK"]
%% call hidden An empty list
check_list("", DOWNLOADS)
%% returns
[]
%% starter
import hashlib

def check_list(sums, files):
    # One result per listed file, in the list's order
    pass
%% solution
import hashlib
def check_list(sums, files):
    report = []
    for line in sums.splitlines():
        if line.strip():
            expected, name = line.split(maxsplit=1)
            if name not in files:
                report.append(name + ": FAILED open or read")
            elif hashlib.sha256(files[name]).hexdigest() == expected.lower():
                report.append(name + ": OK")
            else:
                report.append(name + ": FAILED")
    return report
%% hint
Loop over `sums.splitlines()` and skip lines where `line.strip()` is empty.
%% hint
`line.split(maxsplit=1)` splits at the first run of spaces only, so a file name with a space in it stays whole.
%% hint
Check `name not in files` before fingerprinting, and compare with `expected.lower()`.
%% end

%% level l7 | Renewal watch
Write a function `renewals(certs, today)` where `certs` is a dictionary from server name to its certificate's expiry date, and dates are written `YYYY-MM-DD`. Return a list with one string for each certificate that has expired or has fewer than 30 days left, most urgent first (fewest days left; ties by name):

- `"EXPIRED name"` if the date has passed
- `"RENEW name (N days)"` otherwise, where `N` is the number of days left

`date.fromisoformat()` turns the text into a date, and subtracting two dates then taking `.days` gives the gap.
%% config
mode: function
function: renewals
par: 11
%% prelude
CERTS = {
    "shop.tundemart.internal": "2026-03-28",
    "staging.tundemart.internal": "2027-01-15",
    "tundemart.example": "2026-05-02",
}
%% call On the lab's date
renewals(CERTS, "2026-03-12")
%% returns
["RENEW shop.tundemart.internal (16 days)"]
%% call A month later
renewals(CERTS, "2026-04-12")
%% returns
["EXPIRED shop.tundemart.internal", "RENEW tundemart.example (20 days)"]
%% call hidden Nothing due
renewals(CERTS, "2026-01-01")
%% returns
[]
%% call hidden The last day counts as 0 days left
renewals({"a.example": "2026-03-12", "b.example": "2026-03-11"}, "2026-03-12")
%% returns
["EXPIRED b.example", "RENEW a.example (0 days)"]
%% call hidden Ties are ordered by name
renewals({"zeta.example": "2026-03-20", "alpha.example": "2026-03-20", "mid.example": "2026-03-15"}, "2026-03-12")
%% returns
["RENEW mid.example (3 days)", "RENEW alpha.example (8 days)", "RENEW zeta.example (8 days)"]
%% starter
from datetime import date

def renewals(certs, today):
    # Collect the certificates with under 30 days left, most urgent first
    pass
%% solution
from datetime import date
def renewals(certs, today):
    now = date.fromisoformat(today)
    due = []
    for name, expires in certs.items():
        left = (date.fromisoformat(expires) - now).days
        if left < 0:
            due.append((left, name, "EXPIRED " + name))
        elif left < 30:
            due.append((left, name, f"RENEW {name} ({left} days)"))
    return [text for left, name, text in sorted(due)]
%% hint
Work out `left` for each certificate, and keep the ones with `left < 30`.
%% hint
Store tuples like `(left, name, text)`: sorting tuples compares the first items, then the second, which gives exactly the order needed.
%% hint
After sorting, keep only the text: `[text for left, name, text in sorted(due)]`.
%% end

%% level l8 | Boss: the TLS audit
Write a function `audit_tls(servers, today)` that audits TundeMart's TLS servers. `servers` is a dictionary from host name to a dictionary with these keys:

- `"versions"`: the TLS versions the server accepts
- `"cert_name"`: the name on its certificate
- `"issuer"`: who signed its certificate
- `"expires"`: the certificate's expiry date, `YYYY-MM-DD`

`TRUSTED` is ready to use: the set of issuers TundeMart trusts. Check the servers in order of name, and for each one add these findings, in this order:

- `HIGH <name> EXPIRED` if the certificate has expired
- `HIGH <name> WRONG NAME` if `cert_name` is not the host name
- `HIGH <name> UNTRUSTED ISSUER` if the issuer is not in `TRUSTED`
- `MEDIUM <name> OLD TLS <versions>` listing any of `SSLv3`, `TLSv1` and `TLSv1.1` it accepts, separated by spaces, in the server's order
- `MEDIUM <name> RENEW IN <N> DAYS` if it has not expired but has fewer than 30 days left
- `LOW <name> NO TLS 1.3` if it does not accept `TLSv1.3`

Return the findings with every `HIGH` first, then `MEDIUM`, then `LOW`, keeping the order above within each level.
%% config
mode: function
function: audit_tls
par: 24
%% prelude
TRUSTED = {"Let's Encrypt R11", "TundeMart Internal CA"}
LAB = {
    "shop.tundemart.internal": {"versions": ["TLSv1", "TLSv1.1", "TLSv1.2"], "cert_name": "shop.tundemart.internal", "issuer": "TundeMart Internal CA", "expires": "2026-03-28"},
    "staging.tundemart.internal": {"versions": ["TLSv1.2", "TLSv1.3"], "cert_name": "staging.tundemart.internal", "issuer": "TundeMart Internal CA", "expires": "2027-01-15"},
    "tundemart.example": {"versions": ["TLSv1.2", "TLSv1.3"], "cert_name": "tundemart.example", "issuer": "Let's Encrypt R11", "expires": "2026-05-02"},
}
FORGOTTEN = {"staging-old.tundemart.example": {"versions": ["SSLv3", "TLSv1"], "cert_name": "staging.tundemart.example", "issuer": "Self-signed", "expires": "2025-01-20"}}
%% call The lab on 12 March
audit_tls(LAB, "2026-03-12")
%% returns
["MEDIUM shop.tundemart.internal OLD TLS TLSv1 TLSv1.1", "MEDIUM shop.tundemart.internal RENEW IN 16 DAYS", "LOW shop.tundemart.internal NO TLS 1.3"]
%% call The lab on 1 April, if nobody acts
audit_tls(LAB, "2026-04-01")
%% returns
["HIGH shop.tundemart.internal EXPIRED", "MEDIUM shop.tundemart.internal OLD TLS TLSv1 TLSv1.1", "LOW shop.tundemart.internal NO TLS 1.3"]
%% call hidden A forgotten server
audit_tls(FORGOTTEN, "2026-03-12")
%% returns
["HIGH staging-old.tundemart.example EXPIRED", "HIGH staging-old.tundemart.example WRONG NAME", "HIGH staging-old.tundemart.example UNTRUSTED ISSUER", "MEDIUM staging-old.tundemart.example OLD TLS SSLv3 TLSv1", "LOW staging-old.tundemart.example NO TLS 1.3"]
%% call hidden Everything together, in order
audit_tls(dict(LAB, **FORGOTTEN), "2026-04-12")
%% returns
["HIGH shop.tundemart.internal EXPIRED", "HIGH staging-old.tundemart.example EXPIRED", "HIGH staging-old.tundemart.example WRONG NAME", "HIGH staging-old.tundemart.example UNTRUSTED ISSUER", "MEDIUM shop.tundemart.internal OLD TLS TLSv1 TLSv1.1", "MEDIUM staging-old.tundemart.example OLD TLS SSLv3 TLSv1", "MEDIUM tundemart.example RENEW IN 20 DAYS", "LOW shop.tundemart.internal NO TLS 1.3", "LOW staging-old.tundemart.example NO TLS 1.3"]
%% call hidden Nothing to audit
audit_tls({}, "2026-03-12")
%% returns
[]
%% call hidden Expiring today
audit_tls({"pos.example": {"versions": ["TLSv1.3"], "cert_name": "pos.example", "issuer": "Let's Encrypt R11", "expires": "2026-03-12"}}, "2026-03-12")
%% returns
["MEDIUM pos.example RENEW IN 0 DAYS"]
%% starter
from datetime import date

def audit_tls(servers, today):
    # Check each server in order of name, then sort the findings by level
    pass
%% solution
from datetime import date
RANK = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
def audit_tls(servers, today):
    now = date.fromisoformat(today)
    findings = []
    for name in sorted(servers):
        server = servers[name]
        left = (date.fromisoformat(server["expires"]) - now).days
        if left < 0:
            findings.append(f"HIGH {name} EXPIRED")
        if server["cert_name"] != name:
            findings.append(f"HIGH {name} WRONG NAME")
        if server["issuer"] not in TRUSTED:
            findings.append(f"HIGH {name} UNTRUSTED ISSUER")
        old = [v for v in server["versions"] if v in ("SSLv3", "TLSv1", "TLSv1.1")]
        if old:
            findings.append(f"MEDIUM {name} OLD TLS " + " ".join(old))
        if 0 <= left < 30:
            findings.append(f"MEDIUM {name} RENEW IN {left} DAYS")
        if "TLSv1.3" not in server["versions"]:
            findings.append(f"LOW {name} NO TLS 1.3")
    return sorted(findings, key=lambda finding: RANK[finding.split()[0]])
%% hint
Loop over `sorted(servers)` and work out the days left once per server, as in level 7.
%% hint
Add each server's findings in the order listed; a list comprehension collects the old versions: `[v for v in server["versions"] if v in ("SSLv3", "TLSv1", "TLSv1.1")]`.
%% hint
`sorted()` keeps items with equal keys in their original order, so sorting by level alone, `key=lambda finding: RANK[finding.split()[0]]`, keeps everything else in place.
%% end
