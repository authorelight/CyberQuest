---
title: Baseline Verifier
engine: judge
---
Welcome to **Baseline Verifier**, the hands-on Cyber Lab for **System Hardening & Least Privilege**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | SSH Hardening Audit
Read two lines: `PermitRootLogin` value and `PasswordAuthentication` value. Print `PASS` only if both are `no`, else `FAIL`.
%% config
mode: io
par: 4
%% in Hardened
no
no
%% out
PASS
%% in Root allowed
yes
no
%% out
FAIL
%% in hidden
no
yes
%% out
FAIL
%% starter
# Check both SSH settings
%% solution
a, b = input().strip().lower(), input().strip().lower()
print("PASS" if a == "no" and b == "no" else "FAIL")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | Version Compliance
Read installed version (line 1) and minimum safe version (line 2) like `2.10.1`. Print `OK` if installed >= minimum, else `UPDATE`.
%% config
mode: io
par: 5
%% in Newer
1.10.0
1.9.5
%% out
OK
%% in Older
1.8.9
1.9.0
%% out
UPDATE
%% in hidden
2.0.0
2.0.0
%% out
OK
%% starter
# Parse integer version tuples
%% solution
f = lambda s: tuple(map(int, s.strip().split(".")))
print("OK" if f(input()) >= f(input()) else "UPDATE")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Baseline Score
Read `n`, then `n` lines of `CHECK PASS|FAIL`. Print the integer percentage of `PASS` checks (`passed * 100 // n`).
%% config
mode: io
par: 5
%% in 75%
4
A PASS
B PASS
C FAIL
D PASS
%% out
75
%% in 100%
2
A PASS
B PASS
%% out
100
%% in hidden
3
A FAIL
B FAIL
C PASS
%% out
33
%% starter
# Compute integer pass percentage
%% solution
n = int(input())
p = sum(1 for _ in range(n) if input().split()[1] == "PASS")
print(p * 100 // n)
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
