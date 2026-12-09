---
title: Log Triage Bot
engine: judge
---
Welcome to **Log Triage Bot**, the hands-on Cyber Lab for **Python for Security Automation**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Brute-Force Threshold
Read `n`, then `n` IP addresses (one per line). Print any IP that appears 3 or more times, sorted alphabetically, one per line (or `NONE`).
%% config
mode: io
par: 9
%% in One offender
5
10.0.0.1
198.51.100.14
198.51.100.14
198.51.100.14
10.0.0.2
%% out
198.51.100.14
%% in None
2
10.0.0.1
10.0.0.2
%% out
NONE
%% in hidden
6
1.1.1.1
2.2.2.2
1.1.1.1
2.2.2.2
1.1.1.1
2.2.2.2
%% out
1.1.1.1
2.2.2.2
%% starter
# Count IPs and print those with count >= 3
%% solution
from collections import Counter
n = int(input())
c = Counter(input().strip() for _ in range(n))
hits = sorted(ip for ip, k in c.items() if k >= 3)
print("\n".join(hits) if hits else "NONE")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | Extract Unique IPs
Read a single line of text and print the count of **unique** IPv4-like patterns (`\b(?:\d{1,3}\.){3}\d{1,3}\b`).
%% config
mode: io
par: 4
%% in Two unique
from 10.0.0.1 to 10.0.0.2 and 10.0.0.1
%% out
2
%% in None
no ip here
%% out
0
%% in hidden
192.0.2.1 192.0.2.2 192.0.2.3
%% out
3
%% starter
import re
# Count unique IPv4 matches
%% solution
import re
ips = set(re.findall(r"\b(?:\d{1,3}\.){3}\d{1,3}\b", input()))
print(len(ips))
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | JSON Alert Summary
Read a JSON array of objects with `severity` keys. Print `high=<H> low=<L>`.
%% config
mode: io
par: 6
%% in Mixed
[{"severity":"high"},{"severity":"low"},{"severity":"high"}]
%% out
high=2 low=1
%% in Empty
[]
%% out
high=0 low=0
%% in hidden
[{"severity":"low"}]
%% out
high=0 low=1
%% starter
import json
# Count high and low severities
%% solution
import json
events = json.loads(input())
h = sum(1 for e in events if e.get("severity") == "high")
l = sum(1 for e in events if e.get("severity") == "low")
print(f"high={h} low={l}")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
