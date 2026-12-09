---
title: Gatekeeper
engine: judge
---
Welcome to **Gatekeeper**, the hands-on Cyber Lab for **Authentication & Access Control**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | IDOR Blocker
Read `current_user`, `record_owner`, and `role` on three lines. Print `ALLOW` if `current_user == record_owner` or `role == 'admin'`, else `DENY`.
%% config
mode: io
par: 4
%% in Owner
amina
amina
user
%% out
ALLOW
%% in Other user
amina
tunde
user
%% out
DENY
%% in hidden
ops
tunde
admin
%% out
ALLOW
%% starter
# Enforce server-side ownership or admin role
%% solution
u, owner, role = input().strip(), input().strip(), input().strip()
print("ALLOW" if u == owner or role == "admin" else "DENY")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | JWT Header Guard
Read `alg` (line 1), `now` int (line 2), `exp` int (line 3). Print `VALID` if `alg in {'HS256','RS256'}` and `now < exp`, else `REJECT`.
%% config
mode: io
par: 5
%% in Valid
HS256
1000
2000
%% out
VALID
%% in Expired
HS256
2500
2000
%% out
REJECT
%% in hidden
none
1000
2000
%% out
REJECT
%% starter
# Check algorithm and expiry
%% solution
alg = input().strip()
now, exp = int(input()), int(input())
print("VALID" if alg in {"HS256", "RS256"} and now < exp else "REJECT")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | RBAC Evaluator
Read `role` and `action` on one line. `viewer`: read; `analyst`: read,triage; `admin`: read,triage,delete. Print `ALLOW` or `DENY`.
%% config
mode: io
par: 5
%% in Analyst triage
analyst triage
%% out
ALLOW
%% in Viewer delete
viewer delete
%% out
DENY
%% in hidden
guest read
%% out
DENY
%% starter
# Evaluate role and action
%% solution
perms = {"viewer": {"read"}, "analyst": {"read", "triage"}, "admin": {"read", "triage", "delete"}}
role, act = input().split()
print("ALLOW" if act in perms.get(role, set()) else "DENY")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
