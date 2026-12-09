---
title: Same-Origin Policy & CORS
---
The **Same-Origin Policy (SOP)** prevents a page on `https://evil.example` from reading responses from `https://bank.example`. Two URLs share an origin only when **scheme, host, and port** all match. **CORS** headers selectively relax this rule.

In this lesson you will examine how **Same-Origin Policy & CORS** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Reflecting arbitrary `Origin` headers with `Access-Control-Allow-Credentials: true` effectively disables SOP for authenticated APIs.
%% end

%% blueteam Blue Team · Defensive Engineering
Validate incoming `Origin` headers against an explicit server-side allowlist—never reflect untrusted origins.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
curl -I https://lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
def origin(url):
    parts = url.split("/")
    return parts[0] + "//" + parts[2]
print(origin("https://app.internal/a") == origin("https://app.internal/b"))
```

%% question q-sop-and-cors-check | choice
Which defensive principle best applies to **Same-Origin Policy & CORS**?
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

%% exercise ex-same-origin | Compare two origins
Print `SAME` if `u1` and `u2` share scheme and host, else `CROSS`.
%% starter
u1 = "https://lab.internal/api"
u2 = "http://lab.internal/api"
# Compare scheme://host
%% solution
u1 = "https://lab.internal/api"
u2 = "http://lab.internal/api"
print("SAME" if u1.split("/")[:3] == u2.split("/")[:3] else "CROSS")
%% tests
expect_output("CROSS")
check(calls("split"), "compares origin parts")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Understand how browsers isolate websites by scheme, host, and port.
- **Red Team view:** Reflecting arbitrary `Origin` headers with `Access-Control-Allow-Credentials: true` effectively disables SOP for authenticated APIs.
- **Blue Team view:** Validate incoming `Origin` headers against an explicit server-side allowlist—never reflect untrusted origins.
- Automated verification in Python turns manual security checks into repeatable controls.
