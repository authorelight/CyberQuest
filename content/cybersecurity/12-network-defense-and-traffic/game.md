---
title: Firewall Engine
engine: judge
---
Welcome to **Firewall Engine**, the hands-on Cyber Lab for **Network Defense & Traffic Analysis**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Default-Deny Firewall
Read a port number. Allow `22`, `80`, `443`; deny everything else. Print `ALLOW` or `DENY`.
%% config
mode: io
par: 3
%% in HTTPS
443
%% out
ALLOW
%% in Telnet
23
%% out
DENY
%% in hidden
3389
%% out
DENY
%% starter
# Default-deny check
%% solution
print("ALLOW" if int(input()) in {22, 80, 443} else "DENY")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | Port Scan Detector
Read `n`, then `n` destination ports touched by one IP. Print `SCAN` if there are at least 4 distinct ports, else `NORMAL`.
%% config
mode: io
par: 4
%% in Scan
4
22
80
443
8080
%% out
SCAN
%% in Repeated web
4
443
443
80
443
%% out
NORMAL
%% in hidden
5
1
2
3
4
5
%% out
SCAN
%% starter
# Count distinct ports
%% solution
n = int(input())
print("SCAN" if len({int(input()) for _ in range(n)}) >= 4 else "NORMAL")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | DNS Tunnel Watch
Read a domain name. Print `SUSPICIOUS` if the leftmost label has length >= 30, else `OK`.
%% config
mode: io
par: 3
%% in Normal
api.lab.internal
%% out
OK
%% in Long label
a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6.evil.test
%% out
SUSPICIOUS
%% in hidden
xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.lab.internal
%% out
SUSPICIOUS
%% starter
# Check length of leftmost DNS label
%% solution
print("SUSPICIOUS" if len(input().strip().split(".")[0]) >= 30 else "OK")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
