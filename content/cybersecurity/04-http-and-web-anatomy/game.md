---
title: Header Inspector
engine: judge
---
Welcome to **Header Inspector**, the hands-on Cyber Lab for **HTTP & Web Anatomy**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Cookie Hardening Check
Read a `Set-Cookie` header line. Print `SECURE` if it contains `HttpOnly`, `Secure`, and `SameSite`, else `INSECURE`.
%% config
mode: io
par: 3
%% in All flags
sid=1; HttpOnly; Secure; SameSite=Strict
%% out
SECURE
%% in Missing HttpOnly
sid=1; Secure; SameSite=Lax
%% out
INSECURE
%% in hidden
sid=9; HttpOnly; SameSite=Lax
%% out
INSECURE
%% starter
# Check all three cookie flags
%% solution
c = input()
print("SECURE" if all(f in c for f in ("HttpOnly", "Secure", "SameSite")) else "INSECURE")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | CORS Allowlist
Read an `Origin` header. Print `ALLOW` if it is exactly `https://app.internal` or `https://admin.internal`, else `BLOCK`.
%% config
mode: io
par: 3
%% in Allowed
https://app.internal
%% out
ALLOW
%% in Evil prefix
https://app.internal.evil.com
%% out
BLOCK
%% in hidden
https://admin.internal
%% out
ALLOW
%% starter
# Check exact origin allowlist
%% solution
print("ALLOW" if input().strip() in {"https://app.internal", "https://admin.internal"} else "BLOCK")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Status Triage
Read `n` HTTP status codes (one per line after `n`). Print how many are 5xx server errors (`500 <= code < 600`).
%% config
mode: io
par: 4
%% in Mixed
4
200
404
500
503
%% out
2
%% in None
2
200
301
%% out
0
%% in hidden
3
502
504
400
%% out
2
%% starter
# Count 5xx status codes
%% solution
n = int(input())
print(sum(1 for _ in range(n) if 500 <= int(input()) < 600))
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
