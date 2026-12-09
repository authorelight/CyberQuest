---
title: Timeline Builder
engine: judge
---
Welcome to **Timeline Builder**, the hands-on Cyber Lab for **SOC Logging & Incident Response**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Timeline Sorter
Read `n`, then `n` lines starting with ISO-8601 timestamps. Print them sorted chronologically.
%% config
mode: io
par: 4
%% in Two events
2
2026-11-01T09:05Z B
2026-11-01T09:01Z A
%% out
2026-11-01T09:01Z A
2026-11-01T09:05Z B
%% in One
1
2026-11-01T08:00Z X
%% out
2026-11-01T08:00Z X
%% in hidden
3
2026-11-01T12:00Z C
2026-11-01T10:00Z A
2026-11-01T11:00Z B
%% out
2026-11-01T10:00Z A
2026-11-01T11:00Z B
2026-11-01T12:00Z C
%% starter
# Sort ISO-8601 lines
%% solution
n = int(input())
print("\n".join(sorted(input().strip() for _ in range(n))))
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | Breach Correlator
Read `n`, then `n` lines of `IP FAIL|OK`. Print sorted IPs that had BOTH a `FAIL` and an `OK` (or `NONE`).
%% config
mode: io
par: 9
%% in One hit
3
1.2.3.4 FAIL
1.2.3.4 OK
5.6.7.8 FAIL
%% out
1.2.3.4
%% in None
2
1.2.3.4 FAIL
5.6.7.8 OK
%% out
NONE
%% in hidden
4
9.9.9.9 OK
9.9.9.9 FAIL
1.1.1.1 FAIL
1.1.1.1 OK
%% out
1.1.1.1
9.9.9.9
%% starter
# Find IPs with both FAIL and OK
%% solution
n = int(input())
fails, oks = set(), set()
for _ in range(n):
    ip, st = input().split()
    (fails if st == "FAIL" else oks).add(ip)
hits = sorted(fails & oks)
print("\n".join(hits) if hits else "NONE")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Mean Time to Contain
Read `detect_min` and `contain_min` (integers). Print `SLA_MET` if `contain_min - detect_min <= 30`, else `SLA_BREACHED`.
%% config
mode: io
par: 4
%% in Fast
10
35
%% out
SLA_MET
%% in Slow
10
55
%% out
SLA_BREACHED
%% in hidden
0
30
%% out
SLA_MET
%% starter
# Check 30-minute containment SLA
%% solution
d, c = int(input()), int(input())
print("SLA_MET" if c - d <= 30 else "SLA_BREACHED")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
