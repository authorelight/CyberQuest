---
title: CSP Builder
engine: judge
---
Welcome to **CSP Builder**, the hands-on Cyber Lab for **Client-Side Web Defense**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | HTML Sanitizer
Read a line of untrusted text and print it safely escaped with `html.escape(text, quote=True)`.
%% config
mode: io
par: 3
%% in Script tag
<script>x</script>
%% out
&lt;script&gt;x&lt;/script&gt;
%% in Quotes
"hi"
%% out
&quot;hi&quot;
%% in hidden
a & b
%% out
a &amp; b
%% starter
import html
# Escape untrusted input
%% solution
import html
print(html.escape(input(), quote=True))
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | CSP Auditor
Read a CSP header. Print `STRONG` if it includes `default-src 'self'` and does NOT include `'unsafe-inline'` or `*`, else `WEAK`.
%% config
mode: io
par: 4
%% in Strong
default-src 'self'; frame-ancestors 'none'
%% out
STRONG
%% in Unsafe inline
default-src 'self' 'unsafe-inline'
%% out
WEAK
%% in hidden
default-src *
%% out
WEAK
%% starter
# Audit CSP policy
%% solution
c = input()
print("STRONG" if ("default-src 'self'" in c and "'unsafe-inline'" not in c and "*" not in c) else "WEAK")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | CSRF Guard
Read expected token (line 1) and submitted token (line 2). Print `ALLOW` if non-empty and equal via `hmac.compare_digest`, else `DENY`.
%% config
mode: io
par: 4
%% in Valid
abc123
abc123
%% out
ALLOW
%% in Mismatch
abc123
wrong
%% out
DENY
%% in hidden
abc123
xyz999
%% out
DENY
%% starter
import hmac
# Verify non-empty CSRF token
%% solution
import hmac
a, b = input().strip(), input().strip()
print("ALLOW" if a and hmac.compare_digest(a, b) else "DENY")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
