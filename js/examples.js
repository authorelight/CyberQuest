// Starter security utilities for the CyberQuest Playground.
export const EXAMPLES = [
  {
    id: 'log-triage',
    title: 'Auth Log IP Counter',
    code: `# Count failed login attempts per IP address
logs = [
    "2026-11-01 08:12:01 FAIL user=admin ip=198.51.100.14",
    "2026-11-01 08:12:04 FAIL user=root ip=198.51.100.14",
    "2026-11-01 08:12:09 OK   user=amina ip=203.0.113.5",
    "2026-11-01 08:12:12 FAIL user=admin ip=198.51.100.14",
    "2026-11-01 08:12:15 FAIL user=ops ip=192.0.2.88",
]

failures = {}
for line in logs:
    if "FAIL" in line:
        ip = line.split("ip=")[1]
        failures[ip] = failures.get(ip, 0) + 1

for ip, count in sorted(failures.items(), key=lambda x: -x[1]):
    flag = " [ALERT]" if count >= 3 else ""
    print(f"{ip:<16} {count} failed attempts{flag}")
`,
  },
  {
    id: 'password-audit',
    title: 'Password Policy Checker',
    stdin: 'Str0ng!Pass2026',
    code: `pw = input("Enter a test password: ")
checks = {
    "Length >= 12": len(pw) >= 12,
    "Has uppercase": any(c.isupper() for c in pw),
    "Has lowercase": any(c.islower() for c in pw),
    "Has digit": any(c.isdigit() for c in pw),
    "Has symbol": any(not c.isalnum() for c in pw),
}

for label, passed in checks.items():
    print(f"[{'PASS' if passed else 'FAIL'}] {label}")
print("Score:", sum(checks.values()), "/ 5")
`,
  },
  {
    id: 'sha256-verify',
    title: 'SHA-256 Integrity Check',
    code: `import hashlib

original = b"config_version=2;tls_only=true"
tampered = b"config_version=2;tls_only=false"

h1 = hashlib.sha256(original).hexdigest()
h2 = hashlib.sha256(tampered).hexdigest()

print("Original:", h1)
print("Tampered:", h2)
print("Integrity intact?", h1 == h2)
`,
  },
  {
    id: 'http-headers',
    title: 'Security Header Auditor',
    code: `headers = {
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'self'",
}

required = [
    "Strict-Transport-Security",
    "Content-Security-Policy",
    "X-Content-Type-Options",
    "Referrer-Policy",
]

for h in required:
    status = "PRESENT" if h in headers else "MISSING"
    print(f"{status:<8} {h}")
`,
  },
  {
    id: 'subnet-math',
    title: 'IPv4 Subnet Calculator',
    code: `import ipaddress

net = ipaddress.ip_network("10.20.30.0/26")
print("Network:  ", net.network_address)
print("Broadcast:", net.broadcast_address)
print("Netmask:  ", net.netmask)
print("Usable hosts:", net.num_addresses - 2)
`,
  },
  {
    id: 'allowlist',
    title: 'Input Allowlist Validator',
    code: `import re

pattern = re.compile(r"^[a-zA-Z0-9_.-]{3,20}$")
samples = ["amina_sec", "ops.team-1", "admin' OR 1=1--", "../etc/passwd"]

for s in samples:
    ok = bool(pattern.match(s))
    print(f"{'ALLOW' if ok else 'BLOCK':<6} {s}")
`,
  },
  {
    id: 'firewall-sim',
    title: 'Firewall Rule Evaluator',
    code: `rules = [
    ("ALLOW", "TCP", 443),
    ("ALLOW", "TCP", 22),
    ("DENY",  "TCP", 23),
]

def evaluate(proto, port):
    for action, r_proto, r_port in rules:
        if r_proto == proto and r_port == port:
            return action
    return "DENY (default)"

for port in [22, 23, 80, 443]:
    print(f"TCP/{port:<4} -> {evaluate('TCP', port)}")
`,
  },
  {
    id: 'caesar-shift',
    title: 'Classical Caesar Cipher',
    code: `def caesar(text, shift):
    out = []
    for ch in text:
        if ch.isalpha():
            base = ord('A') if ch.isupper() else ord('a')
            out.append(chr((ord(ch) - base + shift) % 26 + base))
        else:
            out.append(ch)
    return "".join(out)

msg = "Defense In Depth"
enc = caesar(msg, 7)
print("Plaintext: ", msg)
print("Ciphertext:", enc)
print("Decoded:   ", caesar(enc, -7))
`,
  },
];
