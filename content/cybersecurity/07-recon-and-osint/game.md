---
title: Surface Mapper
engine: judge
---
Welcome to **Surface Mapper**, the hands-on Cyber Lab for **Reconnaissance & OSINT**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Unique Subdomains
Read `n` then `n` hostnames (mixed case). Print the count of unique lowercase hostnames.
%% config
mode: io
par: 4
%% in Duplicates
3
Web.Lab
web.lab
api.lab
%% out
2
%% in Single
1
A.lab
%% out
1
%% in hidden
4
x.a
X.A
y.a
z.a
%% out
3
%% starter
# Count unique lowercase hostnames
%% solution
n = int(input())
print(len({input().strip().lower() for _ in range(n)}))
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | Scope Filter
Read a root domain (e.g. `lab.internal`), then `n`, then `n` hostnames. Print how many end with `.` + root domain.
%% config
mode: io
par: 5
%% in Two match
lab.internal
3
a.lab.internal
b.other.com
c.lab.internal
%% out
2
%% in None
lab.internal
1
fake-lab.internal
%% out
0
%% in hidden
corp.test
2
api.corp.test
web.corp.test
%% out
2
%% starter
# Count hostnames ending with .<root>
%% solution
root = "." + input().strip().lower()
n = int(input())
print(sum(1 for _ in range(n) if input().strip().lower().endswith(root)))
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Shadow Asset Diff
Line 1: space-separated known hosts. Line 2: space-separated discovered hosts. Print sorted unknown hosts separated by spaces, or `NONE`.
%% config
mode: io
par: 5
%% in One unknown
a.lab b.lab
b.lab c.lab
%% out
c.lab
%% in Clean
a.lab b.lab
a.lab
%% out
NONE
%% in hidden
a.lab
c.lab b.lab a.lab
%% out
b.lab c.lab
%% starter
# Find discovered hosts not in known
%% solution
known = set(input().split())
disc = set(input().split())
diff = sorted(disc - known)
print(" ".join(diff) if diff else "NONE")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
