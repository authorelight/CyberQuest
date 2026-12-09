---
title: Final Audit
engine: judge
---
Welcome to **Final Audit**, the hands-on Cyber Lab for **Capstone: Authorized Security Engagement**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Engagement Readiness
Read 3 lines (`yes`/`no`): signed RoE, scope verified, emergency contact set. Print `APPROVED` only if all three are `yes`, else `HOLD`.
%% config
mode: io
par: 3
%% in Ready
yes
yes
yes
%% out
APPROVED
%% in Missing signoff
no
yes
yes
%% out
HOLD
%% in hidden
yes
yes
no
%% out
HOLD
%% starter
# Verify all 3 readiness gates
%% solution
print("APPROVED" if all(input().strip().lower() == "yes" for _ in range(3)) else "HOLD")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | Risk Summary Formatter
Read `n`, then `n` severity labels (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`). Print `C=<c> H=<h> M=<m> L=<l>`.
%% config
mode: io
par: 7
%% in Mixed
4
CRITICAL
HIGH
HIGH
LOW
%% out
C=1 H=2 M=0 L=1
%% in Empty
0
%% out
C=0 H=0 M=0 L=0
%% in hidden
2
MEDIUM
CRITICAL
%% out
C=1 H=0 M=1 L=0
%% starter
# Count each severity band
%% solution
from collections import Counter
n = int(input())
c = Counter(input().strip().upper() for _ in range(n))
print(f"C={c['CRITICAL']} H={c['HIGH']} M={c['MEDIUM']} L={c['LOW']}")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Final Remediation Sign-Off
Read `n`, then `n` lines of `FINDING FIXED|OPEN`. Print `PASS` if all are `FIXED`, else print the sorted `OPEN` finding names separated by commas.
%% config
mode: io
par: 6
%% in All fixed
2
SQLI FIXED
XSS FIXED
%% out
PASS
%% in Two open
3
XSS OPEN
SSH FIXED
IDOR OPEN
%% out
IDOR,XSS
%% in hidden
1
CSP OPEN
%% out
CSP
%% starter
# Check if all findings are FIXED
%% solution
n = int(input())
open_f = sorted(p[0] for p in (input().split() for _ in range(n)) if p[1] == "OPEN")
print(",".join(open_f) if open_f else "PASS")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
