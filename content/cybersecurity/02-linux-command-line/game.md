---
title: Permission Auditor
engine: judge
---
Welcome to **Permission Auditor**, the hands-on Cyber Lab for **Linux Command Line for Security**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | World-Writable Detector
Read a 3-digit octal mode (e.g. `644` or `666`). Print `UNSAFE` if others have write permission (`int(mode[2]) & 2`), else `SAFE`.
%% config
mode: io
par: 3
%% in Safe 644
644
%% out
SAFE
%% in Unsafe 666
666
%% out
UNSAFE
%% in hidden
757
%% out
UNSAFE
%% starter
# Read 3-digit octal mode
%% solution
m = input().strip()
print("UNSAFE" if int(m[2]) & 2 else "SAFE")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | Secret Key Audit
Read an octal mode. SSH private keys must be `600` or `400`. Print `PASS` if valid, else `FAIL`.
%% config
mode: io
par: 3
%% in Valid 600
600
%% out
PASS
%% in Too open 644
644
%% out
FAIL
%% in hidden
400
%% out
PASS
%% starter
# Check if mode is 600 or 400
%% solution
print("PASS" if input().strip() in ("600", "400") else "FAIL")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Grep Counter
Read a keyword on line 1, then a count `n` on line 2, then `n` log lines. Print how many lines contain the keyword (case-insensitive).
%% config
mode: io
par: 6
%% in Count failed
failed
3
OK login
Failed password
FAILED root
%% out
2
%% in None
error
2
OK
WARN
%% out
0
%% in hidden
sudo
2
SUDO cmd
ssh
%% out
1
%% starter
# Read keyword, count n, then n lines
%% solution
kw = input().strip().lower()
n = int(input())
print(sum(1 for _ in range(n) if kw in input().lower()))
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
