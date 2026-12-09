---
title: Scope Guard
engine: judge
---
Welcome to **Scope Guard**, the hands-on Cyber Lab for **The Security Mindset**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Scope Verifier
Read a target hostname with `input()`. Print `ALLOW` if it ends with `.internal`, otherwise print `DENY`.
%% config
mode: io
par: 3
%% in Internal host
lab-web-01.internal
%% out
ALLOW
%% in External host
example.com
%% out
DENY
%% in hidden
db.internal
%% out
ALLOW
%% starter
# Read target and print ALLOW or DENY
%% solution
target = input().strip()
print("ALLOW" if target.endswith(".internal") else "DENY")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | CIA Classifier
Read an event type (`leak`, `tamper`, or `outage`). Print `Confidentiality`, `Integrity`, or `Availability`.
%% config
mode: io
par: 4
%% in Leak
leak
%% out
Confidentiality
%% in Tamper
tamper
%% out
Integrity
%% in hidden
outage
%% out
Availability
%% starter
# Map leak, tamper, outage to its CIA pillar
%% solution
m = {"leak": "Confidentiality", "tamper": "Integrity", "outage": "Availability"}
print(m[input().strip()])
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Risk Score
Read likelihood (1-5) and impact (1-5) on two lines. Print `HIGH` if their product is at least 15, `MEDIUM` if at least 8, else `LOW`.
%% config
mode: io
par: 6
%% in High risk
4
4
%% out
HIGH
%% in Medium risk
3
3
%% out
MEDIUM
%% in hidden
2
2
%% out
LOW
%% starter
# Read likelihood and impact, compute product
%% solution
score = int(input()) * int(input())
if score >= 15:
    print("HIGH")
elif score >= 8:
    print("MEDIUM")
else:
    print("LOW")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
