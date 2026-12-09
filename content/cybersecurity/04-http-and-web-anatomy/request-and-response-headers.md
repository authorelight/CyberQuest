---
title: Request & Response Headers
---
HTTP headers carry metadata. Security headers like `Strict-Transport-Security` (HSTS), `Content-Security-Policy` (CSP), and `X-Content-Type-Options: nosniff` instruct browsers to enforce strict protections.

In this lesson you will examine how **Request & Response Headers** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Missing HSTS allows downgrade attempts to plain HTTP; missing `nosniff` lets browsers misinterpret uploaded files as executable scripts.
%% end

%% blueteam Blue Team · Defensive Engineering
Set baseline security headers globally at the reverse proxy or middleware layer so every route inherits them.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
curl -I https://lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
headers = {"x-content-type-options": "nosniff"}
print("nosniff enabled?", headers.get("x-content-type-options") == "nosniff")
```

%% question q-request-and-response-headers-check | choice
Which defensive principle best applies to **Request & Response Headers**?
%% choice
Rely on obscurity and hide configuration details without validating access
%% choice correct
Verify assumptions automatically, apply least privilege, and layer independent controls
%% choice
Disable logging to reduce server overhead during assessments
%% explain
Strong security engineering never relies on obscurity alone. Automated checks, least privilege, and defense in depth ensure mistakes are caught early and contained.
%% end

## Your turn

%% exercise ex-missing-headers | Find missing headers
Print a sorted list of headers in `required` that are missing from `present`.
%% starter
required = {"HSTS", "CSP", "X-Content-Type-Options"}
present = {"HSTS"}
# Print sorted missing headers
%% solution
required = {"HSTS", "CSP", "X-Content-Type-Options"}
present = {"HSTS"}
print(sorted(required - present))
%% tests
expect_output("['CSP', 'X-Content-Type-Options']")
check(calls("sorted"), "returns sorted list")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Verify the browser security headers that harden web apps.
- **Red Team view:** Missing HSTS allows downgrade attempts to plain HTTP; missing `nosniff` lets browsers misinterpret uploaded files as executable scripts.
- **Blue Team view:** Set baseline security headers globally at the reverse proxy or middleware layer so every route inherits them.
- Automated verification in Python turns manual security checks into repeatable controls.
